// src/controllers/clienteController.js
const { db } = require('../db');
const { clientes, ventas, abonosCredito } = require('../db/schema');
const { eq, and, ne, gt, desc, sql } = require('drizzle-orm');

const resolverTenantId = (usuarioAuth) => {
  if (!usuarioAuth) return null;
  if (usuarioAuth.id_empresa) return Number(usuarioAuth.id_empresa);
  return Number(usuarioAuth.id) || null;
};

// --- OBTENER CLIENTES (Con total de compras, gastos y saldo pendiente a crédito) ---
const obtenerClientes = async (req, res) => {
  try {
    const activo = req.query.activo === '0' ? 0 : 1;

    const rows = await db
      .select({
        id: clientes.id,
        nombre: clientes.nombre,
        apellido: clientes.apellido,
        documento: clientes.documento,
        email: clientes.email,
        telefono: clientes.telefono,
        direccion: clientes.direccion,
        activo: clientes.activo,
        created_at: clientes.createdAt,
        updated_at: clientes.updatedAt,
        total_compras: sql`COUNT(${ventas.id})`.mapWith(Number),
        total_gastado: sql`COALESCE(SUM(${ventas.total}), 0)`.mapWith(Number),
        saldo_pendiente: sql`COALESCE(SUM(CASE WHEN ${ventas.estado} != 'anulada' THEN ${ventas.saldoPendiente} ELSE 0 END), 0)`.mapWith(Number),
      })
      .from(clientes)
      .leftJoin(ventas, eq(clientes.id, ventas.idCliente))
      .where(eq(clientes.activo, activo))
      .groupBy(clientes.id);

    res.json(rows);
  } catch (error) {
    console.error("Error al obtener clientes:", error);
    res.status(500).json({ error: "Error en el servidor al obtener clientes", detalle: error.message });
  }
};

// --- CREAR CLIENTE ---
const crearCliente = async (req, res) => {
  const { documento, nombre, apellido, telefono, email, direccion } = req.body;

  if (!nombre) {
    return res.status(400).json({ error: 'Faltan campos obligatorios (nombre)' });
  }

  try {
    if (documento) {
      const existingDoc = await db
        .select({ id: clientes.id })
        .from(clientes)
        .where(eq(clientes.documento, documento));

      if (existingDoc.length > 0) {
        return res.status(400).json({ error: 'Ya existe un cliente registrado con este número de documento' });
      }
    }

    const [resultado] = await db.insert(clientes).values({
      documento: documento || null,
      nombre,
      apellido: apellido || '',
      telefono: telefono || null,
      email: email || null,
      direccion: direccion || null,
      activo: 1,
    });

    res.status(201).json({ mensaje: "Cliente creado con éxito", id: resultado.insertId });
  } catch (error) {
    console.error("Error al crear cliente:", error);
    res.status(500).json({ error: "Error al registrar el cliente", detalle: error.message });
  }
};

// --- ACTUALIZAR CLIENTE (EDITAR) ---
const actualizarCliente = async (req, res) => {
  const { id } = req.params;
  const { documento, nombre, apellido, telefono, email, direccion } = req.body;

  if (!nombre) {
    return res.status(400).json({ error: 'El nombre es obligatorio' });
  }

  try {
    if (documento) {
      const existing = await db
        .select({ id: clientes.id })
        .from(clientes)
        .where(and(eq(clientes.documento, documento), ne(clientes.id, Number(id))));

      if (existing.length > 0) {
        return res.status(400).json({ error: 'Ese documento ya pertenece a otro cliente' });
      }
    }

    const [resultado] = await db
      .update(clientes)
      .set({
        documento: documento || null,
        nombre,
        apellido: apellido || '',
        telefono: telefono || null,
        email: email || null,
        direccion: direccion || null,
      })
      .where(eq(clientes.id, Number(id)));

    if (resultado.affectedRows === 0) {
      return res.status(404).json({ error: 'Cliente no encontrado' });
    }

    res.json({ mensaje: 'Cliente actualizado con éxito' });
  } catch (error) {
    console.error("Error al actualizar cliente:", error);
    res.status(500).json({ error: 'Error en el servidor al actualizar', detalle: error.message });
  }
};

