import { useEffect, useState } from 'react';
import { useAuth } from '../auth/context';
import { api } from '../services/api';
import type { Rol, Usuario } from '../types';

function Usuarios() {
  const { usuario: yo } = useAuth();
  const [lista, setLista] = useState<Usuario[]>([]);
  const [error, setError] = useState('');

  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<Usuario[]>('/usuarios')
      .then(setLista)
      .catch((e: Error) => setError(e.message));
  }, [version]);

  const accion = async (promesa: Promise<unknown>) => {
    setError('');
    try {
      await promesa;
      setVersion((v) => v + 1);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <section className="admin-pagina">
      <h2>Usuarios</h2>
      {error && <p className="error">{error}</p>}
      <div className="tabla-scroll">
        <table className="tabla">
          <thead>
            <tr><th>ID</th><th>Nombre completo</th><th>Celular</th><th>Correo</th><th>Rol</th><th>Contraseña</th><th>Estado</th><th>Acciones</th></tr>
          </thead>
          <tbody>
            {lista.map((u) => (
              <tr key={u.id} className={u.activo ? '' : 'fila-inactiva'}>
                <td>{u.id}</td><td>{u.nombreCompleto}</td><td>{u.celular ?? '—'}</td><td>{u.email}</td>
                <td>
                  <select
                    value={u.rol}
                    disabled={u.id === yo?.id}
                    onChange={(e) => accion(api(`/usuarios/${u.id}`, { method: 'PATCH', body: { rol: e.target.value as Rol } }))}
                  >
                    <option value="administrador">administrador</option>
                    <option value="cliente">cliente</option>
                  </select>
                </td>
                <td>{u.nivelPassword}</td>
                <td><span className={`badge ${u.activo ? 'ok' : 'off'}`}>{u.activo ? 'Activo' : 'Inactivo'}</span></td>
                <td className="acciones">
                  {u.id === yo?.id ? '—' : u.activo ? (
                    <button className="btn-mini peligro" onClick={() => window.confirm(`¿Desactivar a ${u.nombreCompleto}?`) && accion(api(`/usuarios/${u.id}`, { method: 'DELETE' }))}>Desactivar</button>
                  ) : (
                    <button className="btn-mini" onClick={() => accion(api(`/usuarios/${u.id}/restaurar`, { method: 'PATCH' }))}>Reactivar</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default Usuarios;
