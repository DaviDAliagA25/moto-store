import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/context';
import { useCart } from '../cart/context';
import type { Moto } from '../types';

/**
 * Botón de compra que cambia según quién mira:
 * visitante → invita a iniciar sesión · cliente → agrega al carrito · administrador → no aparece.
 */
function BotonComprar({ moto, cantidad = 1 }: { moto: Moto; cantidad?: number }) {
  const { usuario } = useAuth();
  const { items, agregar } = useCart();
  const [agregado, setAgregado] = useState(false);

  if (usuario?.rol === 'administrador') return null;

  if (moto.stock <= 0) {
    return <button disabled className="btn-agotada">Agotada</button>;
  }

  if (!usuario) {
    return (
      <Link to="/login" state={{ desde: '/motos' }}>
        <button>Inicia sesión para comprar</button>
      </Link>
    );
  }

  const enCarrito = items.find((i) => i.motoId === moto.id)?.cantidad ?? 0;
  const alLimite = enCarrito >= moto.stock;

  const click = () => {
    agregar(moto, cantidad);
    setAgregado(true);
    setTimeout(() => setAgregado(false), 1500);
  };

  return (
    <button onClick={click} disabled={alLimite} className="btn-comprar">
      {alLimite ? 'Ya tienes todo el stock en el carrito' : agregado ? '✔ Agregada' : ` Agregar al carrito${enCarrito ? ` (${enCarrito})` : ''}`}
    </button>
  );
}

export default BotonComprar;
