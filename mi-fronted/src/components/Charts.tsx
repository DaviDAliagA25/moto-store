const COLORES = ['#e63946', '#1d3557', '#2a9d8f', '#f4a261', '#6a4c93', '#457b9d', '#8d99ae'];

interface Dato {
  etiqueta: string;
  valor: number;
}

/** Gráfico de barras en SVG (sin librerías externas) */
export function BarChart({ datos, titulo }: { datos: Dato[]; titulo: string }) {
  if (datos.length === 0) return <p>No hay datos para graficar.</p>;
  const alto = 240;
  const base = 40; // espacio para etiquetas
  const paso = 80;
  const ancho = Math.max(320, datos.length * paso + 20);
  const max = Math.max(...datos.map((d) => d.valor), 1);

  return (
    <svg viewBox={`0 0 ${ancho} ${alto + base}`} className="grafico" role="img" aria-label={titulo}>
      <line x1="10" y1={alto} x2={ancho - 10} y2={alto} stroke="#999" />
      {datos.map((d, i) => {
        const h = (d.valor / max) * (alto - 30);
        const x = 20 + i * paso;
        return (
          <g key={d.etiqueta}>
            <rect x={x} y={alto - h} width={paso - 25} height={h} rx="4" fill={COLORES[i % COLORES.length]} />
            <text x={x + (paso - 25) / 2} y={alto - h - 6} textAnchor="middle" fontSize="13" fontWeight="bold">
              {d.valor}
            </text>
            <text x={x + (paso - 25) / 2} y={alto + 18} textAnchor="middle" fontSize="12">
              {d.etiqueta.length > 10 ? d.etiqueta.slice(0, 9) + '…' : d.etiqueta}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Gráfico circular (donut) en SVG con leyenda */
export function DonutChart({ datos, titulo }: { datos: Dato[]; titulo: string }) {
  const total = datos.reduce((s, d) => s + d.valor, 0);
  if (total === 0) return <p>No hay datos para graficar.</p>;
  const r = 70;
  const C = 2 * Math.PI * r;
  const inicios = datos.map((_, i) => datos.slice(0, i).reduce((s, d) => s + (d.valor / total) * C, 0));

  return (
    <div className="donut-contenedor">
      <svg viewBox="0 0 200 200" className="grafico donut" role="img" aria-label={titulo}>
        <g transform="rotate(-90 100 100)">
          {datos.map((d, i) => {
            const largo = (d.valor / total) * C;
            return (
              <circle
                key={d.etiqueta}
                cx="100"
                cy="100"
                r={r}
                fill="none"
                stroke={COLORES[i % COLORES.length]}
                strokeWidth="34"
                strokeDasharray={`${largo} ${C - largo}`}
                strokeDashoffset={-inicios[i]}
              />
            );
          })}
        </g>
        <text x="100" y="98" textAnchor="middle" fontSize="26" fontWeight="bold">{total}</text>
        <text x="100" y="118" textAnchor="middle" fontSize="12" fill="#666">unidades</text>
      </svg>
      <ul className="leyenda">
        {datos.map((d, i) => (
          <li key={d.etiqueta}>
            <span style={{ background: COLORES[i % COLORES.length] }} />
            {d.etiqueta}: {d.valor} ({Math.round((d.valor / total) * 100)}%)
          </li>
        ))}
      </ul>
    </div>
  );
}
