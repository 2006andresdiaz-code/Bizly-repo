// src/controllers/authController.js
const { db } = require('../db');
const { usuarios, roles, empresas } = require('../db/schema');
const { eq, and, or, isNull, asc } = require('drizzle-orm');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validarNit, validarPassword } = require('../utils/validators');

const ROLES_BASE = [
  { id: 1, nombre: 'Administrador', descripcion: 'Acceso completo al sistema Bizly' },
  { id: 2, nombre: 'Vendedor', descripcion: 'Gestión de ventas, clientes y devoluciones' },
];

// Asegura que existan los roles base en la tabla roles (evita error FK en BD recién creada con drizzle-kit push)
const asegurarRolesBase = async () => {
  await db.insert(roles).ignore().values(ROLES_BASE);
};

// Mapea de forma segura el id_rol enviado desde el frontend hacia un rol existente (1 o 2)
const normalizarIdRol = (rawRol) => {
  const texto = String(rawRol ?? '').trim().toLowerCase();
  if (texto === '2' || texto === 'vendedor' || texto === 'seller') {
    return 2;
  }
  return 1;
};

// Resuelve de forma segura el id_empresa (tenant) desde el token autenticado
const resolverTenantId = (usuarioAuth) => {
  if (!usuarioAuth) return null;
  if (usuarioAuth.id_empresa) return Number(usuarioAuth.id_empresa);
  return Number(usuarioAuth.id) || null;
};

// Extrae sesión Bearer opcional (útil cuando un Admin autenticado crea un vendedor para su propio negocio)
const extraerSesionDesdeHeaderOpcional = (req) => {
  const authHeader = req.headers?.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.split(' ')[1];
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secreto_super_seguro');
    return {
      id: Number(decoded.id || 0),
      rol: Number(decoded.rol || 0),
      id_empresa: resolverTenantId(decoded),
    };
  } catch {
    return null;
  }
};

// --- OBTENER USUARIOS DEL NEGOCIO AUTENTICADO (GET - Estricto por id_empresa) ---
exports.obtenerUsuarios = async (req, res) => {
  try {
    const userId = Number(req.usuario?.id || 0);
    const tenantId = resolverTenantId(req.usuario);

    if (!userId || !tenantId) {
      return res.status(401).json({ error: 'Usuario no autenticado o sin empresa asignada' });
    }

    const rows = await db
      .select({
        id: usuarios.id,
        id_empresa: usuarios.idEmpresa,
        id_rol: usuarios.idRol,
        nombre: usuarios.nombre,
        apellido: usuarios.apellido,
        email: usuarios.email,
        tipo_negocio: usuarios.tipoNegocio,
        activo: usuarios.activo,
        created_at: usuarios.createdAt,
      })
      .from(usuarios)
      .where(
        and(
          eq(usuarios.activo, 1),
          or(
            eq(usuarios.idEmpresa, tenantId),
            and(isNull(usuarios.idEmpresa), eq(usuarios.id, userId))
          )
        )
      )
      .orderBy(asc(usuarios.id));

    res.json(rows);
  } catch (error) {
    console.error('Error al obtener usuarios:', error);
    res.status(500).json({ error: 'Error al obtener usuarios', detalle: error.message });
  }
};

// Helper para normalizar tipo de negocio estándar o personalizado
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

