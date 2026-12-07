// src/controllers/productoController.js
const { db } = require('../db');
const { productos, categorias, proveedores } = require('../db/schema');
const { eq, and, ne, desc } = require('drizzle-orm');

// Helper para resolver tipo de ítem, control de stock, categoría y unidad personalizada
const normalizarDatosItem = (body) => {
  const {
    id_categoria,
    categoria_personalizada = null,
    id_proveedor = null,
    codigo,
    nombre,
    tipo_item = 'producto',
    tipo_item_personalizado = '',
    maneja_stock,
    descripcion = null,
    precio_compra,
    precio_venta,
    stock_actual,
    stock_minimo,
    unidad_medida = 'unidad',
    unidad_medida_personalizada = '',
    numero_serie = null,
    tipo_control = 'ESTANDAR',
    ficha_tecnica = null,
    id_usuario = null,
    created_by = null,
  } = body;

  // 1. Tipo de ítem: producto, servicio o personalizado
  const tipoBase = typeof tipo_item === 'string' ? tipo_item.trim() : 'producto';
  const tipoCustom = typeof tipo_item_personalizado === 'string' ? tipo_item_personalizado.trim() : '';

  let tipoItemFinal = tipoBase || 'producto';
  if (tipoBase.toLowerCase() === 'personalizado' || tipoBase.toLowerCase() === 'otro') {
    if (!tipoCustom) {
      return { error: 'Debes escribir una etiqueta para el tipo de ítem personalizado' };
    }
    tipoItemFinal = tipoCustom.slice(0, 80);
  } else {
    tipoItemFinal = tipoBase.slice(0, 80);
  }

  // 2. Control de stock: los servicios no manejan stock físico por defecto
  const esServicio = tipoItemFinal.toLowerCase() === 'servicio';
  const manejaStockFinal = esServicio
    ? 0
    : (maneja_stock === false || maneja_stock === 0 || maneja_stock === '0' ? 0 : 1);

  // 3. Categoría estándar o personalizada ("otro")
  const catCustom = typeof categoria_personalizada === 'string' ? categoria_personalizada.trim() : '';
  let idCategoriaFinal = null;
  let categoriaPersonalizadaFinal = null;

  if (String(id_categoria).toLowerCase() === 'otro' || (!id_categoria && catCustom)) {
    if (!catCustom) {
      return { error: 'Debes escribir el nombre de la categoría personalizada' };
    }
    categoriaPersonalizadaFinal = catCustom.slice(0, 100);
    idCategoriaFinal = null;
  } else if (id_categoria !== '' && id_categoria != null) {
    idCategoriaFinal = Number(id_categoria);
    categoriaPersonalizadaFinal = catCustom ? catCustom.slice(0, 100) : null;
  }

  // 4. Unidad de medida estándar o personalizada ("otro")
  const unidadBase = typeof unidad_medida === 'string' ? unidad_medida.trim() : '';
  const unidadCustom = typeof unidad_medida_personalizada === 'string' ? unidad_medida_personalizada.trim() : '';
  let unidadFinal = unidadBase || (esServicio ? 'servicio' : 'unidad');

  if (unidadBase.toLowerCase() === 'otro' || unidadBase.toLowerCase() === 'personalizado') {
    if (!unidadCustom) {
      return { error: 'Debes escribir la unidad de medida personalizada' };
    }
    unidadFinal = unidadCustom.slice(0, 50);
  } else {
    unidadFinal = unidadFinal.slice(0, 50);
  }

  // 5. Sanitización numérica
  const precioCompraNum = precio_compra === '' || precio_compra == null ? 0 : Number(precio_compra);
  const precioVentaNum = precio_venta === '' || precio_venta == null ? 0 : Number(precio_venta);
  const stockActualNum = manejaStockFinal === 0
    ? 0
    : (stock_actual === '' || stock_actual == null ? 0 : Number(stock_actual));
  const stockMinimoNum = manejaStockFinal === 0
    ? 0
    : (stock_minimo === '' || stock_minimo == null ? 5 : Number(stock_minimo));
  const idProveedorFinal = id_proveedor === '' || id_proveedor == null ? null : Number(id_proveedor);
  const tipoControlFinal = esServicio
    ? 'SERVICIO'
    : (tipo_control || 'ESTANDAR');

  if ((!idCategoriaFinal && !categoriaPersonalizadaFinal) || !codigo || !nombre || precio_venta === undefined || precio_venta === '') {
    return { error: 'Faltan campos obligatorios: categoría, codigo, nombre o precio_venta' };
  }

  return {
    datos: {
      idCategoria: idCategoriaFinal,
      categoriaPersonalizada: categoriaPersonalizadaFinal,
      idProveedor: idProveedorFinal,
      codigo: String(codigo).trim(),
      nombre: String(nombre).trim(),
      tipoItem: tipoItemFinal,
      descripcion: descripcion || null,
      precioCompra: String(precioCompraNum),
      precioVenta: String(precioVentaNum),
      stockActual: stockActualNum,
      stockMinimo: stockMinimoNum,
      manejaStock: manejaStockFinal,
      unidadMedida: unidadFinal,
      numeroSerie: numero_serie || null,
      tipoControl: tipoControlFinal,
      fichaTecnica: ficha_tecnica ? JSON.stringify(ficha_tecnica) : null,
      createdBy: id_usuario ? Number(id_usuario) : (created_by ? Number(created_by) : null),
    },
  };
};

