import { useEffect, useState } from 'react';
import { api } from '../services/api';
import type { Acceso } from '../types';

const ETIQUETA: Record<Acceso['evento'], string> = {
  ingreso: 'Ingreso',
  salida: 'Salida',
  intento_fallido: 'Intento fallido',
  bloqueo: 'Bloqueo',
};

function Accesos() {
  const [lista, setLista] = useState<Acceso[]>([]);
  const [error, setError] = useState('');

  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<Acceso[]>('/accesos?limite=300')
      .then(setLista)
      .catch((e: Error) => setError(e.message));
  }, [version]);

  return (
    <section className="admin-pagina">
      <div className="admin-encabezado">
        <h2>Log de accesos</h2>
        <button className="btn-secundario" onClick={() => setVersion((v) => v + 1)}>↻ Actualizar</button>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="tabla-scroll">
        <table className="tabla">
          <thead>
            <tr><th>Fecha y hora</th><th>Usuario</th><th>Evento</th><th>IP</th><th>Navegador</th></tr>
          </thead>
          <tbody>
            {lista.map((a) => (
              <tr key={a.id}>
                <td>{new Date(a.fecha).toLocaleString('es-BO')}</td>
                <td>{a.usuario}</td>
                <td><span className={`badge ev-${a.evento}`}>{ETIQUETA[a.evento]}</span></td>
                <td>{a.ip}</td>
                <td>{a.navegador}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default Accesos;
