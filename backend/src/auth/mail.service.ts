import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { config } from '../config';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  async enviarRecuperacion(destino: string, enlace: string) {
    if (!config.smtp.host) {
      // Modo desarrollo: sin SMTP configurado, el enlace se muestra en la consola del backend
      this.logger.warn(`[SIN SMTP] Enlace de recuperación para ${destino}: ${enlace}`);
      return;
    }
    const transporte = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    });
    await transporte.sendMail({
      from: config.smtp.from,
      to: destino,
      subject: 'Recupera tu contraseña - Moto Store',
      html: `<p>Recibimos una solicitud para restablecer tu contraseña.</p>
             <p><a href="${enlace}">Haz clic aquí para crear una nueva contraseña</a></p>
             <p>El enlace vence en 30 minutos. Si no fuiste tú, ignora este mensaje.</p>`,
    });
  }
}
