import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { api } from '../services/api';

interface Mensaje {
  de: 'yo' | 'bot';
  texto: string;
}

/** Agente inteligente: asesor virtual de motos (endpoint POST /api/asistente) */
function Chatbot() {
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mensajes, setMensajes] = useState<Mensaje[]>([
    { de: 'bot', texto: '¡Hola! Soy el asesor de Moto Store. Cuéntame tu presupuesto o el uso que le darás y te recomiendo una moto.' },
  ]);
  const fin = useRef<HTMLDivElement>(null);

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const pregunta = texto.trim();
    if (pregunta.length < 2 || cargando) return;
    setTexto('');
    setMensajes((m) => [...m, { de: 'yo', texto: pregunta }]);
    setCargando(true);
    try {
      const r = await api<{ respuesta: string }>('/asistente', { method: 'POST', body: { mensaje: pregunta } });
      setMensajes((m) => [...m, { de: 'bot', texto: r.respuesta }]);
    } catch {
      setMensajes((m) => [...m, { de: 'bot', texto: 'Lo siento, no pude responder ahora. Intenta de nuevo.' }]);
    } finally {
      setCargando(false);
      setTimeout(() => fin.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    }
  };

  return (
    <div className="chatbot">
      {abierto && (
        <div className="chat-ventana">
          <div className="chat-titulo">Asesor virtual </div>
          <div className="chat-mensajes">
            {mensajes.map((m, i) => (
              <div key={i} className={`burbuja ${m.de}`}>{m.texto}</div>
            ))}
            {cargando && <div className="burbuja bot">Escribiendo…</div>}
            <div ref={fin} />
          </div>
          <form onSubmit={enviar} className="chat-form">
            <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escribe tu pregunta…" maxLength={300} />
            <button type="submit" disabled={cargando}>➤</button>
          </form>
        </div>
      )}
      <button className="chat-boton" onClick={() => setAbierto(!abierto)} aria-label="Asesor virtual">
        {abierto ? '✕' : '💬'}
      </button>
    </div>
  );
}

export default Chatbot;