// --- REGISTRAR USUARIO / NUEVO NEGOCIO (POST) ---
exports.registrar = async (req, res) => {
  const {
    nombre,
    apellido,
    email,
    password,
    id_rol,
    nombre_negocio,
    nit,
    tipo_negocio,
    tipo_negocio_personalizado,
  } = req.body;

  const nombreLimpio = typeof nombre === 'string' ? nombre.trim() : '';
  const apellidoLimpio = typeof apellido === 'string' ? apellido.trim() : '';
  const emailLimpio = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const nombreNegocioLimpio = typeof nombre_negocio === 'string' ? nombre_negocio.trim() : '';

  if (!nombreLimpio || !emailLimpio || !password) {
    return res.status(400).json({ error: 'Faltan campos obligatorios (nombre, email, password)' });
  }

  if (nombreLimpio.length > 50 || apellidoLimpio.length > 50) {
    return res.status(400).json({ error: 'Nombre y apellido no pueden superar los 50 caracteres.' });
  }

  if (emailLimpio.length > 100) {
    return res.status(400).json({ error: 'El correo electrónico no puede superar los 100 caracteres.' });
  }

  if (nombreNegocioLimpio.length > 80) {
    return res.status(400).json({ error: 'El nombre del negocio no puede superar los 80 caracteres.' });
  }

  const validPass = validarPassword(password);
  if (!validPass.valid) {
    return res.status(400).json({ error: validPass.error });
  }

  const validNit = validarNit(nit);
  if (!validNit.valid) {
    return res.status(400).json({ error: validNit.error });
  }

  const resultadoTipo = resolverTipoNegocio(tipo_negocio, tipo_negocio_personalizado);
  if (resultadoTipo.error) {
    return res.status(400).json({ error: resultadoTipo.error });
  }

  const sesionActiva = extraerSesionDesdeHeaderOpcional(req);
  const esAdminCreandoMiembro = Boolean(sesionActiva && sesionActiva.rol === 1 && sesionActiva.id_empresa);

  // En el registro público de un negocio nuevo, siempre se asigna Administrador (rol 1) por defecto.
  const idRolFinal = esAdminCreandoMiembro ? normalizarIdRol(id_rol) : 1;

  try {
    // 1. Garantizar que los roles base (1 = Administrador, 2 = Vendedor) existan antes de la llave foránea
    await asegurarRolesBase();

    // 2. Verificar duplicado de correo
    const existing = await db
      .select({ id: usuarios.id })
      .from(usuarios)
      .where(eq(usuarios.email, emailLimpio));

    if (existing.length > 0) {
      return res.status(400).json({ error: 'El correo electrónico ya está registrado' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(String(password), salt);

    // 3. Crear empresa si es un negocio nuevo (registro público) o heredar id_empresa si lo crea un Admin
    let idEmpresaFinal = esAdminCreandoMiembro ? Number(sesionActiva.id_empresa) : null;
    if (!idEmpresaFinal) {
      const [empresaRes] = await db.insert(empresas).values({
        nombre: (nombreNegocioLimpio || 'Mi Negocio').slice(0, 100),
        nit: validNit.value,
        tipoNegocio: resultadoTipo.valor,
        email: emailLimpio.slice(0, 150),
      });
      idEmpresaFinal = Number(empresaRes.insertId);
    }

    // 4. Insertar únicamente al usuario que llenó el formulario (sin usuarios/vendedores adicionales)
    const [result] = await db.insert(usuarios).values({
      idEmpresa: idEmpresaFinal,
      nombre: nombreLimpio.slice(0, 100),
      apellido: apellidoLimpio.slice(0, 100),
      email: emailLimpio.slice(0, 150),
      passwordHash,
      idRol: idRolFinal,
      tipoNegocio: resultadoTipo.valor,
      activo: 1,
      intentosFallidos: 0,
    });

    const nuevoId = Number(result.insertId);

    res.status(201).json({
      mensaje: 'Usuario registrado con éxito',
      id: nuevoId,
      id_empresa: idEmpresaFinal,
      id_rol: idRolFinal,
      nit: validNit.value,
      tipo_negocio: resultadoTipo.valor,
    });

  } catch (error) {
    const sqlCause = error?.cause || error;
    console.error('❌ Error detallado al registrar usuario:', {
      message: error.message,
      code: sqlCause?.code,
      errno: sqlCause?.errno,
      sqlMessage: sqlCause?.sqlMessage,
      stack: error.stack,
    });

    if (sqlCause?.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'El correo electrónico ya está registrado' });
    }

    const mensajeClaro = sqlCause?.sqlMessage
      ? `Error en base de datos al registrar el usuario: ${sqlCause.sqlMessage}`
      : 'Error en el servidor al registrar el usuario';

    res.status(500).json({
      error: mensajeClaro,
      detalle: sqlCause?.sqlMessage || error.message,
      codigo: sqlCause?.code || null,
    });
  }
};

// --- LOGIN CON GENERACIÓN DE JWT ---
exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Por favor ingresa correo y contraseña' });
  }

  try {
    const rows = await db
      .select({
        id: usuarios.id,
        id_empresa: usuarios.idEmpresa,
        nombre: usuarios.nombre,
        apellido: usuarios.apellido,
        email: usuarios.email,
        password_hash: usuarios.passwordHash,
        id_rol: usuarios.idRol,
        tipo_negocio: usuarios.tipoNegocio,
      })
      .from(usuarios)
      .where(and(eq(usuarios.email, email), eq(usuarios.activo, 1)));

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Usuario no encontrado o inactivo' });
    }

    const usuario = rows[0];
    const passwordValida = await bcrypt.compare(password, usuario.password_hash);

    if (!passwordValida) {
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    let idEmpresaFinal = usuario.id_empresa ? Number(usuario.id_empresa) : null;
    let empresaData = null;

    if (idEmpresaFinal) {
      const [emp] = await db.select().from(empresas).where(eq(empresas.id, idEmpresaFinal));
      empresaData = emp || null;
    } else {
      const [primera] = await db.select().from(empresas).orderBy(asc(empresas.id)).limit(1);
      if (primera) {
        idEmpresaFinal = Number(primera.id);
        empresaData = primera;
      } else {
        const [creada] = await db.insert(empresas).values({
          nombre: 'Mi Negocio',
          tipoNegocio: usuario.tipo_negocio || 'general',
          email: usuario.email,
        });
        idEmpresaFinal = Number(creada.insertId);
      }
      await db.update(usuarios).set({ idEmpresa: idEmpresaFinal }).where(eq(usuarios.id, usuario.id));
    }

    const token = jwt.sign(
      {
        id: usuario.id,
        id_empresa: idEmpresaFinal,
        email: usuario.email,
        rol: usuario.id_rol,
        tipo_negocio: usuario.tipo_negocio,
      },
      process.env.JWT_SECRET || 'secreto_super_seguro',
      { expiresIn: '8h' }
    );

    res.json({
      mensaje: 'Inicio de sesión exitoso',
      token,
      usuario: {
        id: usuario.id,
        id_empresa: idEmpresaFinal,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        email: usuario.email,
        rol: usuario.id_rol,
        tipo_negocio: empresaData?.tipoNegocio || usuario.tipo_negocio,
        empresa_nombre: empresaData?.nombre || null,
        empresa_nit: empresaData?.nit || '',
      },
    });

  } catch (error) {
    console.error('Error en la autenticación:', error);
    res.status(500).json({ error: 'Error de servidor al intentar iniciar sesión', detalle: error.message });
  }
};

