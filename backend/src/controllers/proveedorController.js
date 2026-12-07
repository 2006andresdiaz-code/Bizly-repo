// src/controllers/proveedorController.js
const { db } = require('../db');
const { proveedores, compras, productos, movimientosInventario } = require('../db/schema');
const { eq, and, or, isNull, desc, sql } = require('drizzle-orm');

const resolverTenantId = (usuarioAuth) => {
  if (!usuarioAuth) return null;
  if (usuarioAuth.id_empresa) return Number(usuarioAuth.id_empresa);
  return Number(usuarioAuth.id) || null;
};

const filtroTenant = (columnaEmpresa, usuarioAuth) => {
  const tenantId = resolverTenantId(usuarioAuth);
  if (!tenantId) return undefined;
  const esAdmin = String(usuarioAuth?.rol) === '1';
  if (esAdmin) {
    return or(eq(columnaEmpresa, tenantId), isNull(columnaEmpresa));
  }
  return eq(columnaEmpresa, tenantId);
};

// GET /api/proveedores — Listar proveedores del negocio
exports.obtenerProveedores = async (req, res) => {
  try {
    const incluirInactivos = req.query.todos === '1';
    const condiciones = [];

    const tenantCond = filtroTenant(proveedores.idEmpresa, req.usuario);
    if (tenantCond) condiciones.push(tenantCond);
    if (!incluirInactivos) {
      condiciones.push(eq(proveedores.activo, 1));
    }

    const baseQuery = db
      .select({
        id: proveedores.id,
        id_empresa: proveedores.idEmpresa,
        nombre: proveedores.nombre,
        contacto: proveedores.contacto,
        telefono: proveedores.telefono,
        email: proveedores.email,
        direccion: proveedores.direccion,
        activo: proveedores.activo,
        created_at: proveedores.createdAt,
        total_compras: sql`COALESCE((SELECT COUNT(*) FROM compras WHERE compras.id_proveedor = ${proveedores.id}), 0)`.mapWith(Number),
        monto_comprado: sql`COALESCE((SELECT SUM(compras.total) FROM compras WHERE compras.id_proveedor = ${proveedores.id}), 0)`.mapWith(Number),
      })
      .from(proveedores);

    const rows = await (condiciones.length > 0 ? baseQuery.where(and(...condiciones)) : baseQuery)
      .orderBy(desc(proveedores.id));

    res.status(200).json(rows);
  } catch (error) {
    console.error('Error al obtener proveedores:', error);
    res.status(500).json({ error: 'Error al consultar proveedores', detalle: error.message });
  }
};

// POST /api/proveedores — Crear proveedor
exports.crearProveedor = async (req, res) => {
  try {
    const { nombre, contacto = '', telefono = '', email = '', direccion = '' } = req.body;
    if (!nombre || !String(nombre).trim()) {
      return res.status(400).json({ error: 'El nombre del proveedor es obligatorio' });
    }

    const tenantId = resolverTenantId(req.usuario);

    const [resultado] = await db.insert(proveedores).values({
      idEmpresa: tenantId,
      nombre: String(nombre).trim(),
      contacto: String(contacto || '').trim() || null,
      telefono: String(telefono || '').trim() || null,
      email: String(email || '').trim() || null,
      direccion: String(direccion || '').trim() || null,
      activo: 1,
    });

    res.status(201).json({
      mensaje: 'Proveedor creado con éxito',
      id: resultado.insertId,
    });
  } catch (error) {
    console.error('Error al crear proveedor:', error);
    res.status(500).json({ error: 'Error al registrar proveedor', detalle: error.message });
  }
};

// PUT /api/proveedores/:id — Actualizar proveedor
exports.actualizarProveedor = async (req, res) => {
  try {
    const idProv = Number(req.params.id);
    const { nombre, contacto = '', telefono = '', email = '', direccion = '' } = req.body;

    if (!idProv || !nombre || !String(nombre).trim()) {
      return res.status(400).json({ error: 'ID y nombre del proveedor son obligatorios' });
    }

    const condiciones = [eq(proveedores.id, idProv)];
    const tenantCond = filtroTenant(proveedores.idEmpresa, req.usuario);
    if (tenantCond) condiciones.push(tenantCond);

    const [resultado] = await db
      .update(proveedores)
      .set({
        nombre: String(nombre).trim(),
        contacto: String(contacto || '').trim() || null,
        telefono: String(telefono || '').trim() || null,
        email: String(email || '').trim() || null,
        direccion: String(direccion || '').trim() || null,
      })
      .where(and(...condiciones));

    if (resultado.affectedRows === 0) {
      return res.status(404).json({ error: 'Proveedor no encontrado' });
    }

    res.status(200).json({ mensaje: 'Proveedor actualizado con éxito' });
  } catch (error) {
    console.error('Error al actualizar proveedor:', error);
    res.status(500).json({ error: 'Error al actualizar proveedor', detalle: error.message });
  }
};

