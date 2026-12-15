import { createContext, useContext } from 'react';
import type { Moto } from '../types';

export interface ItemCarrito {
  motoId: number;
  nombre: string;
  precio: number;
  imagen: string | null;
  stock: number;
  cantidad: number;
}

export interface CartContextValue {
  items: ItemCarrito[];
  unidades: number;
  total: number;
  aviso: string | null; // nombre de la última moto agregada
  agregar: (moto: Moto, cantidad?: number) => void;
  cambiarCantidad: (motoId: number, cantidad: number) => void;
  quitar: (motoId: number) => void;
  vaciar: () => void;
}

export const CartContext = createContext<CartContextValue | null>(null);

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart debe usarse dentro de <CartProvider>');
  return ctx;
}
