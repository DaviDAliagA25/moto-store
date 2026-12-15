import { useEffect, useMemo, useState } from 'react';
import MotoCard from '../components/MotoCard';
import { api } from '../services/api';
import type { Moto } from '../types';

function Motos() {
  const [motos, setMotos] = useState<Moto[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api<Moto[]>('/motos', { auth: false })
      .then(setMotos)
      .catch((e: Error) => setError(e.message))
      .finally(() => setCargando(false));
  }, []);

  const filtradas = useMemo(
    () => motos.filter((m) => `${m.nombre} ${m.marca}`.toLowerCase().includes(busqueda.toLowerCase())),
    [motos, busqueda],
  );

  return (
    <section className="motos">
      <h2>Motos destacadas</h2>
      <p className="subtitulo">Conoce algunos de nuestros modelos</p>

      <input
        type="text"
        className="buscador"
        placeholder="Buscar moto..."
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
      />

      {cargando && <p>Cargando motos…</p>}
      {error && <p className="error">{error}</p>}
      {!cargando && !error && filtradas.length === 0 && <p>No se encontraron motos.</p>}

      <div className="motos-container">
        {filtradas.map((moto) => (
          <MotoCard key={moto.id} moto={moto} />
        ))}
      </div>
    </section>
  );
}

export default Motos;
