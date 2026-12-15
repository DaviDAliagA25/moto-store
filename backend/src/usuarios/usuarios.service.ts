import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { bool, conflictoSiDuplicado } from '../common/db.util';
import { Rol } from '../common/roles';
import { ActualizarUsuarioDto } from './usuarios.dto';

/** Un usuario tal como sale de la base (incluye la contraseña cifrada: NO enviar al frontend) */
export interface UsuarioDb {
  id: number;
  rolId: number;
  rol: Rol;
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string | null;
  celular: string | null;
  email: string;
  passwordHash: string;
  nivelPassword: string;
  intentosFallidos: number;
  bloqueadoHasta: Date | null;
  activo: boolean;
  creadoEn: Date;
}

export interface NuevoCliente {
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno?: string;
  celular: string;
  email: string;
  passwordHash: string;
  nivelPassword: string;
}

export const nombreCorto = (u: Pick<UsuarioDb, 'nombre' | 'apellidoPaterno'>) =>
  `${u.nombre} ${u.apellidoPaterno}`;

/** Quita datos sensibles antes de enviar un usuario al frontend */
export function usuarioPublico(u: UsuarioDb) {
  return {
    id: u.id,
    nombre: u.nombre,
    apellidoPaterno: u.apellidoPaterno,
    apellidoMaterno: u.apellidoMaterno,
    nombreCompleto: [u.nombre, u.apellidoPaterno, u.apellidoMaterno].filter(Boolean).join(' '),
    celular: u.celular,
    email: u.email,
    rol: u.rol,
    activo: u.activo,
    nivelPassword: u.nivelPassword,
    bloqueadoHasta: u.bloqueadoHasta,
    creadoEn: u.creadoEn,
  };
}

const SELECT_USUARIO = `
  SELECT u.id, u.rol_id AS rolId, r.nombre AS rol, u.nombre,
         u.apellido_paterno AS apellidoPaterno, u.apellido_materno AS apellidoMaterno,
         u.celular, u.email, u.password_hash AS passwordHash, u.nivel_password AS nivelPassword,
         u.intentos_fallidos AS intentosFallidos, u.bloqueado_hasta AS bloqueadoHasta,
         u.activo, u.creado_en AS creadoEn
  FROM usuarios u
  JOIN roles r ON r.id = u.rol_id`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapear(f: any): UsuarioDb {
  return { ...f, id: Number(f.id), rolId: Number(f.rolId), activo: bool(f.activo), intentosFallidos: Number(f.intentosFallidos) };
}

@Injectable()
export class UsuariosService {
  constructor(private readonly db: DataSource) {}

  async buscarPorEmail(email: string): Promise<UsuarioDb | null> {
    const filas = await this.db.query(`${SELECT_USUARIO} WHERE u.email = ? LIMIT 1`, [email.toLowerCase().trim()]);
    return filas[0] ? mapear(filas[0]) : null;
  }

  async buscarPorId(id: number): Promise<UsuarioDb | null> {
    const filas = await this.db.query(`${SELECT_USUARIO} WHERE u.id = ? LIMIT 1`, [id]);
    return filas[0] ? mapear(filas[0]) : null;
  }

  /**
   * Registro desde la página: se guarda en `usuarios` (rol cliente) y en `clientes`,
   * las dos cosas dentro de una transacción (si una falla, no se guarda nada).
   */
  async crearCliente(d: NuevoCliente): Promise<UsuarioDb> {
    try {
      const id = await this.db.transaction(async (m) => {
        const rol = await m.query(`SELECT id FROM roles WHERE nombre = ?`, [Rol.CLIENTE]);
        if (!rol[0]) throw new NotFoundException('Falta el rol "cliente" en la base de datos (importa motostore.sql)');
        const r = await m.query(
          `INSERT INTO usuarios (rol_id, nombre, apellido_paterno, apellido_materno, celular, email, password_hash, nivel_password)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [rol[0].id, d.nombre, d.apellidoPaterno, d.apellidoMaterno ?? null, d.celular, d.email.toLowerCase().trim(), d.passwordHash, d.nivelPassword],
        );
        await m.query(`INSERT INTO clientes (usuario_id) VALUES (?)`, [r.insertId]);
        return Number(r.insertId);
      });
      return (await this.buscarPorId(id)) as UsuarioDb;
    } catch (e) {
      return conflictoSiDuplicado(e, 'Ya existe una cuenta con ese correo');
    }
  }

  /** id de la fila de `clientes` de un usuario (la crea si faltara, p. ej. si un admin cambió su rol a cliente) */
  async obtenerClienteId(usuarioId: number): Promise<number> {
    const f = await this.db.query(`SELECT id FROM clientes WHERE usuario_id = ?`, [usuarioId]);
    if (f[0]) return Number(f[0].id);
    const r = await this.db.query(`INSERT INTO clientes (usuario_id) VALUES (?)`, [usuarioId]);
    return Number(r.insertId);
  }

  async guardarIntentos(id: number, intentos: number, bloqueadoHasta: Date | null) {
    await this.db.query(`UPDATE usuarios SET intentos_fallidos = ?, bloqueado_hasta = ? WHERE id = ?`, [intentos, bloqueadoHasta, id]);
  }

  /** Nueva contraseña: también desbloquea la cuenta */
  async cambiarPassword(id: number, passwordHash: string, nivel: string) {
    await this.db.query(
      `UPDATE usuarios SET password_hash = ?, nivel_password = ?, intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = ?`,
      [passwordHash, nivel, id],
    );
  }

  async listar() {
    const filas = await this.db.query(`${SELECT_USUARIO} ORDER BY u.id ASC`);
    return filas.map((f: unknown) => usuarioPublico(mapear(f)));
  }

  async actualizar(id: number, dto: ActualizarUsuarioDto) {
    const u = await this.buscarPorId(id);
    if (!u) throw new NotFoundException('Usuario no encontrado');

    const sets: string[] = [];
    const valores: unknown[] = [];
    const poner = (col: string, v: unknown) => {
      sets.push(`${col} = ?`);
      valores.push(v);
    };
    if (dto.nombre !== undefined) poner('nombre', dto.nombre);
    if (dto.apellidoPaterno !== undefined) poner('apellido_paterno', dto.apellidoPaterno);
    if (dto.apellidoMaterno !== undefined) poner('apellido_materno', dto.apellidoMaterno);
    if (dto.celular !== undefined) poner('celular', dto.celular);
    if (dto.activo !== undefined) poner('activo', dto.activo ? 1 : 0);
    if (dto.rol !== undefined) {
      const rol = await this.db.query(`SELECT id FROM roles WHERE nombre = ?`, [dto.rol]);
      if (!rol[0]) throw new NotFoundException('Rol no encontrado');
      poner('rol_id', rol[0].id);
    }

    if (sets.length > 0) {
      await this.db.query(`UPDATE usuarios SET ${sets.join(', ')} WHERE id = ?`, [...valores, id]);
    }
    if (dto.rol === Rol.CLIENTE) await this.obtenerClienteId(id);
    return usuarioPublico((await this.buscarPorId(id)) as UsuarioDb);
  }

  /** Eliminación lógica: el registro permanece, solo se marca como inactivo */
  desactivar(id: number) {
    return this.actualizar(id, { activo: false });
  }

  restaurar(id: number) {
    return this.actualizar(id, { activo: true });
  }
}
