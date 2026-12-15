import { Link } from 'react-router-dom';

function Inicio() {
  return (
    <>
            <section className="hero">
        <div className="hero-text">
          <h1>
            ENCUENTRA TU<br />
            MOTO IDEAL
          </h1>
          <p>Potencia, libertad y aventura en un solo lugar.</p>
          <Link to="/motos">
            <button className="btn-principal">VER MOTOS</button>
          </Link>
        </div>

        <img src="/imagenes/motoprin.jpg" alt="Moto destacada" className="hero-img" />
      </section>

      <section className="ofertas">
        <h2>Ofertas especiales</h2>
        <p>Encuentra las mejores promociones en motocicletas.</p>
        <Link to="/motos">
          <button className="btn-principal">VER OFERTAS</button>
        </Link>
      </section>
    </>
  );
}

export default Inicio;