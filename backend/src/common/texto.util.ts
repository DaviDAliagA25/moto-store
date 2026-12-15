import { Transform } from 'class-transformer';

/** Quita espacios sobrantes; si queda vacío devuelve undefined (así un campo opcional vacío se ignora) */
export const Limpiar = () =>
  Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const t = value.trim().replace(/\s+/g, ' ');
    return t === '' ? undefined : t;
  });

export const SOLO_LETRAS = /^[\p{L} .'-]+$/u;
export const CELULAR_BOLIVIA = /^[67]\d{7}$/;
