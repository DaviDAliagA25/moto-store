export type Nivel = 'debil' | 'intermedia' | 'fuerte';

const COMUNES = ['12345678', '123456789', 'password', 'qwerty123', 'abcd1234', '11111111'];


export function evaluarPassword(p: string) {
  const requisitos = {
    longitud: p.length >= 8,
    mayusMinus: /[a-z]/.test(p) && /[A-Z]/.test(p),
    numero: /\d/.test(p),
    simbolo: /[^A-Za-z0-9]/.test(p),
    larga: p.length >= 12,
  };
  if (!p || COMUNES.includes(p.toLowerCase()) || /^(.)\1+$/.test(p)) {
    return { nivel: 'debil' as Nivel, puntaje: 0, requisitos };
  }
  const puntaje = Object.values(requisitos).filter(Boolean).length;
  const nivel: Nivel = puntaje <= 2 ? 'debil' : puntaje <= 4 ? 'intermedia' : 'fuerte';
  return { nivel, puntaje, requisitos };
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const NOMBRE_RE = /^[\p{L} .'-]+$/u;

export const CELULAR_RE = /^[67]\d{7}$/;
