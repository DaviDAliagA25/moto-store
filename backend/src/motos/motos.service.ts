import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { bool, conflictoSiDuplicado } from '../common/db.util';
import { ActualizarMotoDto, CrearMotoDto } from './motos.dto';

export interface Moto {
  id: number;
  nombre: string; // marca + modelo
  marca: string;
  modelo: string;
  categoriaId: number;
  categoria: string;
  tiendaId: number;
  tienda: string;
  cilindrada: number;
  precio: number;
  stock: number;
  imagen: string | null;
  descripcion: string | null;
  activo: boolean;
}

const SELECT_MOTO = `
  SELECT m.id, CONCAT(ma.nombre, ' ', m.modelo) AS nombre, ma.nombre AS marca, m.modelo,
         c.id AS categoriaId, c.nombre AS categoria, t.id AS tiendaId, t.nombre AS tienda,
         m.cilindrada, m.precio, m.stock, m.imagen, m.descripcion, m.activo
  FROM motos m
  JOIN marcas ma    ON ma.id = m.marca_id
  JOIN categorias c ON c.id  = m.categoria_id
  JOIN tiendas t    ON t.id  = m.tienda_id`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mapear = (f: any): Moto => ({
  ...f,
  id: Number(f.id),
  categoriaId: Number(f.categoriaId),
  tiendaId: Number(f.tiendaId),
  cilindrada: Number(f.cilindrada),
  precio: Number(f.precio),
  stock: Number(f.stock),
  activo: bool(f.activo),
});

@Injectable()
export class MotosService {
  constructor(private readonly db: DataSource) {}

  /** Catálogo público: solo motos activas */
  async listarActivas(): Promise<Moto[]> {
    const f = await this.db.query(`${SELECT_MOTO} WHERE m.activo = 1 ORDER BY m.id ASC`);
    return f.map(mapear);
  }

  /** Gestión interna: incluye las eliminadas lógicamente */
  async listarTodas(): Promise<Moto[]> {
    const f = await this.db.query(`${SELECT_MOTO} ORDER BY m.id ASC`);
    return f.map(mapear);
  }

  async obtenerActiva(id: number): Promise<Moto> {
    const f = await this.db.query(`${SELECT_MOTO} WHERE m.id = ? AND m.activo = 1`, [id]);
    if (!f[0]) throw new NotFoundException('Moto no encontrada');
    return mapear(f[0]);
  }

  private async obtener(id: number): Promise<Moto> {
    const f = await this.db.query(`${SELECT_MOTO} WHERE m.id = ?`, [id]);
    if (!f[0]) throw new NotFoundException('Moto no encontrada');
    return mapear(f[0]);
  }

  /** Listas para los desplegables del formulario de motos */
  async catalogos() {
    const [categorias, marcas, tiendas] = await Promise.all([
      this.db.query(`SELECT id, nombre FROM categorias WHERE activo = 1 ORDER BY nombre`),
      this.db.query(`SELECT id, nombre FROM marcas ORDER BY nombre`),
      this.db.query(`SELECT id, nombre FROM tiendas WHERE activo = 1 ORDER BY nombre`),
    ]);
    return { categorias, marcas, tiendas };
  }

  /** Busca la marca por nombre (sin importar mayúsculas) y, si no existe, la crea */
  private async marcaId(m: EntityManager, nombre: string): Promise<number> {
    const f = await m.query(`SELECT id FROM marcas WHERE nombre = ?`, [nombre]);
    if (f[0]) return Number(f[0].id);
    const r = await m.query(`INSERT INTO marcas (nombre) VALUES (?)`, [nombre]);
    return Number(r.insertId);
  }

  private async exigirExiste(m: EntityManager, tabla: 'categorias' | 'tiendas', id: number, etiqueta: string) {
    const f = await m.query(`SELECT id FROM ${tabla} WHERE id = ? AND activo = 1`, [id]);
    if (!f[0]) throw new BadRequestException(`La ${etiqueta} elegida no existe`);
  }

  async crear(dto: CrearMotoDto): Promise<Moto> {
    try {
      const id = await this.db.transaction(async (m) => {
        await this.exigirExiste(m, 'categorias', dto.categoriaId, 'categoría');
        await this.exigirExiste(m, 'tiendas', dto.tiendaId, 'tienda');
        const marca = await this.marcaId(m, dto.marca);
        const r = await m.query(
          `INSERT INTO motos (categoria_id, marca_id, tienda_id, modelo, cilindrada, precio, stock, imagen, descripcion)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [dto.categoriaId, marca, dto.tiendaId, dto.modelo, dto.cilindrada, dto.precio, dto.stock, dto.imagen?.trim() || null, dto.descripcion?.trim() || null],
        );
        return Number(r.insertId);
      });
      return await this.obtener(id);
    } catch (e) {
      return conflictoSiDuplicado(e, 'Ya existe una moto con esa marca y modelo');
    }
  }

  async actualizar(id: number, dto: ActualizarMotoDto): Promise<Moto> {
    await this.obtener(id); // 404 si no existe
    try {
      await this.db.transaction(async (m) => {
        const sets: string[] = [];
        const valores: unknown[] = [];
        const poner = (col: string, v: unknown) => {
          sets.push(`${col} = ?`);
          valores.push(v);
        };
        if (dto.categoriaId !== undefined) {
          await this.exigirExiste(m, 'categorias', dto.categoriaId, 'categoría');
          poner('categoria_id', dto.categoriaId);
        }
        if (dto.tiendaId !== undefined) {
          await this.exigirExiste(m, 'tiendas', dto.tiendaId, 'tienda');
          poner('tienda_id', dto.tiendaId);
        }
        if (dto.marca !== undefined) poner('marca_id', await this.marcaId(m, dto.marca));
        if (dto.modelo !== undefined) poner('modelo', dto.modelo);
        if (dto.cilindrada !== undefined) poner('cilindrada', dto.cilindrada);
        if (dto.precio !== undefined) poner('precio', dto.precio);
        if (dto.stock !== undefined) poner('stock', dto.stock);
        if (dto.imagen !== undefined) poner('imagen', dto.imagen.trim() || null);
        if (dto.descripcion !== undefined) poner('descripcion', dto.descripcion.trim() || null);
        if (sets.length > 0) await m.query(`UPDATE motos SET ${sets.join(', ')} WHERE id = ?`, [...valores, id]);
      });
    } catch (e) {
      return conflictoSiDuplicado(e, 'Ya existe una moto con esa marca y modelo');
    }
    return this.obtener(id);
  }

  /** Eliminación lógica: activo = 0 (la moto sigue en la tabla y se puede restaurar) */
  async eliminar(id: number): Promise<Moto> {
    await this.obtener(id);
    await this.db.query(`UPDATE motos SET activo = 0 WHERE id = ?`, [id]);
    return this.obtener(id);
  }

  async restaurar(id: number): Promise<Moto> {
    await this.obtener(id);
    await this.db.query(`UPDATE motos SET activo = 1 WHERE id = ?`, [id]);
    return this.obtener(id);
  }
}
