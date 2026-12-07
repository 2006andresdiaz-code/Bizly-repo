// src/routes/reporteRoutes.js
const express = require('express');
const router = express.Router();
const reporteController = require('../controllers/reporteController');
const { verificarToken } = require('../middlewares/authMiddleware');

// GET /api/reportes/rendimiento — Rendimiento de catálogo, comparativa e insights
router.get('/rendimiento', verificarToken, reporteController.obtenerRendimientoCatalogo);

module.exports = router;