// PATCH /api/proveedores/:id/estado — Activar o desactivar proveedor
exports.cambiarEstadoProveedor = async (req, res) => {
  try {
    const idProv = Number(req.params.id);
    const activo = req.body?.activo === 0 || req.body?.activo === false ? 0 : 1;

    const condiciones = [eq(proveedores.id, idProv)];
    const tenantCond = filtroTenant(proveedores.idEmpresa, req.usuario);
    if (tenantCond) condiciones.push(tenantCond);

    const [resultado] = await db
      .update(proveedores)
      .set({ activo })
      .where(and(...condiciones));

    if (resultado.affectedRows === 0) {
      return res.status(404).json({ error: 'Proveedor no encontrado' });
    }

    res.status(200).json({
      mensaje: activo ? 'Proveedor reactivado correctamente' : 'Proveedor desactivado correctamente',
    });
  } catch (error) {
    console.error('Error al cambiar estado del proveedor:', error);
    res.status(500).json({ error: 'Error al actualizar estado del proveedor', detalle: error.message });
  }
};

// GET /api/proveedores/compras — Historial de compras / entradas
exports.obtenerCompras = async (req, res) => {
  try {
    const condiciones = [];
    const tenantCond = filtroTenant(compras.idEmpresa, req.usuario);
    if (tenantCond) condiciones.push(tenantCond);

    const baseQuery = db
      .select({
        id: compras.id,
        id_proveedor: compras.idProveedor,
        proveedor_nombre: proveedores.nombre,
        id_producto: compras.idProducto,
        producto_nombre: productos.nombre,
        producto_codigo: productos.codigo,
        unidad_medida: productos.unidadMedida,
        cantidad: compras.cantidad,
        costo_unitario: compras.costoUnitario,
        total: compras.total,
        fecha: compras.fecha,
        observaciones: compras.observaciones,
      })
      .from(compras)
      .leftJoin(proveedores, eq(compras.idProveedor, proveedores.id))
      .leftJoin(productos, eq(compras.idProducto, productos.id));

    const rows = await (condiciones.length > 0 ? baseQuery.where(and(...condiciones)) : baseQuery)
      .orderBy(desc(compras.fecha), desc(compras.id));

    res.status(200).json(rows);
  } catch (error) {
    console.error('Error al obtener compras:', error);
    res.status(500).json({ error: 'Error al consultar historial de compras', detalle: error.message });
  }
};

// POST /api/proveedores/compras — Registrar entrada de mercancía y sumar stock atómicamente
exports.registrarCompra = async (req, res) => {
  try {
    const {
      id_proveedor,
      id_producto,
      cantidad,
      costo_unitario,
      actualizar_costo = true,
      observaciones = '',
    } = req.body;

    const idProv = Number(id_proveedor);
    const idProd = Number(id_producto);
    const cant = Number(cantidad);
    const costo = Number(costo_unitario);

    if (!idProv || !idProd || !Number.isFinite(cant) || cant <= 0 || !Number.isFinite(costo) || costo < 0) {
      return res.status(400).json({
        error: 'Selecciona proveedor, producto, cantidad mayor a 0 y un costo unitario válido.',
      });
    }

    const tenantId = resolverTenantId(req.usuario);
    const totalCompra = Math.round(cant * costo * 100) / 100;

    const resultado = await db.transaction(async (tx) => {
      const [prod] = await tx
        .select({
          id: productos.id,
          nombre: productos.nombre,
          stockActual: productos.stockActual,
          manejaStock: productos.manejaStock,
          tipoItem: productos.tipoItem,
        })
        .from(productos)
        .where(eq(productos.id, idProd));

      if (!prod) {
        throw new Error('PRODUCTO_NO_ENCONTRADO');
      }

      const [compraInsert] = await tx.insert(compras).values({
        idEmpresa: tenantId,
        idProveedor: idProv,
        idProducto: idProd,
        cantidad: Math.round(cant),
        costoUnitario: costo.toFixed(2),
        total: totalCompra.toFixed(2),
        observaciones: String(observaciones || '').trim() || null,
      });

      const esFisico =
        Number(prod.manejaStock ?? 1) === 1 &&
        String(prod.tipoItem || 'producto').toLowerCase() !== 'servicio';

      const stockAnterior = Number(prod.stockActual || 0);
      const stockNuevo = esFisico ? stockAnterior + Math.round(cant) : stockAnterior;

      const updateFields = {};
      if (esFisico) {
        updateFields.stockActual = stockNuevo;
      }
      if (actualizar_costo && costo > 0) {
        updateFields.precioCompra = costo.toFixed(2);
      }
      updateFields.idProveedor = idProv;

      if (Object.keys(updateFields).length > 0) {
        await tx.update(productos).set(updateFields).where(eq(productos.id, idProd));
      }

      if (esFisico) {
        await tx.insert(movimientosInventario).values({
          idProducto: idProd,
          idUsuario: req.usuario?.id ? Number(req.usuario.id) : null,
          tipoMovimiento: 'ENTRADA_COMPRA',
          cantidad: Math.round(cant),
          stockAnterior,
          stockNuevo,
          motivo: String(observaciones || '').trim() || `Compra registrada #${compraInsert.insertId}`,
        });
      }

      return {
        id: compraInsert.insertId,
        stock_nuevo: stockNuevo,
        total: totalCompra,
      };
    });

    res.status(201).json({
      mensaje: 'Compra registrada e inventario actualizado con éxito',
      ...resultado,
    });
  } catch (error) {
    if (error.message === 'PRODUCTO_NO_ENCONTRADO') {
      return res.status(404).json({ error: 'El producto seleccionado no existe.' });
    }
    console.error('Error al registrar compra:', error);
    res.status(500).json({ error: 'Error al registrar la compra', detalle: error.message });
  }
};