// --- CAMBIAR CONTRASEÑA DEL USUARIO AUTENTICADO (PUT) ---
exports.cambiarPassword = async (req, res) => {
  const userId = Number(req.usuario?.id || 0);
  if (!userId) {
    return res.status(401).json({ error: 'Usuario no autenticado' });
  }

  const { password_actual, password_nueva } = req.body;

  if (!password_actual || !password_nueva) {
    return res.status(400).json({ error: 'Debes ingresar la contraseña actual y la nueva contraseña.' });
  }

  const validPass = validarPassword(password_nueva);
  if (!validPass.valid) {
    return res.status(400).json({ error: validPass.error });
  }

  try {
    const [user] = await db
      .select({
        id: usuarios.id,
        passwordHash: usuarios.passwordHash,
      })
      .from(usuarios)
      .where(and(eq(usuarios.id, userId), eq(usuarios.activo, 1)));

    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    const actualValida = await bcrypt.compare(String(password_actual), user.passwordHash);
    if (!actualValida) {
      return res.status(400).json({ error: 'La contraseña actual es incorrecta.' });
    }

    const salt = await bcrypt.genSalt(10);
    const nuevoHash = await bcrypt.hash(String(password_nueva), salt);

    await db
      .update(usuarios)
      .set({ passwordHash: nuevoHash })
      .where(eq(usuarios.id, userId));

    res.status(200).json({ mensaje: 'Contraseña actualizada correctamente.' });
  } catch (error) {
    console.error('Error al cambiar contraseña:', error);
    res.status(500).json({ error: 'Error de servidor al actualizar la contraseña', detalle: error.message });
  }
};

// --- ACTUALIZAR TIPO DE NEGOCIO DEL USUARIO / TENANT AUTENTICADO (PUT) ---
exports.actualizarTipoNegocio = async (req, res) => {
  const userId = req.usuario?.id;
  if (!userId) {
    return res.status(401).json({ error: 'Usuario no autenticado' });
  }

  const { tipo_negocio, tipo_negocio_personalizado } = req.body;
  const resultadoTipo = resolverTipoNegocio(tipo_negocio, tipo_negocio_personalizado);

  if (resultadoTipo.error) {
    return res.status(400).json({ error: resultadoTipo.error });
  }

  try {
    const [result] = await db
      .update(usuarios)
      .set({ tipoNegocio: resultadoTipo.valor })
      .where(and(eq(usuarios.id, Number(userId)), eq(usuarios.activo, 1)));

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    const tenantId = resolverTenantId(req.usuario);
    if (tenantId) {
      await db
        .update(empresas)
        .set({ tipoNegocio: resultadoTipo.valor })
        .where(eq(empresas.id, tenantId));
    }

    res.json({
      mensaje: 'Tipo de negocio actualizado con éxito',
      tipo_negocio: resultadoTipo.valor,
    });
  } catch (error) {
    console.error('Error al actualizar tipo de negocio:', error);
    res.status(500).json({
      error: 'Error de servidor al actualizar el tipo de negocio',
      detalle: error.message,
    });
  }
};