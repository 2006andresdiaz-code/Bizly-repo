import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '15s', target: 10 }, // Sube a 10 usuarios concurrentes
    { duration: '30s', target: 25 }, // Mantiene 25 usuarios concurrentes
    { duration: '15s', target: 0 },  // Reduce a 0 usuarios
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% de peticiones en menos de 500 ms
    http_req_failed: ['rate<0.01'],   // Menos del 1% de errores
  },
};

const BASE_URL = 'http://localhost:5000/api';

export function setup() {
  const loginPayload = JSON.stringify({
    email: 'sebastianagudelo072@gmail.com',
    password: 'ERMANITA',
  });
  const productoPayload = JSON.stringify({
  id_categoria: 1,
  codigo: codigoUnico,
  nombre: `Producto K6 ${sufijo}`,
  descripcion: 'Registro generado por prueba de rendimiento k6',
  precio_compra: 10000,
  precio_venta: 15000,
  stock_actual: 50,
});

  const params = {
    headers: { 'Content-Type': 'application/json' },
  };

  const res = http.post(`${BASE_URL}/auth/login`, loginPayload, params);

  if (res.status !== 200) {
    throw new Error(`Fallo en login -> Status: ${res.status} | Body: ${res.body}`);
  }

  const token = res.json('token');
  if (!token) {
    throw new Error(`Login respondió 200 pero no se encontró token en: ${res.body}`);
  }

  return { token };
}
export default function (data) {
  const authHeaders = {
    headers: {
      Authorization: `Bearer ${data.token}`,
      'Content-Type': 'application/json',
    },
  };

  // 1. Consulta de inventario (/api/productos)
  const resProductos = http.get(`${BASE_URL}/productos`, authHeaders);
  check(resProductos, {
    'GET /productos responde 200': (r) => r.status === 200,
  });

  // 2. Consulta de historial de ventas (/api/ventas)
  const resVentas = http.get(`${BASE_URL}/ventas`, authHeaders);
  check(resVentas, {
    'GET /ventas responde 200': (r) => r.status === 200,
  });

  // 3. Consulta de clientes (/api/clientes)
  const resClientes = http.get(`${BASE_URL}/clientes`, authHeaders);
  check(resClientes, {
    'GET /clientes responde 200': (r) => r.status === 200,
  });

  sleep(1);
}