import { BrowserRouter, Route, Routes } from 'react-router-dom';
import AuthProvider from './auth/AuthProvider';
import { useAuth } from './auth/context';
import CartProvider from './cart/CartProvider';
import Chatbot from './components/Chatbot';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import SoloTienda from './components/SoloTienda';
import Accesos from './pages/Accesos';
import Carrito from './pages/Carrito';
import GestionMotos from './pages/GestionMotos';
import Inicio from './pages/Inicio';
import Login from './pages/Login';
import MisPedidos from './pages/MisPedidos';
import MotoDetalle from './pages/MotoDetalle';
import Motos from './pages/Motos';
import NoEncontrado from './pages/NoEncontrado';
import OlvidePassword from './pages/OlvidePassword';
import Panel from './pages/Panel';
import PedidosAdmin from './pages/PedidosAdmin';
import Registro from './pages/Registro';
import RestablecerPassword from './pages/RestablecerPassword';
import Usuarios from './pages/Usuarios';
import './App.css';

function Contenido() {
  const { usuario } = useAuth();
  return (
    <div className="app">
      <Navbar />

      <Routes>
        {/* Tienda: visitantes y clientes */}
        <Route path="/" element={<SoloTienda><Inicio /></SoloTienda>} />
        <Route path="/motos" element={<SoloTienda><Motos /></SoloTienda>} />
        <Route path="/motos/:id" element={<SoloTienda><MotoDetalle /></SoloTienda>} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/olvide-password" element={<OlvidePassword />} />
        <Route path="/restablecer" element={<RestablecerPassword />} />

        {/* Solo clientes: comprar */}
        <Route path="/carrito" element={<ProtectedRoute roles={['cliente']}><Carrito /></ProtectedRoute>} />
        <Route path="/mis-pedidos" element={<ProtectedRoute roles={['cliente']}><MisPedidos /></ProtectedRoute>} />

        {/* Solo administrador */}
        <Route path="/panel" element={<ProtectedRoute roles={['administrador']}><Panel /></ProtectedRoute>} />
        <Route path="/gestion/motos" element={<ProtectedRoute roles={['administrador']}><GestionMotos /></ProtectedRoute>} />
        <Route path="/admin/pedidos" element={<ProtectedRoute roles={['administrador']}><PedidosAdmin /></ProtectedRoute>} />
        <Route path="/admin/usuarios" element={<ProtectedRoute roles={['administrador']}><Usuarios /></ProtectedRoute>} />
        <Route path="/admin/accesos" element={<ProtectedRoute roles={['administrador']}><Accesos /></ProtectedRoute>} />

        <Route path="*" element={<NoEncontrado />} />
      </Routes>

      {usuario?.rol === 'cliente' && <Chatbot />}

      <footer>
        <p>© 2026 Moto Store - Todos los derechos reservados</p>
      </footer>
    </div>
  );
}

/** El carrito es de cada usuario: al cambiar de sesión se crea uno nuevo (key) con los datos de esa persona */
function ConCarrito() {
  const { usuario } = useAuth();
  return (
    <CartProvider key={usuario?.id ?? 'visitante'} usuarioId={usuario?.id ?? null}>
      <Contenido />
    </CartProvider>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ConCarrito />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;




