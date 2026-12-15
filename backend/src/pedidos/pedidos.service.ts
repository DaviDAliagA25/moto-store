import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { UsuariosService } from '../usuarios/usuarios.service';
import { CrearPedidoDto, EstadoPedido } from './pedidos.dto';

/** Estados a los que se puede pasar desde cada estado */
const SIGUIENTES: Record<EstadoPedido, EstadoPedido[]> = {
  pendiente: ['confirmado', 'cancelado'],
  confirmado: ['entregado', 'cancelado'],
  entregado: [],
  cancelado: [],
};

interface ItemPedido {
  motoId: number;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

const SELECT_PEDIDO = `
  SELECT p.id, p.fecha, p.estado, p.observacion, v.cliente,
         u.email AS clienteEmail, u.celular AS clienteCelular, v.unidades, v.total
  FROM pedidos p
  JOIN vista_pedidos v ON v.id = p.id
  JOIN clientes c      ON c.id = p.cliente_id
  JOIN usuarios u      ON u.id = c.usuario_id`;

@Injectable()
export class PedidosService {
  constructor(
    private readonly db: DataSource,
    private readonly usuarios: UsuariosService,
  ) {}

  /** Agrega a cada pedido sus motos (detalle_pedido) */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private async conItems(filas: any[]) {
    if (filas.length === 0) return [];
    const ids = filas.map((f) => Number(f.id));
    const detalle = await this.db.query(
      `SELECT d.pedido_id AS pedidoId, d.moto_id AS motoId, CONCAT(ma.nombre, ' ', m.modelo) AS nombre,
              d.cantidad, d.precio_unitario AS precioUnitario
       FROM detalle_pedido d
       JOIN motos m   ON m.id = d.moto_id
       JOIN marcas ma ON ma.id = m.marca_id
       WHERE d.pedido_id IN (?) ORDER BY d.id`,
      [ids],
    );
    const porPedido = new Map<number, ItemPedido[]>();
    for (const d of detalle) {
      const item: ItemPedido = {
        motoId: Number(d.motoId),
        nombre: d.nombre,
        cantidad: Number(d.cantidad),
        precioUnitario: Number(d.precioUnitario),
        subtotal: Number(d.cantidad) * Number(d.precioUnitario),
      };
      const lista = porPedido.get(Number(d.pedidoId)) ?? [];
      lista.push(item);
      porPedido.set(Number(d.pedidoId), lista);
    }
    return filas.map((f) => ({
      id: Number(f.id),
      fecha: f.fecha,
      estado: f.estado as EstadoPedido,
      observacion: f.observacion as string | null,
      cliente: f.cliente as string,
      clienteEmail: f.clienteEmail as string,
      clienteCelular: f.clienteCelular as string | null,
      unidades: Number(f.unidades),
      total: Number(f.total),
      items: porPedido.get(Number(f.id)) ?? [],
    }));
  }

  private async obtener(id: number) {
    const f = await this.db.query(`${SELECT_PEDIDO} WHERE p.id = ?`, [id]);
    if (!f[0]) throw new NotFoundException('Pedido no encontrado');
    return (await this.conItems(f))[0];
  }

