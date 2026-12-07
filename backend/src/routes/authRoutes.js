const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { verificarToken } = require('../middlewares/authMiddleware');

// Ruta para el inicio de sesión
router.post('/login', authController.login);

// Ruta para registrar un nuevo usuario (POST)
router.post('/registro', authController.registrar);

// Ruta protegida para obtener los usuarios del negocio autenticado (GET)
router.get('/usuarios', verificarToken, authController.obtenerUsuarios);

// Ruta protegida para actualizar el tipo de negocio del usuario autenticado (PUT)
router.put('/tipo-negocio', verificarToken, authController.actualizarTipoNegocio);

// Ruta protegida para cambiar contraseña del usuario autenticado (PUT)
router.put('/cambiar-password', verificarToken, authController.cambiarPassword);

module.exports = router;