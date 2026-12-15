import { useEffect, useState } from 'react';
import { api } from '../services/api';
import type { EstadoPedido, Pedido } from '../types';
import { ETIQUETA_ESTADO, formatoFecha, formatoPrecio } from '../utils/formato';

/** Siguiente paso posible de cada estado (el mismo flujo que valida el backend) */
const ACCIONES: Record<EstadoPedido, { estado: Exclude<EstadoPedido, 'pendiente'>; texto: string; peligro?: boolean }[]> = {
  pendiente: [
    { estado: 'confirmado', texto: 'Confirmar' },
    { estado: 'cancelado', texto: 'Cancelar', peligro: true },
  ],
  confirmado: [
    { estado: 'entregado', texto: 'Marcar entregado' },
    { estado: 'cancelado', texto: 'Cancelar', peligro: true },
  ],
  entregado: [],
  cancelado: [],
};

function PedidosAdmin() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [filtro, setFiltro] = useState<EstadoPedido | 'todos'>('todos');
  const [abierto, setAbierto] = useState<number | null>(null);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<Pedido[]>('/pedidos')
      .then(setPedidos)
      .catch((e: Error) => setError(e.message));
  }, [version]);

  const cambiar = async (p: Pedido, estado: Exclude<EstadoPedido, 'pendiente'>) => {
    const aviso = estado === 'cancelado' ? `¿Cancelar el pedido #${p.id}? Las motos vuelven al stock.` : `¿Pasar el pedido #${p.id} a "${ETIQUETA_ESTADO[estado]}"?`;
    if (!window.confirm(aviso)) return;
    setError('');
    setMensaje('');
    try {
      await api(`/pedidos/${p.id}/estado`, { method: 'PATCH', body: { estado } });
      setMensaje(`Pedido #${p.id}: ${ETIQUETA_ESTADO[estado].toLowerCase()}`);
      setVersion((v) => v + 1);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const visibles = filtro === 'todos' ? pedidos : pedidos.filter((p) => p.estado === filtro);

  return (
    <section className="admin-pagina">
      <div className="admin-encabezado">
        <h2>Pedidos</h2>
        <div className="acciones">
          <select value={filtro} onChange={(e) => setFiltro(e.target.value as EstadoPedido | 'todos')}>
            <option value="todos">Todos los estados</option>
            {(Object.keys(ETIQUETA_ESTADO) as EstadoPedido[]).map((e) => (
              <option key={e} value={e}>{ETIQUETA_ESTADO[e]}</option>
            ))}
          </select>
          <button className="btn-secundario" onClick={() => setVersion((v) => v + 1)}>↻ Actualizar</button>
        </div>
      </div>

      {mensaje && <p className="ok">{mensaje}</p>}
      {error && <p className="error">{error}</p>}

      <div className="tabla-scroll">
        <table className="tabla">
          <thead>
            <tr><th>N.º</th><th>Fecha</th><th>Cliente</th><th>Contacto</th><th>Motos</th><th>Total</th><th>Estado</th><th>Acciones</th></tr>
          </thead>
          <tbody>
            {visibles.length === 0 && (
              <tr><td colSpan={8}>No hay pedidos para mostrar.</td></tr>
            )}
            {visibles.map((p) => (
              <FilaPedido key={p.id} p={p} abierto={abierto === p.id} alternar={() => setAbierto(abierto === p.id ? null : p.id)} cambiar={cambiar} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

interface FilaProps {
  p: Pedido;
  abierto: boolean;
  alternar: () => void;
  cambiar: (p: Pedido, estado: Exclude<EstadoPedido, 'pendiente'>) => void;
}

function FilaPedido({ p, abierto, alternar, cambiar }: FilaProps) {
  return (
    <>
      <tr className={p.estado === 'cancelado' ? 'fila-inactiva' : ''}>
        <td>{p.id}</td>
        <td>{formatoFecha(p.fecha)}</td>
        <td>{p.cliente}</td>
        <td>{p.clienteEmail}{p.clienteCelular && <><br /><small>{p.clienteCelular}</small></>}</td>
        <td>
          <button className="btn-mini" onClick={alternar}>{abierto ? 'Ocultar' : `Ver (${p.unidades})`}</button>
        </td>
        <td>{formatoPrecio(p.total)}</td>
        <td><span className={`badge est-${p.estado}`}>{ETIQUETA_ESTADO[p.estado]}</span></td>
        <td className="acciones">
          {ACCIONES[p.estado].length === 0
            ? '—'
            : ACCIONES[p.estado].map((a) => (
                <button key={a.estado} className={`btn-mini${a.peligro ? ' peligro' : ''}`} onClick={() => cambiar(p, a.estado)}>
                  {a.texto}
                </button>
              ))}
        </td>
      </tr>
      {abierto && (
        <tr>
          <td colSpan={8} className="detalle-fila">
            <ul className="pedido-items">
              {p.items.map((i) => (
                <li key={i.motoId}>
                  {i.cantidad} × {i.nombre} a {formatoPrecio(i.precioUnitario)} <span>{formatoPrecio(i.subtotal)}</span>
                </li>
              ))}
            </ul>
            {p.observacion && <small>Observación: {p.observacion}</small>}
          </td>
        </tr>
      )}
    </>
  );
}

export default PedidosAdmin;
