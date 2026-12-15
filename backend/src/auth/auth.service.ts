import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { DataSource } from 'typeorm';
import { AccesosService } from '../accesos/accesos.service';
import { InfoCliente } from '../common/cliente.util';
import { evaluarPassword } from '../common/password.util';
import { JwtPayload } from '../common/roles';
import { config } from '../config';
import { UsuariosService, nombreCorto, usuarioPublico } from '../usuarios/usuarios.service';
import { LoginDto, RegistroDto } from './auth.dto';
import { CaptchaService } from './captcha.service';
import { MailService } from './mail.service';

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

@Injectable()
export class AuthService {
  constructor(
    private readonly usuarios: UsuariosService,
    private readonly accesos: AccesosService,
    private readonly captcha: CaptchaService,
    private readonly mail: MailService,
    private readonly jwt: JwtService,
    private readonly db: DataSource,
  ) {}

  private exigirPasswordSegura(password: string) {
    const { nivel } = evaluarPassword(password);
    if (nivel === 'debil') {
      throw new BadRequestException(
        'La contraseña es débil. Usa 8+ caracteres con mayúsculas, minúsculas, números y símbolos.',
      );
    }
    return nivel;
  }

  /** Registro público: crea el usuario con rol cliente y su ficha en `clientes` */
  async registrar(dto: RegistroDto) {
    const nivel = this.exigirPasswordSegura(dto.password);
    if (await this.usuarios.buscarPorEmail(dto.email)) {
      throw new ConflictException('Ya existe una cuenta con ese correo');
    }
    const u = await this.usuarios.crearCliente({
      nombre: dto.nombre,
      apellidoPaterno: dto.apellidoPaterno,
      apellidoMaterno: dto.apellidoMaterno,
      celular: dto.celular,
      email: dto.email,
      passwordHash: await bcrypt.hash(dto.password, 10),
      nivelPassword: nivel,
    });
    return { mensaje: 'Cuenta creada correctamente', nivelPassword: nivel, usuario: usuarioPublico(u) };
  }

  async login(dto: LoginDto, info: InfoCliente) {
    if (!this.captcha.verificar(dto.captchaId, dto.captchaTexto)) {
      throw new BadRequestException('CAPTCHA incorrecto o vencido. Inténtalo con la nueva imagen.');
    }

    const usuario = await this.usuarios.buscarPorEmail(dto.email);
    if (!usuario) {
      await this.accesos.registrar(null, dto.email, 'intento_fallido', info);
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }
    if (!usuario.activo) throw new ForbiddenException('Tu cuenta está desactivada');

    // ¿Sigue bloqueado? (3 intentos fallidos)
    const ahora = new Date();
    if (usuario.bloqueadoHasta && usuario.bloqueadoHasta > ahora) {
      const segundos = Math.ceil((usuario.bloqueadoHasta.getTime() - ahora.getTime()) / 1000);
      throw new HttpException(
        {
          statusCode: 423,
          message: `Cuenta bloqueada por demasiados intentos. Intenta de nuevo en ${Math.ceil(segundos / 60)} minuto(s).`,
          segundosRestantes: segundos,
        },
        423,
      );
    }
    // El bloqueo ya venció: se reinicia el contador
    if (usuario.bloqueadoHasta) {
      usuario.bloqueadoHasta = null;
      usuario.intentosFallidos = 0;
      await this.usuarios.guardarIntentos(usuario.id, 0, null);
    }

    const correcta = await bcrypt.compare(dto.password, usuario.passwordHash);
    if (!correcta) {
      const intentos = usuario.intentosFallidos + 1;
      await this.accesos.registrar(usuario.id, usuario.email, 'intento_fallido', info);

      if (intentos >= config.maxIntentos) {
        const hasta = new Date(Date.now() + config.bloqueoMinutos * 60 * 1000);
        await this.usuarios.guardarIntentos(usuario.id, intentos, hasta);
        await this.accesos.registrar(usuario.id, usuario.email, 'bloqueo', info);
        throw new HttpException(
          {
            statusCode: 423,
            message: `Superaste ${config.maxIntentos} intentos. Cuenta bloqueada ${config.bloqueoMinutos} minutos.`,
            segundosRestantes: config.bloqueoMinutos * 60,
          },
          423,
        );
      }
      await this.usuarios.guardarIntentos(usuario.id, intentos, null);
      throw new UnauthorizedException(
        `Correo o contraseña incorrectos. Intentos restantes: ${config.maxIntentos - intentos}`,
      );
    }

    if (usuario.intentosFallidos > 0) await this.usuarios.guardarIntentos(usuario.id, 0, null);
    await this.accesos.registrar(usuario.id, usuario.email, 'ingreso', info);

    const payload: JwtPayload = {
      sub: usuario.id,
      email: usuario.email,
      nombre: nombreCorto(usuario),
      rol: usuario.rol,
    };
    const token = await this.jwt.signAsync(payload);
    return { token, usuario: usuarioPublico(usuario) };
  }

  async logout(user: JwtPayload, info: InfoCliente) {
    await this.accesos.registrar(user.sub, user.email, 'salida', info);
    return { mensaje: 'Sesión cerrada' };
  }

  /** Recuperación: se envía un enlace con token de un solo uso que vence en 30 min (tabla tokens_recuperacion) */
  async olvidePassword(email: string) {
    const generico = { mensaje: 'Si el correo existe, te enviamos un enlace para restablecer tu contraseña.' };
    const usuario = await this.usuarios.buscarPorEmail(email);
    if (!usuario || !usuario.activo) return generico; // misma respuesta: no revela si el correo existe

    const token = randomBytes(32).toString('hex');
    const ahora = new Date();
    // los enlaces anteriores sin usar dejan de servir
    await this.db.query(`UPDATE tokens_recuperacion SET usado_en = ? WHERE usuario_id = ? AND usado_en IS NULL`, [ahora, usuario.id]);
    await this.db.query(
      `INSERT INTO tokens_recuperacion (usuario_id, token_hash, expira_en) VALUES (?, ?, ?)`,
      [usuario.id, sha256(token), new Date(ahora.getTime() + 30 * 60 * 1000)], // solo se guarda el hash
    );

    await this.mail.enviarRecuperacion(usuario.email, `${config.frontendUrl}/restablecer?token=${token}`);
    return generico;
  }

  async restablecerPassword(token: string, password: string) {
    const nivel = this.exigirPasswordSegura(password);
    const hash = sha256(token);
    const ahora = new Date();

    // Se "consume" el token de forma atómica: solo uno de dos intentos simultáneos puede ganar
    const r = await this.db.query(
      `UPDATE tokens_recuperacion SET usado_en = ? WHERE token_hash = ? AND usado_en IS NULL AND expira_en > ?`,
      [ahora, hash, ahora],
    );
    if (!r.affectedRows) {
      throw new BadRequestException('El enlace es inválido o ya venció. Solicita uno nuevo.');
    }
    const fila = await this.db.query(`SELECT usuario_id FROM tokens_recuperacion WHERE token_hash = ?`, [hash]);
    await this.usuarios.cambiarPassword(Number(fila[0].usuario_id), await bcrypt.hash(password, 10), nivel);
    return { mensaje: 'Contraseña actualizada. Ya puedes iniciar sesión.' };
  }
}
