// src/routes/empresaRoutes.js
const express = require('express');
const router = express.Router();
const empresaController = require('../controllers/empresaController');
const { verificarToken } = require('../middlewares/authMiddleware');

router.get('/', verificarToken, empresaController.obtenerEmpresa);
router.put('/', verificarToken, empresaController.actualizarEmpresa);

module.exports = router;