// --- DESACTIVAR CLIENTE ---
const desactivarCliente = async (req, res) => {
  const { id } = req.params;
  try {
    await db.update(clientes).set({ activo: 0 }).where(eq(clientes.id, Number(id)));
    res.json({ mensaje: 'Cliente desactivado correctamente' });
  } catch (error) {
    console.error("Error al desactivar:", error);
    res.status(500).json({ error: 'Error al desactivar el cliente' });
  }
};

// --- REACTIVAR CLIENTE ---
const reactivarCliente = async (req, res) => {
  const { id } = req.params;
  try {
    await db.update(clientes).set({ activo: 1 }).where(eq(clientes.id, Number(id)));
    res.json({ mensaje: 'Cliente reactivado correctamente' });
  } catch (error) {
    console.error("Error al reactivar:", error);
    res.status(500).json({ error: 'Error al reactivar el cliente' });
  }
};

// --- GET /api/clientes/creditos — Deudas pendientes e historial de abonos por cliente ---
const obtenerCreditosClientes = async (req, res) => {
  try {
    const idClienteFiltro = req.query.id_cliente ? Number(req.query.id_cliente) : null;
    const usuarioAuth = req.usuario;
    const esAdmin = !usuarioAuth || String(usuarioAuth.rol) === '1';

    const condicionesVentas = [
      eq(ventas.esCredito, 1),
      ne(ventas.estado, 'anulada'),
    ];
    if (idClienteFiltro) {
      condicionesVentas.push(eq(ventas.idCliente, idClienteFiltro));
    } else {
      condicionesVentas.push(gt(ventas.saldoPendiente, '0'));
    }
    if (!esAdmin && usuarioAuth?.id) {
      condicionesVentas.push(eq(ventas.idVendedor, Number(usuarioAuth.id)));
    }

    const ventasCredito = await db
      .select({
        id_venta: ventas.id,
        numero_factura: ventas.numeroFactura,
        id_cliente: ventas.idCliente,
        cliente_nombre: clientes.nombre,
        cliente_apellido: clientes.apellido,
        cliente_documento: clientes.documento,
        total: ventas.total,
        monto_pagado: ventas.montoPagado,
        saldo_pendiente: ventas.saldoPendiente,
        fecha: ventas.createdAt,
      })
      .from(ventas)
      .innerJoin(clientes, eq(ventas.idCliente, clientes.id))
      .where(and(...condicionesVentas))
      .orderBy(desc(ventas.createdAt), desc(ventas.id));

    const condicionesAbonos = [];
    if (idClienteFiltro) {
      condicionesAbonos.push(eq(abonosCredito.idCliente, idClienteFiltro));
    }

    const abonosBase = db
      .select({
        id: abonosCredito.id,
        id_venta: abonosCredito.idVenta,
        numero_factura: ventas.numeroFactura,
        id_cliente: abonosCredito.idCliente,
        monto: abonosCredito.monto,
        metodo_pago: abonosCredito.metodoPago,
        fecha: abonosCredito.fecha,
        observaciones: abonosCredito.observaciones,
      })
      .from(abonosCredito)
      .leftJoin(ventas, eq(abonosCredito.idVenta, ventas.id));

    const historialAbonos = await (condicionesAbonos.length > 0
      ? abonosBase.where(and(...condicionesAbonos))
      : abonosBase
    ).orderBy(desc(abonosCredito.fecha), desc(abonosCredito.id));

    const saldoTotalPendiente = ventasCredito.reduce(
      (acc, v) => acc + Number(v.saldo_pendiente || 0),
      0
    );

    res.status(200).json({
      saldo_total_pendiente: Math.round(saldoTotalPendiente * 100) / 100,
      ventas_credito: ventasCredito.map((v) => ({
        ...v,
        total: Number(v.total || 0),
        monto_pagado: Number(v.monto_pagado || 0),
        saldo_pendiente: Number(v.saldo_pendiente || 0),
      })),
      abonos: historialAbonos.map((a) => ({
        ...a,
        monto: Number(a.monto || 0),
      })),
    });
  } catch (error) {
    console.error('Error al obtener créditos de clientes:', error);
    res.status(500).json({ error: 'Error al consultar cuentas por cobrar', detalle: error.message });
  }
};

