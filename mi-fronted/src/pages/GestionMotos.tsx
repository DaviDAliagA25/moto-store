import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { formatoPrecio } from '../utils/formato';
import { api, descargarPdf } from '../services/api';
import type { CatalogosMoto, Moto } from '../types';
import VisorPdf from '../components/VisorPdf';

interface Formulario {
  marca: string;
  modelo: string;
  categoriaId: string;
  tiendaId: string;
  cilindrada: string;
  precio: string;
  stock: string;
  imagen: string;
  descripcion: string;
}

const VACIO: Formulario = { marca: '', modelo: '', categoriaId: '', tiendaId: '', cilindrada: '', precio: '', stock: '', imagen: '', descripcion: '' };

type Errores = Partial<Record<keyof Formulario, string>>;

function validar(f: Formulario): Errores {
  const e: Errores = {};
  if (f.marca.trim().length < 2) e.marca = 'Mínimo 2 caracteres';
  if (!f.modelo.trim()) e.modelo = 'Obligatorio';
  if (!f.categoriaId) e.categoriaId = 'Elige una categoría';
  if (!f.tiendaId) e.tiendaId = 'Elige una tienda';
  const cc = Number(f.cilindrada);
  if (!f.cilindrada || !Number.isInteger(cc) || cc < 50 || cc > 2500) e.cilindrada = 'Entero entre 50 y 2500';
  const precio = Number(f.precio);
  if (!f.precio || Number.isNaN(precio) || precio <= 0) e.precio = 'Debe ser mayor a 0';
  const stock = Number(f.stock);
  if (f.stock === '' || !Number.isInteger(stock) || stock < 0) e.stock = 'Entero mayor o igual a 0';
  if (f.descripcion.length > 500) e.descripcion = 'Máximo 500 caracteres';
  return e;
}

