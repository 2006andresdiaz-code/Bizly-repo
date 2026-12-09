import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '10s', target: 5 },  // Sube a 5 usuarios creando registros
    { duration: '20s', target: 10 }, // Mantiene 10 usuarios concurrentes
    { duration: '10s', target: 0 },  // Reduce a 0 usuarios
  ],
  thresholds: {
    http_req_duration: ['p(95)<600'], // Escrituras en BD bajo 600 ms
    http_req_failed: ['rate<0.01'],   // Menos del 1% de errores
  },
};

const BASE_URL = 'http://localhost:5000/api';

export function setup() {
  const loginPayload = JSON.stringify({
    email: 'sebastianagudelo072@gmail.com',
    password: 'ERMANITA',
  });

  const params = {
    headers: { 'Content-Type': 'application/json' },
  };

  const res = http.post(`${BASE_URL}/auth/login`, loginPayload, params);

  if (res.status !== 200) {
    throw new Error(`Fallo en login -> Status: ${res.status} | Body: ${res.body}`);
  }

  return { token: res.json('token') };
}

export default function (data) {
  const authHeaders = {
    headers: {
      Authorization: `Bearer ${data.token}`,
      'Content-Type': 'application/json',
    },
  };

  const sufijo = `vu${__VU}_it${__ITER}_${Date.now()}`;
  const docUnico = `${String(Date.now()).slice(-6)}${String(__VU).padStart(2, '0')}${String(__ITER).padStart(2, '0')}`;
  const codigoUnico = `K6-${__VU}-${__ITER}-${String(Date.now()).slice(-5)}`;

  // 1. Crear cliente (POST /api/clientes)
  const clientePayload = JSON.stringify({
    nombre: `ClienteK6_${__VU}`,
    apellido: `Prueba_${__ITER}`,
    documento: docUnico,
    email: `cliente_${sufijo}@testbizly.com`,
    telefono: `300${String(__VU).padStart(2, '0')}${String(__ITER).padStart(5, '0')}`,
    direccion: 'Calle Prueba K6 #10-20',
  });

  const resCliente = http.post(`${BASE_URL}/clientes`, clientePayload, authHeaders);

  if (resCliente.status !== 201 && resCliente.status !== 200) {
    console.error(`Error POST /clientes -> ${resCliente.status}: ${resCliente.body}`);
  }

  check(resCliente, {
    'POST /clientes creado (200/201)': (r) => r.status === 201 || r.status === 200,
  });

  // 2. Crear producto (POST /api/productos)
  const productoPayload = JSON.stringify({
    id_categoria: 1,
    codigo: codigoUnico,
    nombre: `Producto K6 ${sufijo}`,
    descripcion: 'Registro generado por prueba de rendimiento k6',
    precio_compra: 10000,
    precio_venta: 15000,
    stock_actual: 50,
  });

  const resProducto = http.post(`${BASE_URL}/productos`, productoPayload, authHeaders);

  if (resProducto.status !== 201 && resProducto.status !== 200) {
    console.error(`Error POST /productos -> ${resProducto.status}: ${resProducto.body}`);
  }

  check(resProducto, {
    'POST /productos creado (200/201)': (r) => r.status === 201 || r.status === 200,
  });

  sleep(1);
}