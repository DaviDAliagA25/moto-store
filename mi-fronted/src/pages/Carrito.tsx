import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../cart/context';
import { api } from '../services/api';
import type { Pedido } from '../types';
import { formatoPrecio } from '../utils/formato';

function Carrito() {
  const navigate = useNavigate();
  const { items, unidades, total, cambiarCantidad, quitar, vaciar } = useCart();
  const [observacion, setObservacion] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const confirmar = async () => {
    setError('');
    setEnviando(true);
    try {
      const pedido = await api<Pedido>('/pedidos', {
        method: 'POST',
        body: {
          items: items.map((i) => ({ motoId: i.motoId, cantidad: i.cantidad })),
          ...(observacion.trim() ? { observacion: observacion.trim() } : {}),
        },
      });
      vaciar();
      navigate('/mis-pedidos', { state: { mensaje: `¡Pedido #${pedido.id} registrado! Total: ${formatoPrecio(pedido.total)}. Te contactaremos para coordinar la entrega.` } });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  if (items.length === 0) {
    return (
      <section className="admin-pagina">
        <h2>Mi carrito</h2>
        <p>Tu carrito está vacío.</p>
        <Link to="/motos"><button className="btn-principal">Ver motos</button></Link>
      </section>
    );
  }

  return (
    <section className="admin-pagina">
      <div className="admin-encabezado">
        <h2>Mi carrito</h2>
        <button className="btn-secundario" onClick={() => window.confirm('¿Vaciar el carrito?') && vaciar()}>Vaciar carrito</button>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="tabla-scroll">
        <table className="tabla">
          <thead>
            <tr><th>Moto</th><th>Precio</th><th>Cantidad</th><th>Subtotal</th><th></th></tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.motoId}>
                <td><Link to={`/motos/${i.motoId}`}>{i.nombre}</Link></td>
                <td>{formatoPrecio(i.precio)}</td>
                <td>
                  <div className="cantidad">
                    <button className="btn-mini" onClick={() => cambiarCantidad(i.motoId, i.cantidad - 1)} disabled={i.cantidad <= 1} aria-label="Menos">−</button>
                    <strong>{i.cantidad}</strong>
                    <button className="btn-mini" onClick={() => cambiarCantidad(i.motoId, i.cantidad + 1)} disabled={i.cantidad >= Math.min(i.stock, 20)} aria-label="Más">+</button>
                  </div>
                </td>
                <td>{formatoPrecio(i.cantidad * i.precio)}</td>
                <td><button className="btn-mini peligro" onClick={() => quitar(i.motoId)}>Quitar</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="tarjeta resumen-compra">
        <label className="campo">
          Observación (opcional)
          <input type="text" value={observacion} maxLength={200} placeholder="Ej: paso a recogerla el sábado" onChange={(e) => setObservacion(e.target.value)} />
        </label>
        <p>{unidades} moto(s) en total</p>
        <p className="total-compra">Total: {formatoPrecio(total)}</p>
        <button className="btn-principal" onClick={confirmar} disabled={enviando}>
          {enviando ? 'ENVIANDO…' : 'CONFIRMAR PEDIDO'}
        </button>
        <small>El precio y el stock se verifican al confirmar.</small>
      </div>
    </section>
  );
}

export default Carrito;
