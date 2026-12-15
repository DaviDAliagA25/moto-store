import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import PasswordStrength from '../components/PasswordStrength';
import { api } from '../services/api';
import { evaluarPassword } from '../utils/password';

function RestablecerPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    if (evaluarPassword(password).nivel === 'debil') return setError('La contraseña es débil');
    if (password !== confirmar) return setError('Las contraseñas no coinciden');
    setCargando(true);
    try {
      await api('/auth/restablecer-password', { method: 'POST', auth: false, body: { token, password } });
      navigate('/login', { state: { mensaje: 'Contraseña actualizada. Ya puedes iniciar sesión.' } });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setCargando(false);
    }
  };

  if (!token) {
    return (
      <section className="contacto">
        <h2>Enlace inválido</h2>
        <p><Link to="/olvide-password">Solicita un nuevo enlace</Link></p>
      </section>
    );
  }

  return (
    <section className="contacto">
      <h2>Nueva contraseña</h2>
      <p>Elige una contraseña segura.</p>
      <form onSubmit={enviar} noValidate>
        <input type="password" placeholder="Nueva contraseña" value={password} maxLength={64} autoComplete="new-password" onChange={(e) => setPassword(e.target.value)} />
        <PasswordStrength password={password} />
        <input type="password" placeholder="Confirmar contraseña" value={confirmar} maxLength={64} autoComplete="new-password" onChange={(e) => setConfirmar(e.target.value)} />
        {error && <p className="error">{error}</p>}
        <button type="submit" className="btn-principal" disabled={cargando}>{cargando ? 'GUARDANDO…' : 'GUARDAR CONTRASEÑA'}</button>
      </form>
    </section>
  );
}

export default RestablecerPassword;
