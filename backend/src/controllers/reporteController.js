// src/controllers/reporteController.js
const { db } = require('../db');
const { productos, detalleVentas, ventas, devoluciones } = require('../db/schema');
const { eq, and, or, ne } = require('drizzle-orm');

function clasificarGrupoTipo(tipoItemRaw) {
  const limpio = String(tipoItemRaw || 'producto').trim().toLowerCase();
  if (limpio === 'servicio') return 'servicios';
  if (limpio === 'producto') return 'productos';
  return 'personalizados';
}

function esControlFisico(prod) {
  const esServicio = String(prod.tipo_item || 'producto').trim().toLowerCase() === 'servicio';
  const manejaStock =
    prod.maneja_stock === undefined || prod.maneja_stock === null
      ? !esServicio
      : Number(prod.maneja_stock) === 1;
  return !esServicio && manejaStock;
}

// GET /api/reportes/rendimiento — Clasificación de catálogo, comparativa e insights accionables
exports.obtenerRendimientoCatalogo = async (req, res) => {
  try {
    const usuarioAuth = req.usuario;
    const esAdmin = !usuarioAuth || String(usuarioAuth.rol) === '1';

    // 1. Catálogo activo (sin tablas nuevas)
    const catalogoRows = await db
      .select({
        id: productos.id,
        codigo: productos.codigo,
        nombre: productos.nombre,
        tipo_item: productos.tipoItem,
        precio_venta: productos.precioVenta,
        precio_compra: productos.precioCompra,
        stock_actual: productos.stockActual,
        stock_minimo: productos.stockMinimo,
        maneja_stock: productos.manejaStock,
        unidad_medida: productos.unidadMedida,
        created_at: productos.createdAt,
      })
      .from(productos)
      .where(eq(productos.activo, 1));

    // 2. Detalle de ventas reales (excluyendo anuladas + aislamiento por rol/usuario)
    const condicionesVentas = [ne(ventas.estado, 'anulada')];
    if (!esAdmin) {
      condicionesVentas.push(eq(ventas.idVendedor, Number(usuarioAuth.id)));
    }

    const detallesRows = await db
      .select({
        id_producto: detalleVentas.idProducto,
        cantidad: detalleVentas.cantidad,
        subtotal: detalleVentas.subtotal,
        precio_unit: detalleVentas.precioUnit,
        fecha_venta: ventas.createdAt,
      })
      .from(detalleVentas)
      .innerJoin(ventas, eq(detalleVentas.idVenta, ventas.id))
      .where(and(...condicionesVentas));

    // 3. Devoluciones reales (excluyendo rechazadas + aislamiento por rol/usuario)
    const condicionesDev = [ne(devoluciones.estado, 'rechazada')];
    if (!esAdmin) {
      condicionesDev.push(
        or(
          eq(devoluciones.idUsuario, Number(usuarioAuth.id)),
          eq(ventas.idVendedor, Number(usuarioAuth.id))
        )
      );
    }

    const devolucionesRows = await db
      .select({
        id_producto: devoluciones.idProducto,
        cantidad: devoluciones.cantidad,
        monto_reembolsado: devoluciones.montoReembolsado,
        motivo: devoluciones.motivo,
      })
      .from(devoluciones)
      .leftJoin(ventas, eq(devoluciones.idVenta, ventas.id))
      .where(and(...condicionesDev));

    const limite30DiasMs = Date.now() - 30 * 24 * 60 * 60 * 1000;

    // Mapas acumulados por producto
    const statsVentas = new Map();
    for (const row of detallesRows) {
      const idProd = Number(row.id_producto);
      const cant = Number(row.cantidad || 0);
      const monto = Number(row.subtotal ?? cant * Number(row.precio_unit || 0));
      const fechaMs = row.fecha_venta ? new Date(row.fecha_venta).getTime() : 0;

      const acc = statsVentas.get(idProd) || {
        unidades_vendidas: 0,
        unidades_vendidas_30d: 0,
        ingresos_totales: 0,
        ultima_venta: null,
      };

      acc.unidades_vendidas += cant;
      acc.ingresos_totales += monto;
      if (fechaMs >= limite30DiasMs) {
        acc.unidades_vendidas_30d += cant;
      }
      if (!acc.ultima_venta || (fechaMs && fechaMs > new Date(acc.ultima_venta).getTime())) {
        acc.ultima_venta = row.fecha_venta || acc.ultima_venta;
      }
      statsVentas.set(idProd, acc);
    }

    const statsDevoluciones = new Map();
    for (const row of devolucionesRows) {
      const idProd = Number(row.id_producto);
      const cant = Number(row.cantidad || 0);
      const monto = Number(row.monto_reembolsado || 0);

      const acc = statsDevoluciones.get(idProd) || {
        unidades_devueltas: 0,
        devoluciones_count: 0,
        monto_devuelto: 0,
      };
      acc.unidades_devueltas += cant;
      acc.devoluciones_count += 1;
      acc.monto_devuelto += monto;
      statsDevoluciones.set(idProd, acc);
    }

    // Consolidar métricas por ítem del catálogo
    const itemsEvaluados = catalogoRows.map((prod) => {
      const v = statsVentas.get(prod.id) || {
        unidades_vendidas: 0,
        unidades_vendidas_30d: 0,
        ingresos_totales: 0,
        ultima_venta: null,
      };
      const d = statsDevoluciones.get(prod.id) || {
        unidades_devueltas: 0,
        devoluciones_count: 0,
        monto_devuelto: 0,
      };

      const tasaDevolucion =
        v.unidades_vendidas > 0
          ? Math.min(Math.round((d.unidades_devueltas / v.unidades_vendidas) * 100), 100)
          : d.unidades_devueltas > 0
            ? 100
            : 0;

      const grupo = clasificarGrupoTipo(prod.tipo_item);
      const esFisico = esControlFisico(prod);
      const stockActual = Number(prod.stock_actual || 0);
      const stockMinimo = Number(prod.stock_minimo || 0);
      const precioVenta = Number(prod.precio_venta || 0);

      return {
        id: prod.id,
        codigo: prod.codigo || '',
        nombre: prod.nombre,
        tipo_item: prod.tipo_item || 'producto',
        tipo_grupo: grupo,
        es_fisico: esFisico,
        unidad_medida: prod.unidad_medida || 'uds.',
        precio_venta: precioVenta,
        stock_actual: stockActual,
        stock_minimo: stockMinimo,
        unidades_vendidas: v.unidades_vendidas,
        unidades_vendidas_30d: v.unidades_vendidas_30d,
        ingresos_totales: Math.round(v.ingresos_totales * 100) / 100,
        ultima_venta: v.ultima_venta,
        unidades_devueltas: d.unidades_devueltas,
        devoluciones_count: d.devoluciones_count,
        monto_devuelto: Math.round(d.monto_devuelto * 100) / 100,
        tasa_devolucion: tasaDevolucion,
        valor_inmovilizado: esFisico ? Math.round(stockActual * precioVenta * 100) / 100 : 0,
      };
    });

    // 4. Clasificación automática del catálogo
    const estrellas = itemsEvaluados
      .filter((i) => i.unidades_vendidas > 0)
      .sort((a, b) => b.ingresos_totales - a.ingresos_totales || b.unidades_vendidas - a.unidades_vendidas)
      .slice(0, 8);

    const estancados = itemsEvaluados
      .filter((i) => i.es_fisico && i.stock_actual > 0 && i.unidades_vendidas_30d === 0)
      .sort((a, b) => b.valor_inmovilizado - a.valor_inmovilizado || b.stock_actual - a.stock_actual)
      .slice(0, 8);

    const altaDevolucion = itemsEvaluados
      .filter((i) => i.unidades_devueltas > 0)
      .sort((a, b) => b.tasa_devolucion - a.tasa_devolucion || b.unidades_devueltas - a.unidades_devueltas)
      .slice(0, 8);

    const stockCritico = itemsEvaluados
      .filter((i) => {
        const umbral = Math.max(i.stock_minimo, 5);
        return i.es_fisico && i.unidades_vendidas > 0 && i.stock_actual <= umbral;
      })
      .sort((a, b) => a.stock_actual - b.stock_actual || b.unidades_vendidas - a.unidades_vendidas)
      .slice(0, 8);

    // 5. Comparativa Productos vs. Servicios vs. Personalizados
    const comparativaMap = {
      productos: { key: 'productos', label: 'Productos', ingresos: 0, unidades: 0, catalogo: 0 },
      servicios: { key: 'servicios', label: 'Servicios', ingresos: 0, unidades: 0, catalogo: 0 },
      personalizados: { key: 'personalizados', label: 'Personalizados', ingresos: 0, unidades: 0, catalogo: 0 },
    };

    for (const item of itemsEvaluados) {
      const bucket = comparativaMap[item.tipo_grupo] || comparativaMap.productos;
      bucket.ingresos += item.ingresos_totales;
      bucket.unidades += item.unidades_vendidas;
      bucket.catalogo += 1;
    }

    const totalIngresosCatalogo = Object.values(comparativaMap).reduce((s, b) => s + b.ingresos, 0);
    const totalUnidadesCatalogo = Object.values(comparativaMap).reduce((s, b) => s + b.unidades, 0);

    const comparativa = Object.values(comparativaMap).map((b) => ({
      ...b,
      ingresos: Math.round(b.ingresos * 100) / 100,
      pct_ingresos: totalIngresosCatalogo > 0 ? Math.round((b.ingresos / totalIngresosCatalogo) * 100) : 0,
      pct_unidades: totalUnidadesCatalogo > 0 ? Math.round((b.unidades / totalUnidadesCatalogo) * 100) : 0,
    }));

    // 6. Motor de reglas: Recomendaciones accionables en español
    const recomendaciones = [];

    if (estrellas.length > 0) {
      const lider = estrellas[0];
      const esServicio = lider.tipo_grupo === 'servicios';
      recomendaciones.push({
        id: `lider-${lider.id}`,
        tipo: 'oportunidad',
        etiqueta: esServicio ? 'Servicio líder' : 'Producto estrella',
        titulo: esServicio
          ? `"${lider.nombre}" lidera tus ingresos`
          : `"${lider.nombre}" impulsa tu facturación`,
        mensaje: esServicio
          ? `Generó $ ${lider.ingresos_totales.toLocaleString('es-CO')} en ${lider.unidades_vendidas} servicios vendidos → Destácalo en caja y crea paquetes recurrentes.`
          : `Acumula $ ${lider.ingresos_totales.toLocaleString('es-CO')} (${lider.unidades_vendidas} ${lider.unidad_medida}) → Mantén inventario disponible y ofrécelo en combos.`,
        accionRuta: '/ventas',
        accionTexto: 'Ir a Punto de Venta',
      });
    }

    estancados.slice(0, 2).forEach((item) => {
      recomendaciones.push({
        id: `estancado-${item.id}`,
        tipo: 'promo',
        etiqueta: 'Sin rotación',
        titulo: `Tienes ${item.stock_actual} ${item.unidad_medida} de "${item.nombre}" sin movimiento`,
        mensaje: `Representan $ ${item.valor_inmovilizado.toLocaleString('es-CO')} inmovilizados en inventario sin ventas en los últimos 30 días → Considera crear una promoción o descuento de salida.`,
        accionRuta: '/inventario',
        accionTexto: 'Revisar en Inventario',
      });
    });

    altaDevolucion.slice(0, 2).forEach((item) => {
      recomendaciones.push({
        id: `riesgo-${item.id}`,
        tipo: 'riesgo',
        etiqueta: 'Alta devolución',
        titulo: `"${item.nombre}" tiene ${item.tasa_devolucion}% de devoluciones`,
        mensaje: `Se han devuelto ${item.unidades_devueltas} ${item.unidad_medida} ($ ${item.monto_devuelto.toLocaleString('es-CO')} reembolsados) → Revisa calidad, proveedor o descripción antes de vender.`,
        accionRuta: '/reportes?tab=devoluciones',
        accionTexto: 'Ver devoluciones',
      });
    });

    stockCritico.slice(0, 2).forEach((item) => {
      recomendaciones.push({
        id: `reposicion-${item.id}`,
        tipo: 'reposicion',
        etiqueta: 'Reposición urgente',
        titulo: `"${item.nombre}" con alta rotación y solo ${item.stock_actual} en stock`,
        mensaje: `Registra ${item.unidades_vendidas} ${item.unidad_medida} vendidas y está en o por debajo de su mínimo (${Math.max(item.stock_minimo, 5)}) → Repón inventario pronto para evitar quiebres de stock.`,
        accionRuta: '/inventario',
        accionTexto: 'Reponer stock',
      });
    });

    const serviciosStat = comparativa.find((c) => c.key === 'servicios');
    if (serviciosStat && serviciosStat.ingresos > 0 && serviciosStat.pct_ingresos >= 30) {
      recomendaciones.push({
        id: 'servicios-share',
        tipo: 'oportunidad',
        etiqueta: 'Mix rentable',
        titulo: `Los servicios aportan el ${serviciosStat.pct_ingresos}% de tus ingresos`,
        mensaje: `Facturan $ ${serviciosStat.ingresos.toLocaleString('es-CO')} sin requerir almacenamiento físico → Potencia recordatorios y ventas cruzadas con tus productos.`,
        accionRuta: '/inventario',
        accionTexto: 'Gestionar servicios',
      });
    }

    res.status(200).json({
      resumen: {
        total_items_catalogo: itemsEvaluados.length,
        total_unidades_vendidas: totalUnidadesCatalogo,
        total_ingresos: Math.round(totalIngresosCatalogo * 100) / 100,
        conteo_estrellas: estrellas.length,
        conteo_estancados: estancados.length,
        conteo_riesgo: altaDevolucion.length,
        conteo_critico: stockCritico.length,
      },
      clasificacion: {
        estrellas,
        estancados,
        alta_devolucion: altaDevolucion,
        stock_critico: stockCritico,
      },
      comparativa,
      recomendaciones,
    });
  } catch (error) {
    console.error('Error al calcular rendimiento e insights:', error);
    res.status(500).json({
      error: 'Error interno al calcular el rendimiento del catálogo',
      detalle: error.message,
    });
  }
};
