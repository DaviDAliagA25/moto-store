import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Moto } from '../types';
import { formatoPrecio } from '../utils/formato';
import BotonComprar from './BotonComprar';

function MotoCard({ moto }: { moto: Moto }) {
  const [errorImg, setErrorImg] = useState(false);

  return (
    <div className="moto-card">
      {moto.imagen && !errorImg ? (
        <img src={moto.imagen} alt={moto.nombre} className="imagen-moto" onError={() => setErrorImg(true)} />
      ) : (
        <div className="moto-imagen"></div>
      )}
      <h3>{moto.nombre}</h3>
      <p>{moto.categoria} · {moto.cilindrada}cc</p>
      <p>{moto.stock > 0 ? `Stock: ${moto.stock}` : 'Sin stock'}</p>
      <span>{formatoPrecio(moto.precio)}</span>

      <BotonComprar moto={moto} />

      <Link to={`/motos/${moto.id}`}>
        <button style={{ marginTop: '10px' }}>Ver detalles</button>
      </Link>
    </div>
  );
}

export default MotoCard;
