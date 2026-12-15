import { SetMetadata } from '@nestjs/common';

/** Solo hay dos roles. Los valores son los nombres de la tabla `roles`. */
export enum Rol {
  ADMIN = 'administrador',
  CLIENTE = 'cliente',
}

export interface JwtPayload {
  sub: number; // usuarios.id
  email: string;
  nombre: string;
  rol: Rol;
}

export const ROLES_KEY = 'roles';
export const Roles = (...roles: Rol[]) => SetMetadata(ROLES_KEY, roles);