function GestionMotos() {
  const [motos, setMotos] = useState<Moto[]>([]);
  const [catalogos, setCatalogos] = useState<CatalogosMoto>({ categorias: [], marcas: [], tiendas: [] });
  const [form, setForm] = useState<Formulario>(VACIO);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [errores, setErrores] = useState<Errores>({});
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [verEliminadas, setVerEliminadas] = useState(true);
  const [verPdf, setVerPdf] = useState(false);

  const [version, setVersion] = useState(0);
  const cargar = () => setVersion((v) => v + 1); // vuelve a pedir la lista

  useEffect(() => {
    Promise.all([api<Moto[]>('/motos/gestion'), api<CatalogosMoto>('/motos/catalogos')])
      .then(([m, c]) => {
        setMotos(m);
        setCatalogos(c);
      })
      .catch((e: Error) => setError(e.message));
  }, [version]);

  const nueva = () => {
    setForm(VACIO);
    setEditandoId(null);
    setErrores({});
    setMostrarForm(true);
  };

  const editar = (m: Moto) => {
    setForm({
      marca: m.marca, modelo: m.modelo, categoriaId: String(m.categoriaId), tiendaId: String(m.tiendaId),
      cilindrada: String(m.cilindrada), precio: String(m.precio), stock: String(m.stock),
      imagen: m.imagen ?? '', descripcion: m.descripcion ?? '',
    });
    setEditandoId(m.id);
    setErrores({});
    setMostrarForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const guardar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    const errs = validar(form);
    setErrores(errs);
    if (Object.keys(errs).length > 0) return;

    const cuerpo = {
      marca: form.marca.trim(), modelo: form.modelo.trim(),
      categoriaId: Number(form.categoriaId), tiendaId: Number(form.tiendaId),
      cilindrada: Number(form.cilindrada), precio: Number(form.precio), stock: Number(form.stock),
      // vacío = sin imagen / sin descripción (al editar, así se pueden borrar)
      imagen: form.imagen.trim(), descripcion: form.descripcion.trim(),
    };
    try {
      if (editandoId) await api(`/motos/${editandoId}`, { method: 'PATCH', body: cuerpo });
      else await api('/motos', { method: 'POST', body: cuerpo });
      setMensaje(editandoId ? 'Moto actualizada' : 'Moto creada');
      setMostrarForm(false);
      cargar();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const eliminar = async (m: Moto) => {
    if (!window.confirm(`¿Eliminar "${m.nombre}"? (se puede restaurar después)`)) return;
    try {
      await api(`/motos/${m.id}`, { method: 'DELETE' });
      setMensaje(`"${m.nombre}" eliminada (eliminación lógica)`);
      cargar();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const restaurar = async (m: Moto) => {
    try {
      await api(`/motos/${m.id}/restaurar`, { method: 'PATCH' });
      setMensaje(`"${m.nombre}" restaurada`);
      cargar();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const campo = (clave: keyof Formulario, etiqueta: string, tipo = 'text', extra: { lista?: string } = {}) => (
    <label className="campo">
      {etiqueta}
      <input type={tipo} list={extra.lista} value={form[clave]} onChange={(e) => setForm({ ...form, [clave]: e.target.value })} />
      {errores[clave] && <small className="error-campo">{errores[clave]}</small>}
    </label>
  );

  const selector = (clave: 'categoriaId' | 'tiendaId', etiqueta: string, opciones: { id: number; nombre: string }[]) => (
    <label className="campo">
      {etiqueta}
      <select value={form[clave]} onChange={(e) => setForm({ ...form, [clave]: e.target.value })}>
        <option value="">— Elige —</option>
        {opciones.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
      </select>
      {errores[clave] && <small className="error-campo">{errores[clave]}</small>}
    </label>
  );

  const visibles = verEliminadas ? motos : motos.filter((m) => m.activo);

  return (
    <section className="admin-pagina">
      <div className="admin-encabezado">
        <h2>Gestión de motos</h2>
        <div className="acciones">
          <button className="btn-principal" onClick={nueva}>+ Nueva moto</button>
          <button className="btn-secundario" onClick={() => setVerPdf(true)}>👁 Ver PDF</button>
          <button className="btn-secundario" onClick={() => descargarPdf('/reportes/inventario/pdf', 'inventario-motos.pdf').catch((e: Error) => setError(e.message))}>⬇ Descargar PDF</button>
        </div>
      </div>

      {mensaje && <p className="ok">{mensaje}</p>}
      {error && <p className="error">{error}</p>}

      {mostrarForm && (
        <form className="tarjeta form-grid" onSubmit={guardar} noValidate>
          <h3>{editandoId ? 'Editar moto' : 'Nueva moto'}</h3>
          {campo('marca', 'Marca (elige o escribe una nueva)', 'text', { lista: 'lista-marcas' })}
          <datalist id="lista-marcas">
            {catalogos.marcas.map((m) => <option key={m.id} value={m.nombre} />)}
          </datalist>
          {campo('modelo', 'Modelo')}
          {selector('categoriaId', 'Categoría', catalogos.categorias)}
          {selector('tiendaId', 'Tienda', catalogos.tiendas)}
          {campo('cilindrada', 'Cilindrada (cc)', 'number')}
          {campo('precio', 'Precio (Bs.)', 'number')}
          {campo('stock', 'Stock', 'number')}
          {campo('imagen', 'URL de imagen (opcional)')}
          {campo('descripcion', 'Descripción (opcional)')}
          <div className="acciones">
            <button type="submit" className="btn-principal">Guardar</button>
            <button type="button" className="btn-secundario" onClick={() => setMostrarForm(false)}>Cancelar</button>
          </div>
        </form>
      )}

      <label className="check">
        <input type="checkbox" checked={verEliminadas} onChange={(e) => setVerEliminadas(e.target.checked)} /> Mostrar motos eliminadas
      </label>

      <div className="tabla-scroll">
        <table className="tabla">
          <thead>
            <tr><th>ID</th><th>Moto</th><th>Categoría</th><th>Tienda</th><th>cc</th><th>Precio</th><th>Stock</th><th>Estado</th><th>Acciones</th></tr>
          </thead>
          <tbody>
            {visibles.map((m) => (
              <tr key={m.id} className={m.activo ? '' : 'fila-inactiva'}>
                <td>{m.id}</td><td>{m.nombre}</td><td>{m.categoria}</td><td>{m.tienda}</td><td>{m.cilindrada}</td>
                <td>{formatoPrecio(m.precio)}</td><td>{m.stock}</td>
                <td><span className={`badge ${m.activo ? 'ok' : 'off'}`}>{m.activo ? 'Activa' : 'Eliminada'}</span></td>
                <td className="acciones">
                  {m.activo ? (
                    <>
                      <button className="btn-mini" onClick={() => editar(m)}>Editar</button>
                      <button className="btn-mini peligro" onClick={() => eliminar(m)}>Eliminar</button>
                    </>
                  ) : (
                    <button className="btn-mini" onClick={() => restaurar(m)}>Restaurar</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {verPdf && (
        <VisorPdf
          ruta="/reportes/inventario/pdf"
          nombreArchivo="inventario-motos.pdf"
          titulo="Inventario de motos"
          onCerrar={() => setVerPdf(false)}
        />
      )}
    </section>
  );
}

export default GestionMotos;