import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/context';

/** Las páginas de la tienda (inicio, catálogo) son para visitantes y clientes; el administrador usa su panel. */
function SoloTienda({ children }: { children: ReactNode }) {
  const { tieneRol } = useAuth();
  if (tieneRol('administrador')) return <Navigate to="/panel" replace />;
  return <>{children}</>;
}

export default SoloTienda;
