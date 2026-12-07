// backend/tests/k6/load-test.js
// Prueba de carga escalonada con k6 para el backend de Bizly e identificación detallada de códigos de error.
// Uso ejemplo:
//   k6 run -e BASE_URL=http://localhost:5000 -e K6_EMAIL=admin@negocio.com -e K6_PASSWORD=tu_clave tests/k6/load-test.js

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';

// Variables de entorno seguras para local (nunca quemar contraseñas reales)
const BASE_URL = (__ENV.BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');
const K6_EMAIL = __ENV.K6_EMAIL || 'admin@bizly.local';
const K6_PASSWORD = __ENV.K6_PASSWORD || 'cambiar_en_env_local';
const SUMMARY_OUTPUT_PATH = __ENV.K6_SUMMARY_OUT || 'tests/k6/k6-summary.json';

// Contadores personalizados por código/tipo de error HTTP o red
const err400BadRequest = new Counter('err_400_bad_request');
const err401Unauthorized = new Counter('err_401_unauthorized');
const err403Forbidden = new Counter('err_403_forbidden');
const err404NotFound = new Counter('err_404_not_found');
const err429RateLimit = new Counter('err_429_rate_limit');
const err5xxServerError = new Counter('err_5xx_server_error');
const err0NetworkTimeout = new Counter('err_0_network_timeout');

export const options = {
  stages: [
    { duration: '15s', target: 10 }, // Subida gradual a 10 VUs
    { duration: '30s', target: 25 }, // Carga sostenida a 25 VUs
    { duration: '15s', target: 0 },  // Bajada controlada a 0 VUs
  ],
  thresholds: {
    http_req_duration: ['p(95)<1500'],
    http_req_failed: ['rate<0.05'],
  },
};

function extraerMensajeBreve(res) {
  if (!res) return 'Respuesta nula';
  if (res.status === 0) {
    return res.error || 'Error de red o timeout';
  }

  try {
    const data = res.json();
    if (data && typeof data === 'object') {
      const msg = data.error || data.mensaje || data.message || data.detalle;
      if (msg) return String(msg).replace(/\s+/g, ' ').trim().slice(0, 140);
    }
  } catch {
    // Cuerpo no JSON; usar texto plano truncado
  }

  const textoPlano = String(res.body || res.status_text || 'Error HTTP')
    .replace(/\s+/g, ' ')
    .trim();
  return textoPlano ? textoPlano.slice(0, 140) : `HTTP ${res.status}`;
}

/**
 * Clasifica respuestas fallidas (status === 0 o status >= 400), incrementa el contador
 * personalizado correspondiente e imprime un código estructurado en consola.
 */
function registrarError(res, endpoint) {
  const status = res ? Number(res.status || 0) : 0;
  if (status > 0 && status < 400) {
    return false;
  }

  if (status === 0) {
    err0NetworkTimeout.add(1);
  } else if (status === 400) {
    err400BadRequest.add(1);
  } else if (status === 401) {
    err401Unauthorized.add(1);
  } else if (status === 403) {
    err403Forbidden.add(1);
  } else if (status === 404) {
    err404NotFound.add(1);
  } else if (status === 429) {
    err429RateLimit.add(1);
  } else if (status >= 500) {
    err5xxServerError.add(1);
  } else {
    err400BadRequest.add(1);
  }

  const mensajeBreve = extraerMensajeBreve(res);
  console.error(`[K6-ERR-${status}] ${endpoint} -> ${mensajeBreve}`);
  return true;
}

export function setup() {
  const loginEndpoint = 'POST /api/auth/login';
  const payload = JSON.stringify({
    email: K6_EMAIL,
    password: K6_PASSWORD,
  });

  const res = http.post(`${BASE_URL}/api/auth/login`, payload, {
    headers: { 'Content-Type': 'application/json' },
    tags: { endpoint: loginEndpoint },
  });

  registrarError(res, loginEndpoint);

  let token = '';
  if (res.status === 200) {
    try {
      const body = res.json();
      token = body?.token || '';
    } catch {
      token = '';
    }
  }

  if (!token) {
    console.warn(
      `[K6-SETUP] No se obtuvo JWT desde ${BASE_URL}/api/auth/login. ` +
        'Pasa credenciales válidas con -e K6_EMAIL=... -e K6_PASSWORD=...'
    );
  }

  return { token };
}

export default function (data) {
  const headers = {
    'Content-Type': 'application/json',
    ...(data?.token ? { Authorization: `Bearer ${data.token}` } : {}),
  };

  const endpoints = [
    { path: '/api/productos', label: 'GET /api/productos' },
    { path: '/api/clientes', label: 'GET /api/clientes' },
    { path: '/api/reportes/rendimiento', label: 'GET /api/reportes/rendimiento' },
  ];

  for (const ep of endpoints) {
    const res = http.get(`${BASE_URL}${ep.path}`, {
      headers,
      tags: { endpoint: ep.label },
    });

    check(res, {
      [`${ep.label} responde 200`]: (r) => r.status === 200,
    });

    registrarError(res, ep.label);
  }

  sleep(1);
}

function obtenerConteoMetrica(data, nombreMetrica) {
  return Number(data?.metrics?.[nombreMetrica]?.values?.count || 0);
}

export function handleSummary(data) {
  const durationValues = data?.metrics?.http_req_duration?.values || {};
  const reqValues = data?.metrics?.http_reqs?.values || {};
  const failedValues = data?.metrics?.http_req_failed?.values || {};

  const errorCodes = {
    err_400_bad_request: obtenerConteoMetrica(data, 'err_400_bad_request'),
    err_401_unauthorized: obtenerConteoMetrica(data, 'err_401_unauthorized'),
    err_403_forbidden: obtenerConteoMetrica(data, 'err_403_forbidden'),
    err_404_not_found: obtenerConteoMetrica(data, 'err_404_not_found'),
    err_429_rate_limit: obtenerConteoMetrica(data, 'err_429_rate_limit'),
    err_5xx_server_error: obtenerConteoMetrica(data, 'err_5xx_server_error'),
    err_0_network_timeout: obtenerConteoMetrica(data, 'err_0_network_timeout'),
  };

  const totalErrores = Object.values(errorCodes).reduce((acc, n) => acc + n, 0);

  const resumen = {
    timestamp: new Date().toISOString(),
    base_url: BASE_URL,
    requests: {
      total: Number(reqValues.count || 0),
      rate_per_sec: Number((reqValues.rate || 0).toFixed(2)),
      failed_count: Number(failedValues.passes || 0),
      failed_rate: Number((failedValues.rate || 0).toFixed(4)),
    },
    latencies_ms: {
      min: Number((durationValues.min || 0).toFixed(2)),
      avg: Number((durationValues.avg || 0).toFixed(2)),
      med: Number((durationValues.med || 0).toFixed(2)),
      p90: Number((durationValues['p(90)'] || 0).toFixed(2)),
      p95: Number((durationValues['p(95)'] || 0).toFixed(2)),
      max: Number((durationValues.max || 0).toFixed(2)),
    },
    error_codes: {
      ...errorCodes,
      total_errors: totalErrores,
    },
    thresholds: {
      http_req_duration_p95_ok: Boolean(data?.metrics?.http_req_duration?.thresholds?.['p(95)<1500']?.ok),
      http_req_failed_rate_ok: Boolean(data?.metrics?.http_req_failed?.thresholds?.['rate<0.05']?.ok),
    },
  };

  const resumenConsola = [
    '',
    '====================================================================',
    '                 RESUMEN DE PRUEBA DE CARGA (k6) — BIZLY            ',
    '====================================================================',
    `Target         : ${BASE_URL}`,
    `Total requests : ${resumen.requests.total} (${resumen.requests.rate_per_sec} req/s)`,
    `Latencia avg   : ${resumen.latencies_ms.avg} ms | p95: ${resumen.latencies_ms.p95} ms | max: ${resumen.latencies_ms.max} ms`,
    '------------------ DESGLOSE DE CÓDIGOS DE ERROR --------------------',
    `  err_400_bad_request   : ${errorCodes.err_400_bad_request}`,
    `  err_401_unauthorized  : ${errorCodes.err_401_unauthorized}`,
    `  err_403_forbidden     : ${errorCodes.err_403_forbidden}`,
    `  err_404_not_found     : ${errorCodes.err_404_not_found}`,
    `  err_429_rate_limit    : ${errorCodes.err_429_rate_limit}`,
    `  err_5xx_server_error  : ${errorCodes.err_5xx_server_error}`,
    `  err_0_network_timeout : ${errorCodes.err_0_network_timeout}`,
    `  TOTAL ERRORES         : ${totalErrores}`,
    '====================================================================',
    `Reporte JSON guardado en: ${SUMMARY_OUTPUT_PATH}`,
    '',
  ].join('\n');

  return {
    stdout: resumenConsola,
    [SUMMARY_OUTPUT_PATH]: JSON.stringify(resumen, null, 2),
  };
}
