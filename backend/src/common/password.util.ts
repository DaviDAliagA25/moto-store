export type NivelPassword = 'debil' | 'intermedia' | 'fuerte';

const COMUNES = ['12345678', '123456789', 'password', 'qwerty123', 'abcd1234', '11111111'];

/**
 * Evalúa la fortaleza de una contraseña (requisito 9).
 * Suma un punto por: 8+ caracteres, 12+ caracteres, mayúsculas y minúsculas,
 * dígitos, y símbolos. 0-2 = débil, 3-4 = intermedia, 5 = fuerte.
 * (La misma regla está replicada en el frontend para el indicador visual.)
 */
export function evaluarPassword(p: string): { nivel: NivelPassword; puntaje: number } {
  if (COMUNES.includes(p.toLowerCase()) || /^(.)\1+$/.test(p)) {
    return { nivel: 'debil', puntaje: 0 };
  }
  let puntaje = 0;
  if (p.length >= 8) puntaje++;
  if (p.length >= 12) puntaje++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) puntaje++;
  if (/\d/.test(p)) puntaje++;
  if (/[^A-Za-z0-9]/.test(p)) puntaje++;
  const nivel: NivelPassword = puntaje <= 2 ? 'debil' : puntaje <= 4 ? 'intermedia' : 'fuerte';
  return { nivel, puntaje };
}
