import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AccesosModule } from '../accesos/accesos.module';
import { config } from '../config';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CaptchaService } from './captcha.service';
import { MailService } from './mail.service';

@Module({
  imports: [
    // global: true => JwtService disponible en todos los módulos (lo usa JwtAuthGuard)
    JwtModule.register({
      global: true,
      secret: config.jwtSecret,
      signOptions: { expiresIn: config.jwtExpiresSeconds },
    }),
    UsuariosModule,
    AccesosModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, CaptchaService, MailService],
})
export class AuthModule {}
