import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../services/api';
import type { Pedido } from '../types';
import { ETIQUETA_ESTADO, formatoFecha, formatoPrecio } from '../utils/formato';

function MisPedidos() {
  const ubicacion = useLocation();
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null);
  const [mensaje, setMensaje] = useState((ubicacion.state as { mensaje?: string } | null)?.mensaje ?? '');
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<Pedido[]>('/pedidos/mios')
      .then(setPedidos)
      .catch((e: Error) => setError(e.message));
  }, [version]);

  const cancelar = async (p: Pedido) => {
    if (!window.confirm(`¿Cancelar el pedido #${p.id}?`)) return;
    setError('');
    try {
      await api(`/pedidos/${p.id}/cancelar`, { method: 'PATCH' });
      setMensaje(`Pedido #${p.id} cancelado`);
      setVersion((v) => v + 1);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <section className="admin-pagina">
      <h2>Mis pedidos</h2>
      {mensaje && <p className="ok">{mensaje}</p>}
      {error && <p className="error">{error}</p>}
      {!pedidos && !error && <p>Cargando pedidos…</p>}
      {pedidos && pedidos.length === 0 && (
        <>
          <p>Todavía no hiciste ningún pedido.</p>
          <Link to="/motos"><button className="btn-principal">Ver motos</button></Link>
        </>
      )}

      {pedidos?.map((p) => (
        <div key={p.id} className="tarjeta pedido">
          <div className="pedido-cabecera">
            <strong>
              {p.estado === 'confirmado' || p.estado === 'entregado' ? 'Pedido' : `Pedido #${p.id}`}
            </strong>
            <span className={`badge est-${p.estado}`}>{ETIQUETA_ESTADO[p.estado]}</span>
            <small>{formatoFecha(p.fecha)}</small>
          </div>
          <ul className="pedido-items">
            {p.items.map((i) => (
              <li key={i.motoId}>
                {i.cantidad} × {i.nombre} <span>{formatoPrecio(i.subtotal)}</span>
              </li>
            ))}
          </ul>
          {p.observacion && <small>Observación: {p.observacion}</small>}
          <div className="pedido-pie">
            <strong>Total: {formatoPrecio(p.total)}</strong>
            {p.estado === 'pendiente' && (
              <button className="btn-mini peligro" onClick={() => cancelar(p)}>Cancelar pedido</button>
            )}
          </div>
        </div>
      ))}
    </section>
  );
}

export default MisPedidos;
