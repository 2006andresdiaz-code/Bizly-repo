const express = require('express');
const router = express.Router();
const clienteController = require('../controllers/clienteController');
const { verificarToken } = require('../middlewares/authMiddleware');

// Cuentas por cobrar / Fiados (antes de /:id)
router.get('/creditos', verificarToken, clienteController.obtenerCreditosClientes);
router.post('/abonos', verificarToken, clienteController.registrarAbonoCredito);

router.get('/', verificarToken, clienteController.obtenerClientes);
router.post('/', verificarToken, clienteController.crearCliente);

router.put('/:id', verificarToken, clienteController.actualizarCliente);
router.patch('/:id/desactivar', verificarToken, clienteController.desactivarCliente);
router.patch('/:id/reactivar', verificarToken, clienteController.reactivarCliente);

module.exports = router;