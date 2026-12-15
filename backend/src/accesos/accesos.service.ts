import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { InfoCliente } from '../common/cliente.util';

export type EventoAcceso = 'ingreso' | 'salida' | 'intento_fallido' | 'bloqueo';

/** Tabla `log_accesos`: usuario, ip, evento, navegador, fecha y hora */
@Injectable()
export class AccesosService {
  constructor(private readonly db: DataSource) {}

  async registrar(usuarioId: number | null, email: string, evento: EventoAcceso, info: InfoCliente) {
    await this.db.query(
      `INSERT INTO log_accesos (usuario_id, email_intentado, evento, ip, navegador) VALUES (?, ?, ?, ?, ?)`,
      [usuarioId, email.slice(0, 120), evento, info.ip.slice(0, 45), info.navegador.slice(0, 150)],
    );
  }

  listar(limite = 200) {
    return this.db.query(
      `SELECT id, fecha_hora AS fecha, email_intentado AS usuario, evento, ip, navegador
       FROM log_accesos ORDER BY fecha_hora DESC, id DESC LIMIT ?`,
      [limite],
    );
  }
}
