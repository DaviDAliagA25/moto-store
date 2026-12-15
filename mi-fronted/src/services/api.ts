import type { Usuario } from '../types';

// En desarrollo y con Docker se usa el proxy "/api". En producción (hosting separado)
// define VITE_API_URL=https://tu-backend.onrender.com/api
export const API_URL: string = import.meta.env.VITE_API_URL ?? '/api';

// v2: el formato del usuario cambió (nuevos campos y roles); así se descartan sesiones guardadas de la versión anterior
const TOKEN_KEY = 'motostore_token_v2';
const USER_KEY = 'motostore_user_v2';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function guardarSesion(token: string, usuario: Usuario) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(usuario));
}

export function limpiarSesion() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function usuarioGuardado(): Usuario | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw && getToken() ? (JSON.parse(raw) as Usuario) : null;
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  status: number;
  datos: unknown;
  constructor(mensaje: string, status: number, datos?: unknown) {
    super(mensaje);
    this.status = status;
    this.datos = datos;
  }
}

interface Opciones {
  method?: string;
  body?: unknown;
  auth?: boolean; // por defecto envía el token si existe
}

export async function api<T>(ruta: string, op: Opciones = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (op.body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (op.auth !== false && token) headers['Authorization'] = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(API_URL + ruta, {
      method: op.method ?? 'GET',
      headers,
      body: op.body !== undefined ? JSON.stringify(op.body) : undefined,
    });
  } catch {
    throw new ApiError('No se pudo conectar con el servidor', 0);
  }

  const texto = await res.text();
  let datos: unknown;
  try {
    datos = texto ? JSON.parse(texto) : null;
  } catch {
    datos = null;
  }

  if (!res.ok) {
    // Sesión vencida: volver al login
    if (res.status === 401 && token && op.auth !== false) {
      limpiarSesion();
      window.location.href = '/login';
    }
    const msg = (datos as { message?: string | string[] } | null)?.message;
    const mensaje = Array.isArray(msg) ? msg.join('. ') : (msg ?? 'Ocurrió un error inesperado');
    throw new ApiError(mensaje, res.status, datos);
  }
  return datos as T;
}

/** Descarga un PDF protegido (necesita el token, por eso no es un simple enlace) */
export async function descargarPdf(ruta: string, nombreArchivo: string) {
  const res = await fetch(API_URL + ruta, { headers: { Authorization: `Bearer ${getToken() ?? ''}` } });
  if (!res.ok) throw new ApiError('No se pudo generar el PDF', res.status);
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreArchivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}



/** Pide un PDF protegido y devuelve una dirección temporal para mostrarlo en pantalla */
export async function obtenerPdfUrl(ruta: string): Promise<string> {
  const res = await fetch(API_URL + ruta, { headers: { Authorization: `Bearer ${getToken() ?? ''}` } });
  if (!res.ok) throw new ApiError('No se pudo generar el PDF', res.status);
  return URL.createObjectURL(await res.blob());
}