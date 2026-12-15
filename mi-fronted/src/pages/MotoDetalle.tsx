import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { formatoPrecio } from '../utils/formato';
import BotonComprar from '../components/BotonComprar';
import { api } from '../services/api';
import type { Moto } from '../types';

function MotoDetalle() {
  const { id } = useParams();
  const [moto, setMoto] = useState<Moto | null>(null);
  const [cargando, setCargando] = useState(true);
  const [errorImg, setErrorImg] = useState(false);
  const [cantidad, setCantidad] = useState(1);

  useEffect(() => {
    api<Moto>(`/motos/${id}`, { auth: false })
      .then(setMoto)
      .catch(() => setMoto(null))
      .finally(() => setCargando(false));
  }, [id]);

  if (cargando) return <section className="motos"><p>Cargando…</p></section>;

  if (!moto) {
    return (
      <section className="motos">
        <h2>Moto no encontrada</h2>
        <Link to="/motos">Volver a Motos</Link>
      </section>
    );
  }

  return (
    <section className="motos">
      <h2>{moto.nombre}</h2>
      {moto.imagen && !errorImg ? (
        <img src={moto.imagen} alt={moto.nombre} className="imagen-moto" style={{ margin: '20px auto', display: 'block' }} onError={() => setErrorImg(true)} />
      ) : (
        <div className="moto-imagen" style={{ maxWidth: 300, margin: '20px auto' }}>🏍️</div>
      )}
      <p>Marca: {moto.marca} · Modelo: {moto.modelo} · Categoría: {moto.categoria}</p>
      <p>Motor: {moto.cilindrada}cc · Stock disponible: {moto.stock}</p>
      <p>Disponible en: {moto.tienda}</p>
      {moto.descripcion && <p>{moto.descripcion}</p>}
      <span style={{ fontSize: '24px', fontWeight: 'bold', color: '#e63946' }}>{formatoPrecio(moto.precio)}</span>
      <br /><br />
      {moto.stock > 1 && (
        <label className="cantidad-detalle">
          Cantidad:{' '}
          <select value={cantidad} onChange={(e) => setCantidad(Number(e.target.value))}>
            {Array.from({ length: Math.min(moto.stock, 20) }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
      )}
      <div className="detalle-acciones">
        <BotonComprar moto={moto} cantidad={Math.min(cantidad, moto.stock)} />
      </div>
      <Link to="/motos">
        <button className="btn-principal">Volver</button>
      </Link>
    </section>
  );
}

export default MotoDetalle;
