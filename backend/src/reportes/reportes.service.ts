import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { Response } from 'express';
import { DataSource } from 'typeorm';
import { ESTADOS } from '../pedidos/pedidos.dto';
import { Moto, MotosService } from '../motos/motos.service';

@Injectable()
export class ReportesService {
  constructor(
    private readonly motos: MotosService,
    private readonly db: DataSource,
  ) {}

  /** Datos para el panel y los gráficos: salen de las vistas de la base de datos */
  async estadisticas() {
    const [inv] = await this.db.query(
      `SELECT COALESCE(SUM(activo = 1), 0) AS modelosActivos,
              COALESCE(SUM(activo = 0), 0) AS modelosEliminados,
              COALESCE(SUM(CASE WHEN activo = 1 THEN stock END), 0) AS unidadesEnStock,
              COALESCE(SUM(CASE WHEN activo = 1 THEN stock * precio END), 0) AS valorInventario
       FROM motos`,
    );
    const marcas = await this.db.query(
      `SELECT marca, modelos, unidades_en_stock AS stock FROM vista_stock_por_marca ORDER BY unidades_en_stock DESC, marca`,
    );
    const estados = await this.db.query(
      `SELECT estado, COUNT(*) AS cantidad, COALESCE(SUM(total), 0) AS total FROM vista_pedidos GROUP BY estado`,
    );

    const porEstado = ESTADOS.map((e) => {
      const f = estados.find((x: { estado: string }) => x.estado === e);
      return { estado: e, cantidad: Number(f?.cantidad ?? 0), total: Number(f?.total ?? 0) };
    });
    const de = (e: string) => porEstado.find((x) => x.estado === e)!;

    return {
      resumen: {
        modelosActivos: Number(inv.modelosActivos),
        modelosEliminados: Number(inv.modelosEliminados),
        unidadesEnStock: Number(inv.unidadesEnStock),
        valorInventario: Number(inv.valorInventario),
        pedidosPendientes: de('pendiente').cantidad,
        pedidosTotales: porEstado.reduce((s, x) => s + x.cantidad, 0),
        ventas: de('confirmado').total + de('entregado').total, // los cancelados no cuentan
      },
      porMarca: marcas
        .filter((m: { modelos: number }) => Number(m.modelos) > 0)
        .map((m: { marca: string; modelos: number; stock: number }) => ({
          marca: m.marca,
          modelos: Number(m.modelos),
          stock: Number(m.stock),
        })),
      pedidosPorEstado: porEstado,
    };
  }

  /** Reporte en PDF del inventario (requisito 7) */
  async inventarioPdf(res: Response, generadoPor: string) {
    const motos: Moto[] = await this.motos.listarActivas();
    const doc = new PDFDocument({ margin: 40, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="inventario-motos.pdf"');
    doc.pipe(res);

    doc.fontSize(20).fillColor('#e63946').text('MOTO STORE', { align: 'left' });
    doc.fontSize(14).fillColor('#111').text('Reporte de inventario de motos');
    doc.fontSize(9).fillColor('#666').text(`Generado: ${new Date().toLocaleString('es-BO')}   |   Por: ${generadoPor}`);
    doc.moveDown(1);

    const columnas = [
      { titulo: 'ID', x: 40, ancho: 30 },
      { titulo: 'Nombre', x: 70, ancho: 150 },
      { titulo: 'Marca', x: 220, ancho: 80 },
      { titulo: 'cc', x: 300, ancho: 45 },
      { titulo: 'Precio (Bs.)', x: 345, ancho: 85 },
      { titulo: 'Stock', x: 430, ancho: 45 },
      { titulo: 'Valor (Bs.)', x: 475, ancho: 80 },
    ];
    const fila = (y: number, valores: string[], cabecera = false) => {
      if (cabecera) doc.rect(40, y - 4, 515, 20).fill('#111');
      doc.fontSize(9).fillColor(cabecera ? '#fff' : '#222');
      valores.forEach((v, i) => doc.text(v, columnas[i].x + 3, y, { width: columnas[i].ancho - 6, lineBreak: false }));
    };
    const dinero = (n: number) => n.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    let y = doc.y;
    fila(y, columnas.map((c) => c.titulo), true);
    y += 22;

    let totalStock = 0;
    let totalValor = 0;
    motos.forEach((m, i) => {
      if (y > 770) {
        doc.addPage();
        y = 50;
        fila(y, columnas.map((c) => c.titulo), true);
        y += 22;
      }
      if (i % 2 === 0) doc.rect(40, y - 4, 515, 18).fill('#f2f2f2');
      const valor = m.stock * m.precio;
      totalStock += m.stock;
      totalValor += valor;
      fila(y, [String(m.id), m.nombre, m.marca, String(m.cilindrada), dinero(m.precio), String(m.stock), dinero(valor)]);
      y += 18;
    });

    y += 10;
    doc.moveTo(40, y).lineTo(555, y).strokeColor('#999').stroke();
    doc.fontSize(10).fillColor('#111').text(`Modelos: ${motos.length}    Unidades en stock: ${totalStock}    Valor total del inventario: Bs. ${dinero(totalValor)}`, 40, y + 8);

    doc.end();
  }
}
