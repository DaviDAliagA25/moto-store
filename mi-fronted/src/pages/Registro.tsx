import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PasswordStrength from '../components/PasswordStrength';
import { api } from '../services/api';
import { CELULAR_RE, EMAIL_RE, NOMBRE_RE, evaluarPassword } from '../utils/password';

const nombreValido = (t: string) => t.trim().length >= 2 && NOMBRE_RE.test(t.trim());

function Registro() {
  const navigate = useNavigate();
  const [nombre, setNombre] = useState('');
  const [apellidoPaterno, setApellidoPaterno] = useState('');
  const [apellidoMaterno, setApellidoMaterno] = useState('');
  const [celular, setCelular] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    if (!nombreValido(nombre)) return setError('El nombre debe tener al menos 2 letras (solo letras y espacios)');
    if (!nombreValido(apellidoPaterno)) return setError('El apellido paterno debe tener al menos 2 letras (solo letras y espacios)');
    if (apellidoMaterno.trim() && !nombreValido(apellidoMaterno)) return setError('El apellido materno solo puede tener letras y espacios');
    if (!CELULAR_RE.test(celular)) return setError('El celular debe tener 8 dígitos y empezar con 6 o 7');
    if (!EMAIL_RE.test(email.trim())) return setError('Ingresa un correo válido');
    if (evaluarPassword(password).nivel === 'debil') return setError('La contraseña es débil. Cumple más requisitos de la lista.');
    if (password !== confirmar) return setError('Las contraseñas no coinciden');

    setCargando(true);
    try {
      await api('/auth/registro', {
        method: 'POST',
        auth: false,
        body: {
          nombre: nombre.trim(),
          apellidoPaterno: apellidoPaterno.trim(),
          ...(apellidoMaterno.trim() ? { apellidoMaterno: apellidoMaterno.trim() } : {}),
          celular,
          email: email.trim(),
          password,
        },
      });
      navigate('/login', { state: { mensaje: '¡Cuenta creada! Ahora inicia sesión con tu correo y contraseña.', email: email.trim() } });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <section className="contacto">
      <h2>Crear cuenta</h2>
      <p>Completa tus datos para registrarte como cliente.</p>

      <form onSubmit={enviar} noValidate>
        <input type="text" placeholder="Nombre" value={nombre} maxLength={40} autoComplete="given-name" onChange={(e) => setNombre(e.target.value)} />
        <input type="text" placeholder="Apellido paterno" value={apellidoPaterno} maxLength={40} autoComplete="family-name" onChange={(e) => setApellidoPaterno(e.target.value)} />
        <input type="text" placeholder="Apellido materno (opcional)" value={apellidoMaterno} maxLength={40} onChange={(e) => setApellidoMaterno(e.target.value)} />
        <input
          type="tel"
          inputMode="numeric"
          placeholder="Celular (8 dígitos, empieza con 6 o 7)"
          value={celular}
          maxLength={8}
          autoComplete="tel-national"
          onChange={(e) => setCelular(e.target.value.replace(/\D/g, ''))}
        />
        <input type="email" placeholder="Correo electrónico" value={email} maxLength={120} autoComplete="email" onChange={(e) => setEmail(e.target.value)} />
        <input type="password" placeholder="Contraseña" value={password} maxLength={64} autoComplete="new-password" onChange={(e) => setPassword(e.target.value)} />
        <PasswordStrength password={password} />
        <input type="password" placeholder="Confirmar contraseña" value={confirmar} maxLength={64} autoComplete="new-password" onChange={(e) => setConfirmar(e.target.value)} />

        {error && <p className="error">{error}</p>}
        <button type="submit" className="btn-principal" disabled={cargando}>
          {cargando ? 'REGISTRANDO…' : 'REGISTRARSE'}
        </button>
        <p className="enlaces">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>
      </form>
    </section>
  );
}

export default Registro;
