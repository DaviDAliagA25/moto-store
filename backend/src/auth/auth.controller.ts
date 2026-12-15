import { Body, Controller, Get, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { infoCliente } from '../common/cliente.util';
import { JwtAuthGuard } from '../common/guards';
import { JwtPayload } from '../common/roles';
import { LoginDto, OlvidePasswordDto, RegistroDto, RestablecerPasswordDto } from './auth.dto';
import { AuthService } from './auth.service';
import { CaptchaService } from './captcha.service';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly captcha: CaptchaService,
  ) {}

  @Get('captcha')
  @ApiOperation({ summary: 'Genera un CAPTCHA (imagen SVG + id)' })
  obtenerCaptcha() {
    return this.captcha.generar();
  }

  @Post('registro')
  @ApiOperation({ summary: 'Registrar usuario (rechaza contraseñas débiles; se guarda cifrada)' })
  registro(@Body() dto: RegistroDto) {
    return this.auth.registrar(dto);
  }

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Iniciar sesión con CAPTCHA. 3 fallos = bloqueo temporal (HTTP 423)' })
  login(@Body() dto: LoginDto, @Req() req: Request) {
    return this.auth.login(dto, infoCliente(req));
  }

  @Post('logout')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Cerrar sesión (registra el evento de salida)' })
  logout(@Req() req: Request & { user: JwtPayload }) {
    return this.auth.logout(req.user, infoCliente(req));
  }

  @Post('olvide-password')
  @HttpCode(200)
  @ApiOperation({ summary: 'Solicitar enlace de recuperación de contraseña' })
  olvide(@Body() dto: OlvidePasswordDto) {
    return this.auth.olvidePassword(dto.email);
  }

  @Post('restablecer-password')
  @HttpCode(200)
  @ApiOperation({ summary: 'Definir nueva contraseña con el token recibido por correo' })
  restablecer(@Body() dto: RestablecerPasswordDto) {
    return this.auth.restablecerPassword(dto.token, dto.password);
  }

  @Get('perfil')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Datos del usuario autenticado' })
  perfil(@Req() req: Request & { user: JwtPayload }) {
    return req.user;
  }
}
