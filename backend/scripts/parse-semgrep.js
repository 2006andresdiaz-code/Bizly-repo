#!/usr/bin/env node
// backend/scripts/parse-semgrep.js
// Parsea semgrep-report.json, asigna IDs secuenciales (SEC-001, ...) y extrae CWE, OWASP, Rule ID y ubicación exacta.

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '../..');
const INPUT_PATH = process.argv[2]
  ? path.resolve(process.cwd(), process.argv[2])
  : path.join(ROOT_DIR, 'semgrep-report.json');
const OUTPUT_MD_PATH = path.join(ROOT_DIR, 'semgrep-resumen.md');

const SEVERITY_ORDER = {
  ERROR: 0,
  WARNING: 1,
  INFO: 2,
};

function normalizarLista(valor) {
  if (!valor) return [];
  if (Array.isArray(valor)) {
    return valor.map((v) => String(v).trim()).filter(Boolean);
  }
  return [String(valor).trim()].filter(Boolean);
}

function extraerCodigoCWE(textoCwe) {
  const match = String(textoCwe).match(/CWE-\d+/i);
  return match ? match[0].toUpperCase() : String(textoCwe).trim();
}

function normalizarRuta(rutaArchivo) {
  if (!rutaArchivo) return 'desconocido';
  const absoluta = path.isAbsolute(rutaArchivo)
    ? rutaArchivo
    : path.resolve(process.cwd(), rutaArchivo);
  const relativa = path.relative(ROOT_DIR, absoluta);
  return (relativa && !relativa.startsWith('..') ? relativa : rutaArchivo).replace(/\\/g, '/');
}

function escaparMarkdown(texto) {
  return String(texto || '')
    .replace(/\r?\n+/g, ' ')
    .replace(/\|/g, '\\|')
    .trim();
}