// --- POST /api/clientes/abonos — Registrar abono parcial o total a una venta a crédito ---
const registrarAbonoCredito = async (req, res) => {
  try {
    const { id_venta, id_cliente, monto, metodo_pago = 'efectivo', observaciones = '' } = req.body;
    const idVentaNum = Number(id_venta);
    const idClienteNum = Number(id_cliente);
    const montoNum = Number(monto);

    if (!idVentaNum || !idClienteNum || !Number.isFinite(montoNum) || montoNum <= 0) {
      return res.status(400).json({ error: 'Indica factura, cliente y un monto de abono mayor a 0.' });
    }

    const tenantId = resolverTenantId(req.usuario);

    const resultado = await db.transaction(async (tx) => {
      const [venta] = await tx
        .select({
          id: ventas.id,
          idCliente: ventas.idCliente,
          total: ventas.total,
          montoPagado: ventas.montoPagado,
          saldoPendiente: ventas.saldoPendiente,
          esCredito: ventas.esCredito,
        })
        .from(ventas)
        .where(and(eq(ventas.id, idVentaNum), eq(ventas.idCliente, idClienteNum)));

      if (!venta) {
        throw new Error('VENTA_NO_ENCONTRADA');
      }

      const saldoActual = Number(venta.saldoPendiente || 0);
      if (saldoActual <= 0) {
        throw new Error('SIN_SALDO');
      }
      if (montoNum > saldoActual + 0.01) {
        throw new Error(`MONTO_EXCEDE:${saldoActual}`);
      }

      const pagadoNuevo = Math.round((Number(venta.montoPagado || 0) + montoNum) * 100) / 100;
      const saldoNuevo = Math.max(Math.round((saldoActual - montoNum) * 100) / 100, 0);

      const [abonoInsert] = await tx.insert(abonosCredito).values({
        idEmpresa: tenantId,
        idVenta: idVentaNum,
        idCliente: idClienteNum,
        monto: montoNum.toFixed(2),
        metodoPago: String(metodo_pago || 'efectivo').trim(),
        observaciones: String(observaciones || '').trim() || null,
      });

      await tx
        .update(ventas)
        .set({
          montoPagado: pagadoNuevo.toFixed(2),
          saldoPendiente: saldoNuevo.toFixed(2),
        })
        .where(eq(ventas.id, idVentaNum));

      return {
        id: abonoInsert.insertId,
        monto_pagado: pagadoNuevo,
        saldo_pendiente: saldoNuevo,
      };
    });

    res.status(201).json({
      mensaje:
        resultado.saldo_pendiente === 0
          ? 'Abono registrado. ¡Deuda saldada por completo!'
          : 'Abono registrado correctamente.',
      ...resultado,
    });
  } catch (error) {
    if (error.message === 'VENTA_NO_ENCONTRADA') {
      return res.status(404).json({ error: 'No se encontró la venta a crédito seleccionada.' });
    }
    if (error.message === 'SIN_SALDO') {
      return res.status(400).json({ error: 'Esta factura ya no tiene saldo pendiente.' });
    }
    if (String(error.message).startsWith('MONTO_EXCEDE:')) {
      const maxSaldo = Number(error.message.split(':')[1] || 0);
      return res.status(400).json({
        error: `El abono supera el saldo pendiente actual ($ ${maxSaldo.toLocaleString('es-CO')}).`,
      });
    }
    console.error('Error al registrar abono:', error);
    res.status(500).json({ error: 'Error al registrar el abono', detalle: error.message });
  }
};

module.exports = {
  obtenerClientes,
  crearCliente,
  actualizarCliente,
  desactivarCliente,
  reactivarCliente,
  obtenerCreditosClientes,
  registrarAbonoCredito,
};