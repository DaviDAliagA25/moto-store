import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { EMAIL_RE } from '../utils/password';

function OlvidePassword() {
  const [email, setEmail] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    if (!EMAIL_RE.test(email.trim())) return setError('Ingresa un correo válido');
    setCargando(true);
    try {
      const r = await api<{ mensaje: string }>('/auth/olvide-password', { method: 'POST', auth: false, body: { email: email.trim() } });
      setMensaje(r.mensaje);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <section className="contacto">
      <h2>Recuperar contraseña</h2>
      <p>Te enviaremos un enlace a tu correo para crear una nueva contraseña.</p>
      <form onSubmit={enviar} noValidate>
        <input type="email" placeholder="Correo electrónico" value={email} onChange={(e) => setEmail(e.target.value)} />
        {error && <p className="error">{error}</p>}
        {mensaje && <p className="ok">{mensaje}</p>}
        <button type="submit" className="btn-principal" disabled={cargando}>{cargando ? 'ENVIANDO…' : 'ENVIAR ENLACE'}</button>
        <p className="enlaces"><Link to="/login">Volver a iniciar sesión</Link></p>
      </form>
    </section>
  );
}

export default OlvidePassword;