function main() {
  if (!fs.existsSync(INPUT_PATH)) {
    console.error(`[SEMGREP-PARSE] No se encontró el archivo de reporte en: ${INPUT_PATH}`);
    console.error('Ejecuta primero "npm run security:scan" desde la carpeta backend/ para generar semgrep-report.json.');
    process.exit(1);
  }

  let reporte;
  try {
    const raw = fs.readFileSync(INPUT_PATH, 'utf8');
    reporte = JSON.parse(raw);
  } catch (err) {
    console.error(`[SEMGREP-PARSE] Error al leer o parsear JSON (${INPUT_PATH}): ${err.message}`);
    process.exit(1);
  }

  const resultadosCrudos = Array.isArray(reporte.results) ? reporte.results : [];
  const erroresScan = Array.isArray(reporte.errors) ? reporte.errors : [];

  // Ordenar por severidad (ERROR -> WARNING -> INFO), luego archivo y línea
  const ordenados = [...resultadosCrudos].sort((a, b) => {
    const sevA = SEVERITY_ORDER[String(a?.extra?.severity || 'INFO').toUpperCase()] ?? 99;
    const sevB = SEVERITY_ORDER[String(b?.extra?.severity || 'INFO').toUpperCase()] ?? 99;
    if (sevA !== sevB) return sevA - sevB;

    const pathA = normalizarRuta(a.path);
    const pathB = normalizarRuta(b.path);
    if (pathA !== pathB) return pathA.localeCompare(pathB);

    return (a?.start?.line || 0) - (b?.start?.line || 0);
  });

  const conteoSeveridad = { ERROR: 0, WARNING: 0, INFO: 0 };
  const conteoCWE = {};

  const hallazgos = ordenados.map((item, idx) => {
    const secId = `SEC-${String(idx + 1).padStart(3, '0')}`;
    const metadata = item?.extra?.metadata || {};
    const severidadRaw = String(item?.extra?.severity || 'INFO').toUpperCase();
    const severidad = SEVERITY_ORDER[severidadRaw] !== undefined ? severidadRaw : 'INFO';

    const cweList = normalizarLista(metadata.cwe);
    const cweCodigos = cweList.length > 0 ? cweList.map(extraerCodigoCWE) : ['SIN-CWE'];
    const cweDetalle = cweList.length > 0 ? cweList.join('; ') : 'SIN-CWE';

    const owaspList = normalizarLista(metadata.owasp);
    const owasp = owaspList.length > 0 ? owaspList.join('; ') : 'N/A';

    const ruleId = item.check_id || 'regla-desconocida';
    const ruta = normalizarRuta(item.path);
    const linea = item?.start?.line ?? 0;
    const ubicacion = `${ruta}:${linea}`;
    const mensaje = String(item?.extra?.message || 'Sin descripción').replace(/\s+/g, ' ').trim();

    conteoSeveridad[severidad] = (conteoSeveridad[severidad] || 0) + 1;
    for (const codigo of cweCodigos) {
      conteoCWE[codigo] = (conteoCWE[codigo] || 0) + 1;
    }

    return {
      id: secId,
      severidad,
      cweCodigos,
      cweDetalle,
      owasp,
      ruleId,
      ubicacion,
      mensaje,
    };
  });

  const cweOrdenados = Object.entries(conteoCWE).sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return a[0].localeCompare(b[0]);
  });

  // --- SALIDA ORDENADA EN CONSOLA ---
  console.log('\n====================================================================');
  console.log('               RESUMEN DE AUDITORÍA SAST (SEMGREP) — BIZLY          ');
  console.log('====================================================================');
  console.log(`Reporte origen : ${INPUT_PATH}`);
  console.log(`Total hallazgos: ${hallazgos.length}`);
  console.log(
    `Por severidad  : ERROR=${conteoSeveridad.ERROR} | WARNING=${conteoSeveridad.WARNING} | INFO=${conteoSeveridad.INFO}`
  );
  if (erroresScan.length > 0) {
    console.log(`Avisos de scan : ${erroresScan.length}`);
  }
  console.log('--------------------------------------------------------------------');

  if (hallazgos.length === 0) {
    console.log('Sin hallazgos de seguridad reportados en este escaneo.');
  } else {
    for (const h of hallazgos) {
      console.log(`[${h.id}] (${h.severidad}) ${h.cweCodigos.join(', ')} | OWASP: ${h.owasp}`);
      console.log(`  Rule ID  : ${h.ruleId}`);
      console.log(`  Ubicación: ${h.ubicacion}`);
      console.log(`  Mensaje  : ${h.mensaje}`);
      console.log('');
    }
  }

  console.log('-------------------- CONTEO AGRUPADO POR CWE -----------------------');
  if (cweOrdenados.length === 0) {
    console.log('  (Ningún código CWE detectado)');
  } else {
    for (const [cwe, count] of cweOrdenados) {
      console.log(`  ${cwe.padEnd(14, ' ')}: ${count}`);
    }
  }
  console.log('====================================================================\n');

  // --- GENERACIÓN DE semgrep-resumen.md EN LA RAÍZ ---
  const fechaIso = new Date().toISOString();
  const lineasMd = [
    '# Resumen de Seguridad SAST (Semgrep) — Bizly',
    '',
    `- **Fecha de análisis:** \`${fechaIso}\``,
    `- **Archivo analizado:** \`${normalizarRuta(INPUT_PATH)}\``,
    `- **Total de hallazgos:** **${hallazgos.length}**`,
    erroresScan.length > 0 ? `- **Errores/advertencias del escáner:** ${erroresScan.length}` : null,
    '',
    '## Conteo por Severidad',
    '',
    '| Severidad | Cantidad |',
    '| --- | ---: |',
    `| **ERROR** | ${conteoSeveridad.ERROR} |`,
    `| **WARNING** | ${conteoSeveridad.WARNING} |`,
    `| **INFO** | ${conteoSeveridad.INFO} |`,
    `| **TOTAL** | **${hallazgos.length}** |`,
    '',
    '## Conteo por Código CWE',
    '',
  ].filter((line) => line !== null);

  if (cweOrdenados.length === 0) {
    lineasMd.push('_No se detectaron códigos CWE en este análisis._', '');
  } else {
    lineasMd.push('| Código CWE | Hallazgos |', '| --- | ---: |');
    for (const [cwe, count] of cweOrdenados) {
      lineasMd.push(`| \`${cwe}\` | ${count} |`);
    }
    lineasMd.push('');
  }

  lineasMd.push('## Detalle de Hallazgos', '');

  if (hallazgos.length === 0) {
    lineasMd.push('No se encontraron vulnerabilidades o advertencias en los directorios analizados.', '');
  } else {
    lineasMd.push(
      '| ID | Severidad | CWE | OWASP | Rule ID | Archivo:Línea | Descripción |',
      '| --- | --- | --- | --- | --- | --- | --- |'
    );
    for (const h of hallazgos) {
      lineasMd.push(
        `| **${h.id}** | \`${h.severidad}\` | \`${escaparMarkdown(h.cweCodigos.join(', '))}\` | ${escaparMarkdown(h.owasp)} | \`${escaparMarkdown(h.ruleId)}\` | \`${escaparMarkdown(h.ubicacion)}\` | ${escaparMarkdown(h.mensaje)} |`
      );
    }
    lineasMd.push('');
  }

  fs.writeFileSync(OUTPUT_MD_PATH, lineasMd.join('\n'), 'utf8');
  console.log(`[SEMGREP-PARSE] Resumen Markdown generado en: ${OUTPUT_MD_PATH}`);
}

main();
