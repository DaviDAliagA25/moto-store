import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Moto } from '../types';
import { CartContext } from './context';
import type { ItemCarrito } from './context';

const MAX_POR_MOTO = 20; // el mismo tope que valida el backend

const clave = (usuarioId: number) => `motostore_carrito_${usuarioId}`;

function leer(usuarioId: number | null): ItemCarrito[] {
  if (usuarioId === null) return [];
  try {
    const raw = localStorage.getItem(clave(usuarioId));
    return raw ? (JSON.parse(raw) as ItemCarrito[]) : [];
  } catch {
    return [];
  }
}

/** Carrito de compras. Se guarda por usuario, así cada cliente conserva el suyo al volver a entrar. */
export default function CartProvider({ usuarioId, children }: { usuarioId: number | null; children: ReactNode }) {
  const [items, setItems] = useState<ItemCarrito[]>(() => leer(usuarioId));

  const [aviso, setAviso] = useState<string | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const actualizar = (nuevos: ItemCarrito[]) => {
    setItems(nuevos);
    if (usuarioId !== null) localStorage.setItem(clave(usuarioId), JSON.stringify(nuevos));
  };

  const tope = (stock: number) => Math.max(1, Math.min(stock, MAX_POR_MOTO));

  const agregar = (moto: Moto, cantidad = 1) => {
        // aviso visible 4 segundos (si agregas otra moto antes, se reinicia el tiempo)
    setAviso(moto.nombre);
    clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setAviso(null), 4000);
    const existe = items.find((i) => i.motoId === moto.id);
    if (existe) {
      actualizar(items.map((i) => (i.motoId === moto.id ? { ...i, stock: moto.stock, cantidad: Math.min(i.cantidad + cantidad, tope(moto.stock)) } : i)));
    } else {
      actualizar([...items, { motoId: moto.id, nombre: moto.nombre, precio: moto.precio, imagen: moto.imagen, stock: moto.stock, cantidad: Math.min(cantidad, tope(moto.stock)) }]);
    }
  };

  const cambiarCantidad = (motoId: number, cantidad: number) =>
    actualizar(items.map((i) => (i.motoId === motoId ? { ...i, cantidad: Math.min(Math.max(1, cantidad), tope(i.stock)) } : i)));

  const quitar = (motoId: number) => actualizar(items.filter((i) => i.motoId !== motoId));
  const vaciar = () => actualizar([]);

  const unidades = items.reduce((s, i) => s + i.cantidad, 0);
  const total = items.reduce((s, i) => s + i.cantidad * i.precio, 0);

  return (
        <CartContext.Provider value={{ items, unidades, total, aviso, agregar, cambiarCantidad, quitar, vaciar }}>
      {children}
    </CartContext.Provider>
  );
}
