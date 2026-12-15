import { Link } from 'react-router-dom';
import { useCart } from '../cart/context';
import { formatoPrecio } from '../utils/formato';

/** Carrito del menú: al pasar el mouse (o al agregar una moto) se abre un cuadro con lo que llevas */
function MiniCarrito({ onNavegar }: { onNavegar: () => void }) {
  const { items, unidades, total, aviso, cambiarCantidad, quitar, vaciar } = useCart();

  return (
    <div className={`mini-carrito${aviso ? ' con-aviso' : ''}`}>
      <Link to="/carrito" onClick={onNavegar}>
        🛒 Carrito{unidades > 0 && <span className="carrito-n">{unidades}</span>}
      </Link>

      <div className="mini-carrito-panel">
        {aviso && <p className="mini-aviso">✔ {aviso} agregada al carrito</p>}

        {items.length === 0 ? (
          <p className="mini-vacio">Tu carrito está vacío</p>
        ) : (
          <>
            <ul className="mini-lista">
              {items.map((i) => (
                <li key={i.motoId}>
                  {i.imagen ? (
                    <img src={i.imagen} alt="" onError={(e) => (e.currentTarget.style.display = 'none')} />
                  ) : (
                    <span className="mini-foto">🏍️</span>
                  )}
                  <div className="mini-info">
                    <strong>{i.nombre}</strong>
                    <small>{formatoPrecio(i.precio)}</small>
                  </div>
                  <div className="cantidad">
                    <button type="button" className="btn-mini" onClick={() => cambiarCantidad(i.motoId, i.cantidad - 1)} disabled={i.cantidad <= 1} aria-label="Menos">−</button>
                    <strong>{i.cantidad}</strong>
                    <button type="button" className="btn-mini" onClick={() => cambiarCantidad(i.motoId, i.cantidad + 1)} disabled={i.cantidad >= Math.min(i.stock, 20)} aria-label="Más">+</button>
                  </div>
                  <button type="button" className="mini-quitar" onClick={() => quitar(i.motoId)} aria-label={`Quitar ${i.nombre}`}>✕</button>
                </li>
              ))}
            </ul>

            <p className="mini-total">Total: <strong>{formatoPrecio(total)}</strong></p>
            <div className="mini-acciones">
              <Link to="/carrito" onClick={onNavegar} className="mini-btn">Ver carrito</Link>
              <button type="button" className="mini-btn-sec" onClick={vaciar}>Vaciar</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default MiniCarrito;