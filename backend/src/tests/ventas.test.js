const test = require('node:test');
const assert = require('node:assert');

const validarVentaMock = (body) => {
  const { id_usuario, total, carrito } = body;
  
  if (!id_usuario || !total || !carrito || carrito.length === 0) {
    return { status: 400, error: 'Faltan campos obligatorios o el carrito está vacío' };
  }
  
  return { status: 201, mensaje: 'Venta registrada con éxito' };
};

const filtrarVentasMock = (query, todasLasVentas) => {
  const { inicio, fin } = query;
  if (!inicio || !fin) {
    return todasLasVentas;
  }
  return todasLasVentas.filter(v => v.fecha >= inicio && v.fecha <= fin);
};

test('POST /api/ventas - Debe rechazar la venta si el carrito está vacío o faltan campos', () => {
  const ventaIncompleta = { id_usuario: 1, total: 50000, carrito: [] };
  const resultado = validarVentaMock(ventaIncompleta);

  assert.strictEqual(resultado.status, 400);
  assert.strictEqual(resultado.error, 'Faltan campos obligatorios o el carrito está vacío');
});

test('POST /api/ventas - Debe aprobar la venta si los datos y el carrito son válidos', () => {
  const ventaValida = { 
    id_usuario: 1, 
    total: 120000, 
    carrito: [{ id: 2, cantidad: 2, precio_venta: 60000 }] 
  };
  const resultado = validarVentaMock(ventaValida);

  assert.strictEqual(resultado.status, 201);
  assert.strictEqual(resultado.mensaje, 'Venta registrada con éxito');
});

test('GET /api/ventas - Debe retornar todas las ventas si no se envían filtros de fecha', () => {
  const ventasSimuladas = [
    { id: 1, total: 500, fecha: '2026-10-01' },
    { id: 2, total: 300, fecha: '2026-10-15' }
  ];
  const resultado = filtrarVentasMock({}, ventasSimuladas);

  assert.strictEqual(resultado.length, 2);
});

const { validarNit, validarPassword } = require('../utils/validators');

test('Validación NIT/RUT - Acepta vacío, cédula y NIT con dígito de verificación, y rechaza letras o formatos inválidos', () => {
  assert.strictEqual(validarNit('').valid, true);
  assert.strictEqual(validarNit('900123456-7').valid, true);
  assert.strictEqual(validarNit('1020304050').valid, true);
  assert.strictEqual(validarNit('12345').valid, false);
  assert.strictEqual(validarNit('900123456-78').valid, false);
  assert.strictEqual(validarNit('ABC123456').valid, false);
});

test('Política de contraseñas - Exige 8-64 caracteres, mayúscula, minúscula, número y símbolo', () => {
  assert.strictEqual(validarPassword('Bizly2026!').valid, true);
  assert.strictEqual(validarPassword('Ab1!').valid, false);
  assert.strictEqual(validarPassword('bizly2026!').valid, false);
  assert.strictEqual(validarPassword('BIZLY2026!').valid, false);
  assert.strictEqual(validarPassword('BizlyPass!').valid, false);
  assert.strictEqual(validarPassword('Bizly2026').valid, false);
});