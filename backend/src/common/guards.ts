import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { JwtPayload, Rol, ROLES_KEY } from './roles';

/** Verifica el token JWT del encabezado Authorization: Bearer <token> */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly db: DataSource,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const header: string | undefined = req.headers['authorization'];
    const token = header && header.startsWith('Bearer ') ? header.slice(7) : undefined;
    if (!token) throw new UnauthorizedException('Debes iniciar sesión');
    try {
      req.user = await this.jwt.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Sesión inválida o expirada');
    }
    // El rol y el estado se leen de la base en cada petición: si el administrador cambió el rol o dio de baja
    // la cuenta, se aplica enseguida (no hay que esperar a que venza el token)
    const f = await this.db.query(
      'SELECT u.activo, r.nombre AS rol FROM usuarios u JOIN roles r ON r.id = u.rol_id WHERE u.id = ?',
      [req.user.sub],
    );
    if (!f[0] || Number(f[0].activo) !== 1) throw new UnauthorizedException('Tu cuenta está desactivada');
    req.user.rol = f[0].rol;
    return true;
  }
}

/** Permisos por rol: se usa junto con @Roles(...) */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requeridos = this.reflector.getAllAndOverride<Rol[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requeridos || requeridos.length === 0) return true;
    const user: JwtPayload | undefined = context.switchToHttp().getRequest().user;
    if (!user || !requeridos.includes(user.rol)) {
      throw new ForbiddenException('No tienes permisos para esta acción');
    }
    return true;
  }
}
