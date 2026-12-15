/** Solo hay dos roles (los mismos nombres que la tabla `roles` de la base de datos) */
export type Rol = 'administrador' | 'cliente';

export interface Usuario {
  id: number;
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string | null;
  nombreCompleto: string;
  celular: string | null;
  email: string;
  rol: Rol;
  activo?: boolean;
  nivelPassword?: string;
  bloqueadoHasta?: string | null;
  creadoEn?: string;
}

export interface Moto {
  id: number;
  nombre: string; // marca + modelo
  marca: string;
  modelo: string;
  categoriaId: number;
  categoria: string;
  tiendaId: number;
  tienda: string;
  cilindrada: number;
  precio: number;
  stock: number;
  imagen: string | null;
  descripcion: string | null;
  activo: boolean;
}

export interface Opcion {
  id: number;
  nombre: string;
}

export interface CatalogosMoto {
  categorias: Opcion[];
  marcas: Opcion[];
  tiendas: Opcion[];
}

export type EstadoPedido = 'pendiente' | 'confirmado' | 'entregado' | 'cancelado';

export interface ItemPedido {
  motoId: number;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface Pedido {
  id: number;
  fecha: string;
  estado: EstadoPedido;
  observacion: string | null;
  cliente: string;
  clienteEmail: string;
  clienteCelular: string | null;
  unidades: number;
  total: number;
  items: ItemPedido[];
}

export interface Acceso {
  id: number;
  usuario: string;
  evento: 'ingreso' | 'salida' | 'intento_fallido' | 'bloqueo';
  ip: string;
  navegador: string;
  fecha: string;
}

export interface Estadisticas {
  resumen: {
    modelosActivos: number;
    modelosEliminados: number;
    unidadesEnStock: number;
    valorInventario: number;
    pedidosPendientes: number;
    pedidosTotales: number;
    ventas: number;
  };
  porMarca: { marca: string; modelos: number; stock: number }[];
  pedidosPorEstado: { estado: EstadoPedido; cantidad: number; total: number }[];
}
