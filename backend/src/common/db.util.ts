import { ConflictException } from '@nestjs/common';

/** Convierte TINYINT(1) de MySQL en boolean */
export const bool = (v: unknown): boolean => v === 1 || v === true || v === '1';

/** Si MySQL rechaza un valor repetido (UNIQUE), lanza un 409 con el mensaje indicado */
export function conflictoSiDuplicado(e: unknown, mensaje: string): never {
  const err = e as { code?: string; errno?: number };
  if (err?.code === 'ER_DUP_ENTRY' || err?.errno === 1062) throw new ConflictException(mensaje);
  throw e;
}
