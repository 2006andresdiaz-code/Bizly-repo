// src/index.js
const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Importar rutas desde la carpeta src/routes
const authRoutes = require('./routes/authRoutes');
const clienteRoutes = require('./routes/clienteRoutes');
const productoRoutes = require('./routes/productoRoutes');
const ventasRoutes = require('./routes/ventasRoutes');
const auditoriaRoutes = require('./routes/auditoriaRoutes');
const devolucionRoutes = require('./routes/devolucionRoutes'); // <-- 1. Ruta importada
const reporteRoutes = require('./routes/reporteRoutes');
const proveedorRoutes = require('./routes/proveedorRoutes');
const empresaRoutes = require('./routes/empresaRoutes');
const authController = require('./controllers/authController');
const { verificarToken } = require('./middlewares/authMiddleware');
const { ensureSchema } = require('./db/ensureSchema');

const app = express();
const PORT = process.env.PORT || 5000;

// Orígenes permitidos para CORS (Local + FRONTEND_URL en producción, soporta múltiples separados por coma)
const origenesPermitidos = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  ...String(process.env.FRONTEND_URL || '')
    .split(',')
    .map((url) => url.trim().replace(/\/+$/, ''))
    .filter(Boolean),
];

// Middlewares
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const limpio = origin.replace(/\/+$/, '');
      if (origenesPermitidos.includes(limpio)) {
        return callback(null, true);
      }
      return callback(new Error(`Origen CORS no permitido: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json());

// Registrar Rutas de la API
app.use('/api/auth', authRoutes);
app.get('/api/usuarios', verificarToken, authController.obtenerUsuarios);
app.use('/api/empresa', empresaRoutes);
app.use('/api/clientes', clienteRoutes);
app.use('/api/productos', productoRoutes);
app.use('/api/ventas', ventasRoutes);
app.use('/api/auditoria', auditoriaRoutes);
app.use('/api/devoluciones', devolucionRoutes); // <-- 2. Ruta registrada
app.use('/api/reportes', reporteRoutes);
app.use('/api/proveedores', proveedorRoutes);

// Ruta de prueba general
app.get('/', (req, res) => {
  res.json({ message: '¡Bizly funcionando correctamente!' });
});

// Verificar esquema MySQL y luego iniciar servidor
ensureSchema().finally(() => {
  app.listen(PORT, () => {
    console.log(`Servidor corriendo en el puerto ${PORT}`);
  });
});