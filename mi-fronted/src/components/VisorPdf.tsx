import { useEffect, useState } from 'react';
import { obtenerPdfUrl } from '../services/api';

interface Props {
  ruta: string;
  nombreArchivo: string;
  titulo: string;
  onCerrar: () => void;
}

/** Ventana que muestra un PDF dentro de la misma página */
function VisorPdf({ ruta, nombreArchivo, titulo, onCerrar }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState('');

  // pide el PDF y libera la memoria al cerrar
  useEffect(() => {
    let activo = true;
    let creada: string | null = null;
    obtenerPdfUrl(ruta)
      .then((u) => {
        if (activo) {
          creada = u;
          setUrl(u);
        } else {
          URL.revokeObjectURL(u);
        }
      })
      .catch((e: Error) => {
        if (activo) setError(e.message);
      });
    return () => {
      activo = false;
      if (creada) URL.revokeObjectURL(creada);
    };
  }, [ruta]);

  // la tecla Esc cierra el visor
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [onCerrar]);

  return (
    <div className="visor-fondo" onClick={onCerrar}>
      <div className="visor" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={titulo}>
        <div className="visor-barra">
          <strong>{titulo}</strong>
          <div className="acciones">
            {url && (
              <a className="visor-btn" href={url} download={nombreArchivo}>
                ⬇ Descargar
              </a>
            )}
            <button className="btn-principal" onClick={onCerrar}>✕ Cerrar</button>
          </div>
        </div>

        {error ? (
          <p className="error" style={{ margin: 20 }}>{error}</p>
        ) : url ? (
          <iframe src={url} title={titulo} className="visor-pdf" />
        ) : (
          <p className="visor-cargando">Generando PDF…</p>
        )}

        <p className="visor-nota">Si el PDF no se ve en tu celular, usa el botón Descargar.</p>
      </div>
    </div>
  );
}

export default VisorPdf;