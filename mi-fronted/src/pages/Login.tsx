import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/context';
import { api, ApiError } from '../services/api';
import type { Usuario } from '../types';
import { EMAIL_RE } from '../utils/password';

interface Captcha {
  id: string;
  svg: string;
}

function Login() {
  const navigate = useNavigate();
  const ubicacion = useLocation();
  const { iniciarSesion } = useAuth();
  const info = (ubicacion.state as { mensaje?: string; desde?: string; email?: string } | null) ?? {};

  const [email, setEmail] = useState(info.email ?? ''); // si viene del registro, el correo ya está escrito
  const [password, setPassword] = useState('');
  const [captchaTexto, setCaptchaTexto] = useState('');
  const [captcha, setCaptcha] = useState<Captcha | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [bloqueo, setBloqueo] = useState(0); // segundos que faltan para poder reintentar

  const [versionCaptcha, setVersionCaptcha] = useState(0);
  const cargarCaptcha = () => setVersionCaptcha((v) => v + 1); // pide una imagen nueva

  useEffect(() => {
    api<Captcha>('/auth/captcha', { auth: false })
      .then((c) => {
        setCaptcha(c);
        setCaptchaTexto('');
      })
      .catch(() => setError('No se pudo cargar el CAPTCHA. Revisa la conexión con el servidor.'));
  }, [versionCaptcha]);

  // Cuenta regresiva mientras la cuenta está bloqueada
  useEffect(() => {
    if (bloqueo <= 0) return;
    const t = setTimeout(() => setBloqueo((b) => b - 1), 1000);
    return () => clearTimeout(t);
  }, [bloqueo]);

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    if (!EMAIL_RE.test(email.trim())) return setError('Ingresa un correo válido');
    if (!password) return setError('Ingresa tu contraseña');
    if (captchaTexto.trim().length !== 5) return setError('Escribe los 5 caracteres de la imagen');
    if (!captcha) return setError('Espera a que cargue el CAPTCHA');

    setCargando(true);
    try {
      const r = await api<{ token: string; usuario: Usuario }>('/auth/login', {
        method: 'POST',
        auth: false,
        body: { email: email.trim(), password, captchaId: captcha.id, captchaTexto: captchaTexto.trim() },
      });
      iniciarSesion(r.token, r.usuario);
      navigate(r.usuario.rol === 'administrador' ? '/panel' : (info.desde ?? '/motos'), { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        const seg = (err.datos as { segundosRestantes?: number } | null)?.segundosRestantes;
        if (err.status === 423 && seg) setBloqueo(seg);
      } else {
        setError('Error inesperado');
      }
      setPassword('');
      cargarCaptcha(); // cada intento usa un CAPTCHA nuevo
    } finally {
      setCargando(false);
    }
  };

  const mm = String(Math.floor(bloqueo / 60)).padStart(2, '0');
  const ss = String(bloqueo % 60).padStart(2, '0');

  return (
    <section className="contacto">
      <h2>Iniciar sesión</h2>
      <p>Ingresa con tu cuenta para continuar.</p>

      <form onSubmit={enviar} noValidate>
        {info.mensaje && <p className="ok">{info.mensaje}</p>}

        <input type="email" placeholder="Correo electrónico" value={email} autoComplete="username" onChange={(e) => setEmail(e.target.value)} />
        <input type="password" placeholder="Contraseña" value={password} autoComplete="current-password" onChange={(e) => setPassword(e.target.value)} />

        <div className="captcha-fila">
          {captcha ? (
            <img src={`data:image/svg+xml;utf8,${encodeURIComponent(captcha.svg)}`} alt="CAPTCHA" />
          ) : (
            <div className="captcha-vacio">Cargando…</div>
          )}
          <button type="button" className="btn-secundario" onClick={cargarCaptcha} title="Nueva imagen">↻</button>
        </div>
        <input type="text" placeholder="Escribe el texto de la imagen" value={captchaTexto} maxLength={5} autoComplete="off" onChange={(e) => setCaptchaTexto(e.target.value)} />

        {error && <p className="error">{error}</p>}
        {bloqueo > 0 && <p className="error">⏳ Podrás reintentar en {mm}:{ss}</p>}

        <button type="submit" className="btn-principal" disabled={cargando || bloqueo > 0}>
          {cargando ? 'VERIFICANDO…' : 'INGRESAR'}
        </button>
        <p className="enlaces">
          <Link to="/olvide-password">¿Olvidaste tu contraseña?</Link> · <Link to="/registro">Crear cuenta</Link>
        </p>
      </form>
    </section>
  );
}

export default Login;
