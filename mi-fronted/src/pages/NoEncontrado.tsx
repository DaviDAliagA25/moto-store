import { Link } from 'react-router-dom';

function NoEncontrado() {
  return (
    <section className="motos">
      <h2>404 - Página no encontrada</h2>
      <p style={{ margin: '20px 0' }}>La página que buscas no existe.</p>
      <Link to="/"><button className="btn-principal">Ir al inicio</button></Link>
    </section>
  );
}

export default NoEncontrado;
