import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/context';
import type { Rol } from '../types';

interface Props {
  roles?: Rol[];
  children: ReactNode;
}

/** Protege una ruta: exige sesión y, opcionalmente, uno de los roles indicados */
function ProtectedRoute({ roles, children }: Props) {
  const { usuario, tieneRol } = useAuth();
  const ubicacion = useLocation();

  if (!usuario) return <Navigate to="/login" state={{ desde: ubicacion.pathname }} replace />;
  if (roles && !tieneRol(...roles)) return <Navigate to={usuario.rol === 'administrador' ? '/panel' : '/'} replace />;
  return <>{children}</>;
}

export default ProtectedRoute;
