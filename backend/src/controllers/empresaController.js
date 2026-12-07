// src/controllers/empresaController.js
const { db } = require('../db');
const { empresas, usuarios } = require('../db/schema');
const { eq } = require('drizzle-orm');
const { validarNit, validarTelefono } = require('../utils/validators');

const resolverTipoNegocio = (tipo_negocio, tipo_negocio_personalizado) => {
  const base = typeof tipo_negocio === 'string' ? tipo_negocio.trim() : '';
  const custom = typeof tipo_negocio_personalizado === 'string' ? tipo_negocio_personalizado.trim() : '';

  if (base.toLowerCase() === 'personalizado' || base.toLowerCase() === 'otro') {
    if (!custom) {
      return { error: 'Debes especificar el tipo de negocio personalizado' };
    }
    return { valor: custom.slice(0, 100) };
  }

  return { valor: (base || 'general').slice(0, 100) };
};

const obtenerOCrearEmpresaUsuario = async (usuarioAuth) => {
  const userId = Number(usuarioAuth?.id || 0);
  if (!userId) return null;

  const [userRow] = await db
    .select({
      id: usuarios.id,
      idEmpresa: usuarios.idEmpresa,
      email: usuarios.email,
      tipoNegocio: usuarios.tipoNegocio,
    })
    .from(usuarios)
    .where(eq(usuarios.id, userId));

  if (!userRow) return null;

  const tenantId = userRow.idEmpresa ? Number(userRow.idEmpresa) : Number(usuarioAuth?.id_empresa || 0);

  if (tenantId) {
    const [emp] = await db.select().from(empresas).where(eq(empresas.id, tenantId));
    if (emp) {
      if (!userRow.idEmpresa) {
        await db.update(usuarios).set({ idEmpresa: emp.id }).where(eq(usuarios.id, userId));
      }
      return emp;
    }
  }

  // Crear empresa base automáticamente si el tenant aún no tiene fila en empresas
  const [inserted] = await db.insert(empresas).values({
    nombre: 'Mi Negocio',
    nit: null,
    tipoNegocio: userRow.tipoNegocio || 'general',
    email: userRow.email || null,
  });
  const nuevoId = Number(inserted.insertId);
  await db.update(usuarios).set({ idEmpresa: nuevoId }).where(eq(usuarios.id, userId));

  const [creada] = await db.select().from(empresas).where(eq(empresas.id, nuevoId));
  return creada || null;
};

// GET /api/empresa — Obtener datos de Mi Empresa del negocio autenticado
exports.obtenerEmpresa = async (req, res) => {
  try {
    const empresa = await obtenerOCrearEmpresaUsuario(req.usuario);
    if (!empresa) {
      return res.status(404).json({ error: 'No se encontró la configuración de empresa.' });
    }

    res.status(200).json({
      id: empresa.id,
      nombre: empresa.nombre || 'Mi Negocio',
      nit: empresa.nit || '',
      tipo_negocio: empresa.tipoNegocio || 'general',
      telefono: empresa.telefono || '',
      email: empresa.email || '',
      direccion: empresa.direccion || '',
    });
  } catch (error) {
    console.error('Error al obtener configuración de empresa:', error);
    res.status(500).json({ error: 'Error al consultar los datos de la empresa', detalle: error.message });
  }
};

// PUT /api/empresa — Actualizar datos de Mi Empresa (incluyendo NIT / RUT)
exports.actualizarEmpresa = async (req, res) => {
  try {
    const esAdmin = String(req.usuario?.rol) === '1';
    if (!esAdmin) {
      return res.status(403).json({ error: 'Solo el Administrador puede editar la información de la empresa.' });
    }

    const empresa = await obtenerOCrearEmpresaUsuario(req.usuario);
    if (!empresa) {
      return res.status(404).json({ error: 'No se encontró la empresa del usuario autenticado.' });
    }

    const {
      nombre,
      nit,
      tipo_negocio,
      tipo_negocio_personalizado,
      telefono,
      email,
      direccion,
    } = req.body;

    const nombreLimpio = typeof nombre === 'string' ? nombre.trim() : empresa.nombre;
    if (!nombreLimpio) {
      return res.status(400).json({ error: 'El nombre del negocio es obligatorio.' });
    }
    if (nombreLimpio.length > 80) {
      return res.status(400).json({ error: 'El nombre del negocio no puede superar los 80 caracteres.' });
    }

    const validNit = validarNit(nit);
    if (!validNit.valid) {
      return res.status(400).json({ error: validNit.error });
    }

    const validTel = validarTelefono(telefono);
    if (!validTel.valid) {
      return res.status(400).json({ error: validTel.error });
    }

    const direccionLimpia = typeof direccion === 'string' ? direccion.trim() : '';
    if (direccionLimpia.length > 150) {
      return res.status(400).json({ error: 'La dirección comercial no puede superar los 150 caracteres.' });
    }

    const emailLimpio = typeof email === 'string' ? email.trim().slice(0, 100) : '';
    const resultadoTipo = resolverTipoNegocio(
      tipo_negocio !== undefined ? tipo_negocio : empresa.tipoNegocio,
      tipo_negocio_personalizado
    );
    if (resultadoTipo.error) {
      return res.status(400).json({ error: resultadoTipo.error });
    }

    await db
      .update(empresas)
      .set({
        nombre: nombreLimpio,
        nit: validNit.value,
        tipoNegocio: resultadoTipo.valor,
        telefono: validTel.value,
        email: emailLimpio || null,
        direccion: direccionLimpia || null,
      })
      .where(eq(empresas.id, empresa.id));

    // Sincronizar tipo_negocio en usuarios del mismo tenant
    await db
      .update(usuarios)
      .set({ tipoNegocio: resultadoTipo.valor })
      .where(eq(usuarios.idEmpresa, empresa.id));

    res.status(200).json({
      mensaje: 'Información de la empresa actualizada correctamente',
      empresa: {
        id: empresa.id,
        nombre: nombreLimpio,
        nit: validNit.value || '',
        tipo_negocio: resultadoTipo.valor,
        telefono: validTel.value || '',
        email: emailLimpio,
        direccion: direccionLimpia,
      },
      tipo_negocio: resultadoTipo.valor,
    });
  } catch (error) {
    console.error('Error al actualizar configuración de empresa:', error);
    res.status(500).json({ error: 'Error al actualizar los datos de la empresa', detalle: error.message });
  }
};
