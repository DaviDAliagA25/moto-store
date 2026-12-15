export const formatoPrecio = (n: number) => `Bs. ${n.toLocaleString('es-BO')}`;

export const formatoFecha = (iso: string) => new Date(iso).toLocaleString('es-BO');

export const ETIQUETA_ESTADO = {
  pendiente: 'Pendiente',
  confirmado: 'Confirmado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
} as const;
