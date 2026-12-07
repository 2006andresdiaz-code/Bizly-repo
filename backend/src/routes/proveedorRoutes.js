// src/routes/proveedorRoutes.js
const express = require('express');
const router = express.Router();
const proveedorController = require('../controllers/proveedorController');
const { verificarToken } = require('../middlewares/authMiddleware');

// Rutas de compras primero para no colisionar con /:id
router.get('/compras', verificarToken, proveedorController.obtenerCompras);
router.post('/compras', verificarToken, proveedorController.registrarCompra);

// CRUD de proveedores
router.get('/', verificarToken, proveedorController.obtenerProveedores);
router.post('/', verificarToken, proveedorController.crearProveedor);
router.put('/:id', verificarToken, proveedorController.actualizarProveedor);
router.patch('/:id/estado', verificarToken, proveedorController.cambiarEstadoProveedor);

module.exports = router;
