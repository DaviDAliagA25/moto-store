import { Injectable } from '@nestjs/common';
import { randomInt, randomUUID } from 'crypto';

const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sin 0/O ni 1/I para evitar confusiones
const VIDA_MS = 3 * 60 * 1000;

/** CAPTCHA propio: genera una imagen SVG con texto distorsionado y valida la respuesta una sola vez. */
@Injectable()
export class CaptchaService {
  private readonly pendientes = new Map<string, { texto: string; expira: number }>();

  generar() {
    this.limpiar();
    let texto = '';
    for (let i = 0; i < 5; i++) texto += LETRAS[randomInt(LETRAS.length)];

    const id = randomUUID();
    this.pendientes.set(id, { texto: texto.toLowerCase(), expira: Date.now() + VIDA_MS });
    return { id, svg: this.dibujar(texto) };
  }

  /** Devuelve true si es correcto. El captcha se consume siempre (un solo intento). */
  verificar(id: string, respuesta: string): boolean {
    const item = this.pendientes.get(id);
    this.pendientes.delete(id);
    if (!item || item.expira < Date.now()) return false;
    return item.texto === (respuesta ?? '').trim().toLowerCase();
  }

  private limpiar() {
    const ahora = Date.now();
    for (const [id, v] of this.pendientes) if (v.expira < ahora) this.pendientes.delete(id);
  }

  private dibujar(texto: string): string {
    const ancho = 170;
    const alto = 56;
    const colores = ['#1d3557', '#e63946', '#2a9d8f', '#6a4c93', '#e76f51'];
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}">`;
    svg += `<rect width="100%" height="100%" fill="#f1f3f5"/>`;
    for (let i = 0; i < 7; i++) {
      svg += `<line x1="${randomInt(ancho)}" y1="${randomInt(alto)}" x2="${randomInt(ancho)}" y2="${randomInt(alto)}" stroke="${colores[randomInt(colores.length)]}" stroke-width="1.5" opacity="0.6"/>`;
    }
    for (let i = 0; i < texto.length; i++) {
      const x = 18 + i * 30;
      const y = 36 + randomInt(-4, 5);
      const giro = randomInt(-22, 23);
      svg += `<text x="${x}" y="${y}" font-size="32" font-weight="bold" font-family="Courier New, monospace" fill="${colores[randomInt(colores.length)]}" transform="rotate(${giro} ${x} ${y})">${texto[i]}</text>`;
    }
    for (let i = 0; i < 25; i++) {
      svg += `<circle cx="${randomInt(ancho)}" cy="${randomInt(alto)}" r="1.2" fill="#555" opacity="0.5"/>`;
    }
    return svg + '</svg>';
  }
}
