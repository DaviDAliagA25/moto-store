import { useState } from 'react';
import type { ReactNode } from 'react';
import { api, guardarSesion, limpiarSesion, usuarioGuardado } from '../services/api';
import type { Rol, Usuario } from '../types';
import { AuthContext } from './context';

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(() => usuarioGuardado());

  const iniciarSesion = (token: string, u: Usuario) => {
    guardarSesion(token, u);
    setUsuario(u);
  };

  const cerrarSesion = async () => {
    try {
      await api('/auth/logout', { method: 'POST' }); // registra el evento "salida" en el log
    } catch {
      /* si el token ya venció, igual cerramos la sesión local */
    }
    limpiarSesion();
    setUsuario(null);
  };

  const tieneRol = (...roles: Rol[]) => !!usuario && roles.includes(usuario.rol);

  return (
    <AuthContext.Provider value={{ usuario, iniciarSesion, cerrarSesion, tieneRol }}>
      {children}
    </AuthContext.Provider>
  );
}