  /**
   * Compra: crea el pedido con sus motos y descuenta el stock, todo en una transacción.
   * Las filas de motos se bloquean (FOR UPDATE) para que dos clientes no compren la misma última unidad.
   * El precio se toma de la base, nunca del navegador.
   */
  async crear(usuarioId: number, dto: CrearPedidoDto) {
    const clienteId = await this.usuarios.obtenerClienteId(usuarioId);

    // Si la misma moto viene repetida, se suman las cantidades
    const cantidades = new Map<number, number>();
    for (const i of dto.items) cantidades.set(i.motoId, (cantidades.get(i.motoId) ?? 0) + i.cantidad);
    const motoIds = [...cantidades.keys()].sort((a, b) => a - b); // mismo orden siempre: evita bloqueos cruzados

    const pedidoId = await this.db.transaction(async (m) => {
      const lineas: { motoId: number; cantidad: number; precio: number }[] = [];
      for (const motoId of motoIds) {
        const cantidad = cantidades.get(motoId) as number;
        const f = await m.query(
          `SELECT m.id, m.precio, m.stock, m.activo, CONCAT(ma.nombre, ' ', m.modelo) AS nombre
           FROM motos m JOIN marcas ma ON ma.id = m.marca_id WHERE m.id = ? FOR UPDATE`,
          [motoId],
        );
        const moto = f[0];
        if (!moto || Number(moto.activo) !== 1) throw new BadRequestException('Una de las motos ya no está disponible');
        if (Number(moto.stock) < cantidad) {
          throw new BadRequestException(
            Number(moto.stock) === 0
              ? `${moto.nombre} está agotada`
              : `Solo quedan ${moto.stock} unidad(es) de ${moto.nombre}`,
          );
        }
        lineas.push({ motoId, cantidad, precio: Number(moto.precio) });
      }

      const r = await m.query(`INSERT INTO pedidos (cliente_id, observacion) VALUES (?, ?)`, [clienteId, dto.observacion ?? null]);
      const id = Number(r.insertId);
      for (const l of lineas) {
        await m.query(
          `INSERT INTO detalle_pedido (pedido_id, moto_id, cantidad, precio_unitario) VALUES (?, ?, ?, ?)`,
          [id, l.motoId, l.cantidad, l.precio],
        );
        await m.query(`UPDATE motos SET stock = stock - ? WHERE id = ?`, [l.cantidad, l.motoId]);
      }
      return id;
    });
    return this.obtener(pedidoId);
  }

  /** Pedidos del cliente que inició sesión */
  async misPedidos(usuarioId: number) {
    const f = await this.db.query(`${SELECT_PEDIDO} WHERE c.usuario_id = ? ORDER BY p.id DESC`, [usuarioId]);
    return this.conItems(f);
  }

  /** Todos los pedidos (admin) */
  async listarTodos() {
    const f = await this.db.query(`${SELECT_PEDIDO} ORDER BY p.id DESC`);
    return this.conItems(f);
  }

  /** El cliente solo puede cancelar sus pedidos que sigan pendientes */
  async cancelarMio(usuarioId: number, pedidoId: number) {
    const f = await this.db.query(
      `SELECT p.estado FROM pedidos p JOIN clientes c ON c.id = p.cliente_id WHERE p.id = ? AND c.usuario_id = ?`,
      [pedidoId, usuarioId],
    );
    if (!f[0]) throw new NotFoundException('Pedido no encontrado');
    if (f[0].estado !== 'pendiente') throw new ForbiddenException('Solo puedes cancelar pedidos pendientes');
    return this.cambiarEstado(pedidoId, 'cancelado');
  }

  /** Pendiente → confirmado → entregado, o cancelado (en ese caso las motos vuelven al stock) */
  async cambiarEstado(pedidoId: number, nuevo: EstadoPedido) {
    await this.db.transaction(async (m) => {
      const f = await m.query(`SELECT estado FROM pedidos WHERE id = ? FOR UPDATE`, [pedidoId]);
      if (!f[0]) throw new NotFoundException('Pedido no encontrado');
      const actual = f[0].estado as EstadoPedido;
      if (!SIGUIENTES[actual].includes(nuevo)) {
        throw new BadRequestException(`Un pedido "${actual}" no puede pasar a "${nuevo}"`);
      }
      await m.query(`UPDATE pedidos SET estado = ? WHERE id = ?`, [nuevo, pedidoId]);
      if (nuevo === 'cancelado') {
        await m.query(
          `UPDATE motos m JOIN detalle_pedido d ON d.moto_id = m.id SET m.stock = m.stock + d.cantidad WHERE d.pedido_id = ?`,
          [pedidoId],
        );
      }
    });
    return this.obtener(pedidoId);
  }
}
