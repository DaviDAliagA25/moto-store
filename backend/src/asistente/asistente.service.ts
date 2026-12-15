import { Injectable, Logger } from '@nestjs/common';
import { config } from '../config';
import { Moto, MotosService } from '../motos/motos.service';

@Injectable()
export class AsistenteService {
  private readonly logger = new Logger(AsistenteService.name);

  constructor(private readonly motos: MotosService) {}

  async responder(mensaje: string): Promise<{ respuesta: string; modo: 'ia' | 'basico' }> {
    // solo se recomiendan motos que se pueden comprar (con stock)
    const catalogo = (await this.motos.listarActivas()).filter((m) => m.stock > 0);

    if (config.anthropicKey) {
      try {
        return { respuesta: await this.consultarIA(mensaje, catalogo), modo: 'ia' };
      } catch (e) {
        this.logger.warn(`Falló la IA, se usa el modo básico: ${(e as Error).message}`);
      }
    }
    return { respuesta: this.respuestaBasica(mensaje, catalogo), modo: 'basico' };
  }

  private describir(m: Moto) {
    return `${m.nombre} (${m.categoria}) - ${m.cilindrada}cc - Bs. ${m.precio} - stock: ${m.stock}`;
  }

  private async consultarIA(mensaje: string, catalogo: Moto[]) {
    const system =
      'Eres el asesor virtual de Moto Store, una tienda de motos en Bolivia. ' +
      'Responde en español, breve y amable. Recomienda SOLO motos del catálogo siguiente y no inventes datos ni precios. ' +
      'Si no hay una moto adecuada, dilo con honestidad.\n\nCATÁLOGO:\n' +
      (catalogo.map((m) => this.describir(m)).join('\n') || '(sin motos disponibles)');

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': config.anthropicKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: config.anthropicModel,
        max_tokens: 500,
        system,
        messages: [{ role: 'user', content: mensaje }],
      }),
    });
    if (!r.ok) throw new Error(`API respondió ${r.status}`);
    const data = (await r.json()) as { content: { type: string; text?: string }[] };
    const texto = data.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
    if (!texto) throw new Error('Respuesta vacía');
    return texto;
  }

  /** Modo sin IA: reglas simples sobre el catálogo */
  private respuestaBasica(mensaje: string, catalogo: Moto[]) {
    if (catalogo.length === 0) return 'Por ahora no tenemos motos disponibles.';
    const t = mensaje.toLowerCase();

    const porNombre = catalogo.filter(
      (m) => t.includes(m.marca.toLowerCase()) || t.includes(m.modelo.toLowerCase()) || t.includes(m.categoria.toLowerCase()),
    );
    if (porNombre.length) return 'Esto es lo que encontré:\n' + porNombre.map((m) => '• ' + this.describir(m)).join('\n');

    const tope = t.match(/(\d[\d.]*)\s*(bs|mil)?/);
    if (/(menos|hasta|m[aá]ximo|presupuesto)/.test(t) && tope) {
      let valor = Number(tope[1].replace(/\./g, ''));
      if (tope[2] === 'mil' || valor < 1000) valor *= 1000;
      const ok = catalogo.filter((m) => m.precio <= valor);
      return ok.length
        ? `Con Bs. ${valor} te recomiendo:\n` + ok.map((m) => '• ' + this.describir(m)).join('\n')
        : 'No tenemos motos dentro de ese presupuesto.';
    }
    if (/(barat|econ[oó]mic)/.test(t)) {
      const m = [...catalogo].sort((a, b) => a.precio - b.precio)[0];
      return `La más económica es: ${this.describir(m)}`;
    }
    if (/(potente|r[aá]pid|deportiv|cilindrada)/.test(t)) {
      const m = [...catalogo].sort((a, b) => b.cilindrada - a.cilindrada)[0];
      return `La más potente es: ${this.describir(m)}`;
    }
    return 'Puedo ayudarte a elegir. Pregúntame por presupuesto ("menos de 30000"), la más barata, la más potente o una marca.\n\nCatálogo:\n' +
      catalogo.map((m) => '• ' + this.describir(m)).join('\n');
  }
}
