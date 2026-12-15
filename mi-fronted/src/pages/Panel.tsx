import { useEffect, useState } from 'react';
import { BarChart, DonutChart } from '../components/Charts';
import { ETIQUETA_ESTADO, formatoPrecio } from '../utils/formato';
import { api, descargarPdf } from '../services/api';
import type { Estadisticas } from '../types';

function Panel() {
  const [stats, setStats] = useState<Estadisticas | null>(null);
  const [error, setError] = useState('');
  const [generando, setGenerando] = useState(false);

  useEffect(() => {
    api<Estadisticas>('/reportes/estadisticas')
      .then(setStats)
      .catch((e: Error) => setError(e.message));
  }, []);

  const pdf = async () => {
    setGenerando(true);
    try {
      await descargarPdf('/reportes/inventario/pdf', 'inventario-motos.pdf');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGenerando(false);
    }
  };

  return (
    <section className="admin-pagina">
      <div className="admin-encabezado">
        <h2>Panel de control</h2>
        <button className="btn-principal" onClick={pdf} disabled={generando}>
          {generando ? 'Generando…' : '📄 Reporte PDF de inventario'}
        </button>
      </div>

      {error && <p className="error">{error}</p>}
      {!stats && !error && <p>Cargando estadísticas…</p>}

      {stats && (
        <>
          <div className="cards-resumen">
            <div><small>Modelos activos</small><strong>{stats.resumen.modelosActivos}</strong></div>
            <div><small>Unidades en stock</small><strong>{stats.resumen.unidadesEnStock}</strong></div>
            <div><small>Valor del inventario</small><strong>{formatoPrecio(stats.resumen.valorInventario)}</strong></div>
            <div><small>Modelos eliminados</small><strong>{stats.resumen.modelosEliminados}</strong></div>
            <div><small>Pedidos pendientes</small><strong>{stats.resumen.pedidosPendientes}</strong></div>
            <div><small>Ventas (confirmadas y entregadas)</small><strong>{formatoPrecio(stats.resumen.ventas)}</strong></div>
          </div>

          <div className="graficos">
            <div className="tarjeta">
              <h3>Unidades en stock por marca</h3>
              <BarChart titulo="Stock por marca" datos={stats.porMarca.map((m) => ({ etiqueta: m.marca, valor: m.stock }))} />
            </div>
            <div className="tarjeta">
              <h3>Distribución del stock</h3>
              <DonutChart titulo="Distribución del stock" datos={stats.porMarca.map((m) => ({ etiqueta: m.marca, valor: m.stock }))} />
            </div>
            <div className="tarjeta">
              <h3>Pedidos por estado</h3>
              <BarChart titulo="Pedidos por estado" datos={stats.pedidosPorEstado.map((e) => ({ etiqueta: ETIQUETA_ESTADO[e.estado], valor: e.cantidad }))} />
            </div>
          </div>
        </>
      )}
    </section>
  );
}

export default Panel;
