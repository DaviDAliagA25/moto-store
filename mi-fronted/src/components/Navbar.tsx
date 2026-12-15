import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/context';
import MiniCarrito from './MiniCarrito';

function Navbar() {
  const { usuario, cerrarSesion, tieneRol } = useAuth();
 
  const [abierto, setAbierto] = useState(false);
  const navigate = useNavigate();

  const esAdmin = tieneRol('administrador');
  const esCliente = tieneRol('cliente');

  const cerrar = () => setAbierto(false);
  const salir = async () => {
    cerrar();
    await cerrarSesion();
    navigate('/login');
  };

  return (
    <header className="navbar">
            <Link to={esAdmin ? '/panel' : '/'} className="logo" onClick={cerrar}>
        <img src="/imagenes/log.webp" alt="" className="logo-img" />
        MOTO STORE
      </Link>

      <button className="btn-menu" aria-label="Abrir menú" onClick={() => setAbierto(!abierto)}>
        {abierto ? '✕' : '☰'}
      </button>

      <nav className={abierto ? 'abierto' : ''}>
        {/* Menú del administrador */}
        {esAdmin && (
          <>
            <Link to="/panel" onClick={cerrar}>Panel</Link>
            <Link to="/gestion/motos" onClick={cerrar}>Motos</Link>
            <Link to="/admin/pedidos" onClick={cerrar}>Pedidos</Link>
            <Link to="/admin/usuarios" onClick={cerrar}>Usuarios</Link>
            <Link to="/admin/accesos" onClick={cerrar}>Accesos</Link>
          </>
        )}

        {/* Menú de visitantes y clientes */}
        {!esAdmin && (
          <>
            <Link to="/" onClick={cerrar}>Inicio</Link>
            <Link to="/motos" onClick={cerrar}>Motos</Link>
          </>
        )}
        {esCliente && (
          <>
            <Link to="/mis-pedidos" onClick={cerrar}>Mis pedidos</Link>
                        <MiniCarrito onNavegar={cerrar} />
          </>
        )}

        <div className="nav-sesion">
          {usuario ? (
            <>
              <span className="nav-usuario">
                {usuario.nombre} {usuario.apellidoPaterno} <small>({usuario.rol})</small>
              </span>
              <button className="btn-carrito" onClick={salir}>Salir</button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={cerrar}>Ingresar</Link>
              <Link to="/registro" onClick={cerrar} className="nav-registro">Registrarme</Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
