import { Request } from 'express';

export interface InfoCliente {
  ip: string;
  navegador: string;
}

/** Devuelve algo como "Chrome 126 en Windows" a partir del User-Agent */
export function descubrirNavegador(ua?: string): string {
  if (!ua) return 'Desconocido';
  let navegador = 'Otro';
  const reglas: [RegExp, string][] = [
    [/Edg\/([\d.]+)/, 'Edge'],
    [/OPR\/([\d.]+)/, 'Opera'],
    [/Firefox\/([\d.]+)/, 'Firefox'],
    [/Chrome\/([\d.]+)/, 'Chrome'],
    [/Version\/([\d.]+).*Safari/, 'Safari'],
  ];
  for (const [regex, nombre] of reglas) {
    const m = ua.match(regex);
    if (m) {
      navegador = `${nombre} ${m[1].split('.')[0]}`;
      break;
    }
  }
  let so = 'otro SO';
  if (/Android/i.test(ua)) so = 'Android';
  else if (/iPhone|iPad|iPod/i.test(ua)) so = 'iOS';
  else if (/Windows/i.test(ua)) so = 'Windows';
  else if (/Mac OS X/i.test(ua)) so = 'macOS';
  else if (/Linux/i.test(ua)) so = 'Linux';
  return `${navegador} en ${so}`;
}

export function infoCliente(req: Request): InfoCliente {
  const ip = (req.ip ?? req.socket?.remoteAddress ?? 'desconocida').replace('::ffff:', '');
  return { ip, navegador: descubrirNavegador(req.headers['user-agent']) };
}