// Obtener todos los productos y servicios
exports.obtenerProductos = async (req, res) => {
  try {
    const rows = await db
      .select({
        id: productos.id,
        id_categoria: productos.idCategoria,
        categoria_personalizada: productos.categoriaPersonalizada,
        id_proveedor: productos.idProveedor,
        codigo: productos.codigo,
        nombre: productos.nombre,
        tipo_item: productos.tipoItem,
        descripcion: productos.descripcion,
        precio_compra: productos.precioCompra,
        precio_venta: productos.precioVenta,
        stock_actual: productos.stockActual,
        stock_minimo: productos.stockMinimo,
        maneja_stock: productos.manejaStock,
        unidad_medida: productos.unidadMedida,
        numero_serie: productos.numeroSerie,
        tipo_control: productos.tipoControl,
        ficha_tecnica: productos.fichaTecnica,
        created_by: productos.createdBy,
        activo: productos.activo,
        created_at: productos.createdAt,
        categoria: categorias.nombre,
        proveedor: proveedores.nombre,
      })
      .from(productos)
      .leftJoin(categorias, eq(productos.idCategoria, categorias.id))
      .leftJoin(proveedores, eq(productos.idProveedor, proveedores.id))
      .where(eq(productos.activo, 1))
      .orderBy(desc(productos.id));

    // Parsear la ficha técnica y priorizar categoría personalizada si existe
    const productosFormateados = rows.map(prod => ({
      ...prod,
      categoria: prod.categoria_personalizada || prod.categoria,
      ficha_tecnica: typeof prod.ficha_tecnica === 'string'
        ? JSON.parse(prod.ficha_tecnica)
        : prod.ficha_tecnica || {}
    }));

    res.json(productosFormateados);
  } catch (error) {
    console.error('Error al obtener productos:', error);
    res.status(500).json({ error: 'Error interno del servidor al obtener productos' });
  }
};

// Crear producto o servicio con caracterización técnica
exports.crearProducto = async (req, res) => {
  const { datos, error } = normalizarDatosItem(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  try {
    const existente = await db
      .select({ id: productos.id })
      .from(productos)
      .where(eq(productos.codigo, datos.codigo));

    if (existente.length > 0) {
      return res.status(400).json({ error: 'El código de producto ya está registrado' });
    }

    const [result] = await db.insert(productos).values({
      ...datos,
      createdBy: req.usuario?.id ? Number(req.usuario.id) : datos.createdBy,
      activo: 1,
    });

    res.status(201).json({ mensaje: 'Producto creado exitosamente', id: result.insertId });
  } catch (error) {
    console.error('Error al crear producto:', error);
    res.status(500).json({ error: 'Error al registrar el producto' });
  }
};

// Actualizar producto o servicio
exports.actualizarProducto = async (req, res) => {
  const { id } = req.params;
  const { datos, error } = normalizarDatosItem(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  try {
    const existente = await db
      .select({ id: productos.id })
      .from(productos)
      .where(and(eq(productos.codigo, datos.codigo), ne(productos.id, Number(id))));

    if (existente.length > 0) {
      return res.status(400).json({ error: 'El código ya pertenece a otro producto' });
    }

    const { createdBy: _omitCreatedBy, ...datosActualizar } = datos;

    const [result] = await db
      .update(productos)
      .set(datosActualizar)
      .where(eq(productos.id, Number(id)));

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Producto no encontrado para actualizar' });
    }

    res.json({ mensaje: 'Producto actualizado exitosamente' });
  } catch (error) {
    console.error('Error al actualizar producto:', error);
    res.status(500).json({ error: 'Error al actualizar el producto' });
  }
};

// Eliminar producto (Soft Delete)
exports.eliminarProducto = async (req, res) => {
  const { id } = req.params;
  try {
    const [result] = await db
      .update(productos)
      .set({ activo: 0 })
      .where(eq(productos.id, Number(id)));

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    res.json({ mensaje: 'Producto desactivado correctamente' });
  } catch (error) {
    console.error('Error al eliminar producto:', error);
    res.status(500).json({ error: 'Error interno al desactivar el producto' });
  }
};