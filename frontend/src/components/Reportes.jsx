// src/components/Reportes.jsx
import { useState, useEffect, useContext, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { EmpresaContext } from '../context/EmpresaContext';
import UserHeaderChip from './UserHeaderChip';
import { API_URL } from '../config/api';
import '../styles_components/Dashboard.css';
import '../styles_components/ventas.css';
import '../styles_components/Reportes.css';

const TABS_VALIDAS = ['ventas', 'devoluciones', 'rendimiento', 'cierre'];

function escaparCeldaCSV(valor) {
  const texto = String(valor ?? '');
  if (texto.includes(',') || texto.includes('"') || texto.includes('\n')) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

function esMismoDiaLocal(fechaRaw, referencia = new Date()) {
  if (!fechaRaw) return false;
  const f = new Date(fechaRaw);
  if (Number.isNaN(f.getTime())) return false;
  return (
    f.getFullYear() === referencia.getFullYear() &&
    f.getMonth() === referencia.getMonth() &&
    f.getDate() === referencia.getDate()
  );
}

function Reportes() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { usuario } = useContext(AuthContext) || {};
  const { nombreEmpresa } = useContext(EmpresaContext) || {};

  const tabParam = searchParams.get('tab');
  const [tabActiva, setTabActivaState] = useState(
    TABS_VALIDAS.includes(tabParam) ? tabParam : 'ventas'
  );

  useEffect(() => {
    if (TABS_VALIDAS.includes(tabParam) && tabParam !== tabActiva) {
      setTabActivaState(tabParam);
    }
  }, [tabParam, tabActiva]);

  const setTabActiva = (nuevaTab) => {
    setTabActivaState(nuevaTab);
    setAvisoInline('');
    setSearchParams(nuevaTab === 'ventas' ? {} : { tab: nuevaTab }, { replace: true });
  };

  // --- FEEDBACK INLINE (SIN ALERT NATIVO) ---
  const [avisoInline, setAvisoInline] = useState('');

  // --- ESTADOS DE REPORTE DE VENTAS ---
  const [ventas, setVentas] = useState([]);
  const [devoluciones, setDevoluciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtroTiempo, setFiltroTiempo] = useState('Todo');

  // --- ESTADOS DE INFORME DE DEVOLUCIONES ---
  const [fechaInicioDev, setFechaInicioDev] = useState('');
  const [fechaFinDev, setFechaFinDev] = useState('');
  const [motivoDev, setMotivoDev] = useState('');
  const [cargandoInformeDev, setCargandoInformeDev] = useState(false);
  const [errorInformeDev, setErrorInformeDev] = useState('');
  const [informeDevoluciones, setInformeDevoluciones] = useState({
    resumen: {
      total_devoluciones: 0,
      monto_total_devuelto: 0,
      unidades_devueltas: 0,
      producto_mas_devuelto: null,
    },
    detalle: [],
  });

  // --- ESTADOS DE RENDIMIENTO E INSIGHTS ---
  const [cargandoInsights, setCargandoInsights] = useState(false);
  const [errorInsights, setErrorInsights] = useState('');
  const [grupoInsightsActivo, setGrupoInsightsActivo] = useState('estrellas');
  const [datosInsights, setDatosInsights] = useState({
    resumen: {
      total_items_catalogo: 0,
      total_unidades_vendidas: 0,
      total_ingresos: 0,
      conteo_estrellas: 0,
      conteo_estancados: 0,
      conteo_riesgo: 0,
      conteo_critico: 0,
    },
    clasificacion: {
      estrellas: [],
      estancados: [],
      alta_devolucion: [],
      stock_critico: [],
    },
    comparativa: [],
    recomendaciones: [],
  });

  // --- ESTADOS DE CIERRE / ARQUEO DE CAJA ---
  const [baseInicialCaja, setBaseInicialCaja] = useState('0');
  const [conteoFisicoCaja, setConteoFisicoCaja] = useState('');
  const [observacionesCierre, setObservacionesCierre] = useState('');

  const cargarReportes = async () => {
    setCargando(true);
    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : ''
      };

      const [resVentas, resDevoluciones] = await Promise.all([
        fetch(`${API_URL}/api/ventas`, { method: 'GET', headers }),
        fetch(`${API_URL}/api/devoluciones`, { method: 'GET', headers }).catch(() => null)
      ]);

      if (resVentas && resVentas.ok) {
        const dataVentas = await resVentas.json();
        setVentas(Array.isArray(dataVentas) ? dataVentas : []);
      }

      if (resDevoluciones && resDevoluciones.ok) {
        const dataDev = await resDevoluciones.json();
        const listaDev = Array.isArray(dataDev) ? dataDev : (dataDev.devoluciones || []);
        setDevoluciones(listaDev);
      }
    } catch (error) {
      console.error("Error de conexión al cargar reportes:", error);
    } finally {
      setCargando(false);
    }
  };

  const cargarInformeDevoluciones = useCallback(async (filtros = {}) => {
    setCargandoInformeDev(true);
    setErrorInformeDev('');
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams();
      if (filtros.fechaInicio) params.set('fechaInicio', filtros.fechaInicio);
      if (filtros.fechaFin) params.set('fechaFin', filtros.fechaFin);
      if (filtros.motivo && filtros.motivo.trim()) params.set('motivo', filtros.motivo.trim());

      const queryString = params.toString();
      const url = `${API_URL}/api/devoluciones/informe${queryString ? `?${queryString}` : ''}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setErrorInformeDev(data.error || 'No se pudo cargar el informe de devoluciones.');
        return;
      }

      setInformeDevoluciones({
        resumen: data.resumen || {
          total_devoluciones: 0,
          monto_total_devuelto: 0,
          unidades_devueltas: 0,
          producto_mas_devuelto: null,
        },
        detalle: Array.isArray(data.detalle) ? data.detalle : [],
      });
    } catch (error) {
      console.error('Error al cargar informe de devoluciones:', error);
      setErrorInformeDev('Error de conexión con el servidor al consultar devoluciones.');
    } finally {
      setCargandoInformeDev(false);
    }
  }, []);

  const cargarRendimientoInsights = useCallback(async () => {
    setCargandoInsights(true);
    setErrorInsights('');
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/reportes/rendimiento`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setErrorInsights(data.error || 'No se pudo calcular el rendimiento del catálogo.');
        return;
      }

      setDatosInsights({
        resumen: data.resumen || {
          total_items_catalogo: 0,
          total_unidades_vendidas: 0,
          total_ingresos: 0,
          conteo_estrellas: 0,
          conteo_estancados: 0,
          conteo_riesgo: 0,
          conteo_critico: 0,
        },
        clasificacion: data.clasificacion || {
          estrellas: [],
          estancados: [],
          alta_devolucion: [],
          stock_critico: [],
        },
        comparativa: Array.isArray(data.comparativa) ? data.comparativa : [],
        recomendaciones: Array.isArray(data.recomendaciones) ? data.recomendaciones : [],
      });
    } catch (error) {
      console.error('Error al cargar rendimiento e insights:', error);
      setErrorInsights('Error de conexión con el servidor al consultar los insights.');
    } finally {
      setCargandoInsights(false);
    }
  }, []);

  useEffect(() => {
    cargarReportes();
    cargarInformeDevoluciones();
    cargarRendimientoInsights();
  }, [cargarInformeDevoluciones, cargarRendimientoInsights]);

  const aplicarFiltrosDevoluciones = (e) => {
    e.preventDefault();
    cargarInformeDevoluciones({
      fechaInicio: fechaInicioDev,
      fechaFin: fechaFinDev,
      motivo: motivoDev,
    });
  };

  const limpiarFiltrosDevoluciones = () => {
    setFechaInicioDev('');
    setFechaFinDev('');
    setMotivoDev('');
    cargarInformeDevoluciones({});
  };

  const cumpleFiltroTiempo = (fechaRaw) => {
    if (filtroTiempo === 'Todo') return true;
    if (!fechaRaw) return false;

    const fechaRegistro = new Date(fechaRaw);
    const hoy = new Date();

    if (filtroTiempo === 'Hoy') {
      return fechaRegistro.toDateString() === hoy.toDateString();
    }
    if (filtroTiempo === 'Semana') {
      const hace7Dias = new Date();
      hace7Dias.setDate(hoy.getDate() - 7);
      return fechaRegistro >= hace7Dias;
    }
    if (filtroTiempo === 'Mes') {
      return (
        fechaRegistro.getMonth() === hoy.getMonth() &&
        fechaRegistro.getFullYear() === hoy.getFullYear()
      );
    }
    return true;
  };

  const ventasPorFecha = ventas.filter((v) => cumpleFiltroTiempo(v.created_at));
  const devolucionesPorFecha = devoluciones.filter((d) =>
    cumpleFiltroTiempo(d.created_at || d.fecha || d.fecha_devolucion)
  );

  const ventasFiltradas = ventasPorFecha.filter((v) => {
    const numFacturaStr = `FAC-${String(v.id).padStart(5, '0')}`;
    return (
      numFacturaStr.toLowerCase().includes(busqueda.toLowerCase()) ||
      (v.metodo_pago && v.metodo_pago.toLowerCase().includes(busqueda.toLowerCase()))
    );
  });

  const totalVentas = ventasFiltradas.length;
  const ingresos = ventasFiltradas.reduce((acc, v) => acc + Number(v.total || 0), 0);
  const ticketPromedio = totalVentas > 0 ? ingresos / totalVentas : 0;
  const ivaRecaudado = ingresos * 0.19;

  const totalDevoluciones = devolucionesPorFecha.length;
  const montoReembolsado = devolucionesPorFecha.reduce(
    (acc, d) =>
      acc +
      Number(
        d.monto_reembolsado ??
          d.monto_reembolso ??
          d.total_reembolso ??
          d.total ??
          d.monto ??
          0
      ),
    0
  );

  const ingresosEfectivo = ventasFiltradas
    .filter((v) => v.metodo_pago?.toLowerCase().includes('efectivo'))
    .reduce((acc, v) => acc + Number(v.total), 0);
  const ingresosTarjeta = ventasFiltradas
    .filter((v) => v.metodo_pago?.toLowerCase().includes('tarjeta'))
    .reduce((acc, v) => acc + Number(v.total), 0);
  const ingresosTransf = ventasFiltradas
    .filter(
      (v) =>
        v.metodo_pago?.toLowerCase().includes('nequi') ||
        v.metodo_pago?.toLowerCase().includes('transf') ||
        v.metodo_pago?.toLowerCase().includes('daviplata')
    )
    .reduce((acc, v) => acc + Number(v.total), 0);

  // --- CÁLCULOS DE CIERRE / ARQUEO DE CAJA (SOLO HOY) ---
  const cierreHoy = useMemo(() => {
    const hoy = new Date();
    const ventasHoy = ventas.filter(
      (v) =>
        String(v.estado || '').toLowerCase() !== 'anulada' &&
        esMismoDiaLocal(v.created_at, hoy)
    );
    const devHoy = devoluciones.filter(
      (d) =>
        String(d.estado || '').toLowerCase() !== 'rechazada' &&
        esMismoDiaLocal(d.created_at || d.fecha || d.fecha_devolucion, hoy)
    );

    const efectivo = ventasHoy
      .filter((v) => v.metodo_pago?.toLowerCase().includes('efectivo'))
      .reduce((acc, v) => acc + Number(v.total || 0), 0);
    const tarjeta = ventasHoy
      .filter((v) => v.metodo_pago?.toLowerCase().includes('tarjeta'))
      .reduce((acc, v) => acc + Number(v.total || 0), 0);
    const transferencia = ventasHoy
      .filter(
        (v) =>
          v.metodo_pago?.toLowerCase().includes('nequi') ||
          v.metodo_pago?.toLowerCase().includes('transf') ||
          v.metodo_pago?.toLowerCase().includes('daviplata')
      )
      .reduce((acc, v) => acc + Number(v.total || 0), 0);
    const totalBruto = ventasHoy.reduce((acc, v) => acc + Number(v.total || 0), 0);

    const reembolsos = devHoy.reduce(
      (acc, d) =>
        acc +
        Number(
          d.monto_reembolsado ??
            d.monto_reembolso ??
            d.total_reembolso ??
            d.total ??
            d.monto ??
            0
        ),
      0
    );

    const baseNum = Number(baseInicialCaja) || 0;
    const efectivoEsperado = Math.max(baseNum + efectivo - reembolsos, 0);
    const tieneConteo = conteoFisicoCaja !== '' && Number.isFinite(Number(conteoFisicoCaja));
    const conteoNum = tieneConteo ? Number(conteoFisicoCaja) : 0;
    const diferencia = tieneConteo ? conteoNum - efectivoEsperado : null;

    return {
      cantidadVentas: ventasHoy.length,
      cantidadDevoluciones: devHoy.length,
      efectivo,
      tarjeta,
      transferencia,
      totalBruto,
      reembolsos,
      baseNum,
      efectivoEsperado,
      tieneConteo,
      conteoNum,
      diferencia,
    };
  }, [ventas, devoluciones, baseInicialCaja, conteoFisicoCaja]);

  const exportarAExcel = () => {
    if (ventasFiltradas.length === 0) {
      setAvisoInline('No hay ventas en el periodo seleccionado para exportar.');
      return;
    }

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "NO. FACTURA,FECHA,METODO DE PAGO,TOTAL\n";

    ventasFiltradas.forEach((v) => {
      const factura = `FAC-${String(v.id).padStart(5, '0')}`;
      const fecha = v.created_at ? new Date(v.created_at).toLocaleString() : 'N/A';
      const metodo = v.metodo_pago || 'N/A';
      const total = Number(v.total || 0);
      csvContent += `${escaparCeldaCSV(factura)},${escaparCeldaCSV(fecha)},${escaparCeldaCSV(metodo)},${total}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Reporte_Ventas_${filtroTiempo}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Exportar CSV del Informe de Devoluciones en el cliente con JS puro (UTF-8 BOM para Excel)
  const exportarDevolucionesCSV = () => {
    const lista = informeDevoluciones.detalle;
    if (lista.length === 0) {
      setAvisoInline('No hay devoluciones en el filtro actual para exportar.');
      return;
    }

    const encabezados = [
      'ID',
      'FECHA',
      'FACTURA',
      'CLIENTE',
      'PRODUCTO / SERVICIO',
      'CANTIDAD',
      'MOTIVO',
      'ESTADO',
      'VALOR REEMBOLSADO',
    ];

    const filas = lista.map((item) => [
      item.id,
      item.fecha ? new Date(item.fecha).toLocaleString() : 'N/A',
      item.numero_factura,
      item.cliente,
      item.producto,
      item.cantidad,
      item.motivo,
      item.estado,
      Number(item.valor || 0),
    ]);

    const contenido = [
      encabezados.map(escaparCeldaCSV).join(','),
      ...filas.map((fila) => fila.map(escaparCeldaCSV).join(',')),
    ].join('\n');

    const blob = new Blob([`\uFEFF${contenido}`], { type: 'text/csv;charset=utf-8;' });
    const urlBlob = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const fechaHoy = new Date().toISOString().slice(0, 10);
    link.setAttribute('href', urlBlob);
    link.setAttribute('download', `Informe_Devoluciones_${fechaHoy}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(urlBlob);
  };

  const { resumen: resumenDev, detalle: detalleDev } = informeDevoluciones;

  const obtenerClaseEstado = (estado) => {
    const limpio = String(estado || 'aprobada').toLowerCase();
    if (limpio === 'pendiente') return 'bizly-rep-estado-badge bizly-rep-estado-pendiente';
    if (limpio === 'rechazada') return 'bizly-rep-estado-badge bizly-rep-estado-rechazada';
    return 'bizly-rep-estado-badge bizly-rep-estado-aprobada';
  };

  const textoRangoImpresion =
    fechaInicioDev || fechaFinDev
      ? `Periodo: ${fechaInicioDev || 'Inicio'} a ${fechaFinDev || 'Actual'}`
      : 'Periodo: Histórico completo';

  const tituloEncabezado =
    tabActiva === 'devoluciones'
      ? 'Informe de Devoluciones'
      : tabActiva === 'rendimiento'
        ? 'Rendimiento e Insights'
        : tabActiva === 'cierre'
          ? 'Cierre / Arqueo de Caja'
          : 'Reportes y Facturación';

  const subtituloEncabezado =
    tabActiva === 'devoluciones'
      ? 'Análisis de reembolsos, motivos y productos devueltos sincronizado en tiempo real'
      : tabActiva === 'rendimiento'
        ? 'Clasificación automática del catálogo, comparativa Productos vs. Servicios y recomendaciones accionables'
        : tabActiva === 'cierre'
          ? 'Arqueo diario del turno actual, desglose por método de pago y conteo físico de efectivo'
          : 'Historial completo sincronizado con la base de datos';

  const itemsGrupoInsights = datosInsights.clasificacion?.[grupoInsightsActivo] || [];

  return (
    <div className="admin-container">
      <main className="main-content">
        <div className="bizly-page-container">
        {/* Encabezado visible únicamente al imprimir */}
        <div className="bizly-rep-print-header">
          <h2>
            {nombreEmpresa || 'Bizly'} — {tituloEncabezado}
          </h2>
          <p>
            {tabActiva === 'devoluciones'
              ? textoRangoImpresion
              : tabActiva === 'cierre'
                ? `Turno del día: ${new Date().toLocaleDateString('es-CO')} · Cajero: ${usuario?.nombre || 'Admin'}`
                : tabActiva === 'rendimiento'
                  ? 'Análisis del catálogo activo'
                  : `Filtro: ${filtroTiempo}`}{' '}
            · Generado el {new Date().toLocaleString()}
          </p>
        </div>

        <header className="top-header">
          <div>
            <div className="breadcrumbs">Bizly / Reportes e Historial</div>
            <h1>{tituloEncabezado}</h1>
            <p className="subtitle">{subtituloEncabezado}</p>
          </div>
          <div className="header-actions">
            {tabActiva === 'ventas' && (
              <button type="button" className="btn-reporte btn-excel" onClick={exportarAExcel}>
                📊 Exportar Excel
              </button>
            )}
            {tabActiva === 'devoluciones' && (
              <button type="button" className="btn-reporte btn-excel" onClick={exportarDevolucionesCSV}>
                📥 Exportar CSV
              </button>
            )}
            {tabActiva === 'rendimiento' && (
              <button
                type="button"
                className="btn-secondary"
                onClick={cargarRendimientoInsights}
                disabled={cargandoInsights}
              >
                ↻ {cargandoInsights ? 'Actualizando...' : 'Actualizar'}
              </button>
            )}
            <button type="button" className="btn-reporte btn-imprimir" onClick={() => window.print()}>
              🖨️{' '}
              {tabActiva === 'cierre'
                ? 'Imprimir Cierre'
                : tabActiva === 'devoluciones'
                  ? 'Imprimir informe'
                  : 'Imprimir Reporte'}
            </button>
            <UserHeaderChip />
          </div>
        </header>

        {avisoInline && (
          <div className="bizly-rep-inline-alert bizly-rep-no-print" role="status">
            <span>{avisoInline}</span>
            <button type="button" onClick={() => setAvisoInline('')} aria-label="Cerrar aviso">
              ×
            </button>
          </div>
        )}

        {/* Selector de Pestañas: Ventas, Devoluciones, Rendimiento e Insights, Cierre de Caja */}
        <div className="bizly-rep-tabs" role="tablist" aria-label="Tipo de reporte">
          <button
            type="button"
            role="tab"
            aria-selected={tabActiva === 'ventas'}
            className={`bizly-rep-tab ${tabActiva === 'ventas' ? 'bizly-rep-tab-active' : ''}`}
            onClick={() => setTabActiva('ventas')}
          >
            📄 Reporte de Ventas
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tabActiva === 'devoluciones'}
            className={`bizly-rep-tab ${tabActiva === 'devoluciones' ? 'bizly-rep-tab-active' : ''}`}
            onClick={() => setTabActiva('devoluciones')}
          >
            ↩️ Informe de Devoluciones
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tabActiva === 'rendimiento'}
            className={`bizly-rep-tab ${tabActiva === 'rendimiento' ? 'bizly-rep-tab-active' : ''}`}
            onClick={() => setTabActiva('rendimiento')}
          >
            📈 Rendimiento e Insights
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tabActiva === 'cierre'}
            className={`bizly-rep-tab ${tabActiva === 'cierre' ? 'bizly-rep-tab-active' : ''}`}
            onClick={() => setTabActiva('cierre')}
          >
            💵 Cierre de Caja
          </button>
        </div>

        {/* ============================================================
            PESTAÑA 1: REPORTE DE VENTAS (EXISTENTE)
           ============================================================ */}
        {tabActiva === 'ventas' && (
          <>
            {/* Botones de Filtro Rápido */}
            <div className="filtros-rapidos-bar bizly-rep-pills-bar">
              {['Hoy', 'Semana', 'Mes', 'Todo'].map((filtro) => (
                <button
                  key={filtro}
                  type="button"
                  onClick={() => setFiltroTiempo(filtro)}
                  className={`bizly-rep-pill ${filtroTiempo === filtro ? 'bizly-rep-pill-active' : ''}`}
                >
                  {filtro === 'Semana' ? 'Últimos 7 días' : filtro === 'Mes' ? 'Este Mes' : filtro === 'Todo' ? 'Histórico Completo' : 'Hoy'}
                </button>
              ))}
            </div>

            {/* 5 Tarjetas de resumen dinámicas (incluye Reembolsos) */}
            <div
              className="metrics-grid"
              style={{
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '16px',
                marginBottom: '20px'
              }}
            >
              <div className="metric-card">
                <div className="metric-icon metric-icon-green">📄</div>
                <div className="metric-info">
                  <h3>Ventas Totales</h3>
                  <p className="metric-value">{cargando ? '...' : totalVentas}</p>
                </div>
              </div>
              <div className="metric-card">
                <div className="metric-icon metric-icon-blue">💰</div>
                <div className="metric-info">
                  <h3>Ingresos Totales</h3>
                  <p className="metric-value">$ {cargando ? '...' : ingresos.toLocaleString()}</p>
                </div>
              </div>
              <div className="metric-card">
                <div className="metric-icon metric-icon-blue">📈</div>
                <div className="metric-info">
                  <h3>Ticket promedio</h3>
                  <p className="metric-value">$ {cargando ? '...' : Math.round(ticketPromedio).toLocaleString()}</p>
                </div>
              </div>
              <div className="metric-card">
                <div className="metric-icon metric-icon-red">🏛️</div>
                <div className="metric-info">
                  <h3>IVA estimado (19%)</h3>
                  <p className="metric-value">$ {cargando ? '...' : Math.round(ivaRecaudado).toLocaleString()}</p>
                </div>
              </div>
              <div className="metric-card" onClick={() => setTabActiva('devoluciones')} title="Ver Informe de Devoluciones">
                <div className="metric-icon metric-icon-red">↩️</div>
                <div className="metric-info">
                  <h3>Reembolsos ({cargando ? '...' : totalDevoluciones})</h3>
                  <p className="metric-value bizly-rep-refund-value">
                    $ {cargando ? '...' : montoReembolsado.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            {/* Desglose por Método de Pago - 3 COLUMNAS */}
            <div className="bizly-rep-payment-grid">
              <div className="bizly-rep-payment-card">
                <h4 className="bizly-rep-payment-label">💵 Efectivo</h4>
                <strong className="bizly-rep-payment-amount">$ {ingresosEfectivo.toLocaleString()}</strong>
              </div>
              <div className="bizly-rep-payment-card">
                <h4 className="bizly-rep-payment-label">💳 Tarjeta</h4>
                <strong className="bizly-rep-payment-amount">$ {ingresosTarjeta.toLocaleString()}</strong>
              </div>
              <div className="bizly-rep-payment-card">
                <h4 className="bizly-rep-payment-label">📱 Transferencia (Nequi)</h4>
                <strong className="bizly-rep-payment-amount">$ {ingresosTransf.toLocaleString()}</strong>
              </div>
            </div>

            {/* Tabla Detallada de Facturas */}
            <div className="panel table-panel bizly-rep-history-panel">
              <div className="bizly-rep-history-header">
                <h3 className="bizly-rep-history-title">HISTORIAL DE FACTURAS EMITIDAS</h3>
                <input
                  type="text"
                  className="bizly-rep-no-print bizly-rep-history-search"
                  placeholder="Filtrar por factura o método..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
              </div>

              {cargando ? (
                <p style={{ color: 'var(--text-secondary)', padding: '24px 8px', textAlign: 'center' }}>
                  Cargando registros...
                </p>
              ) : ventasFiltradas.length === 0 ? (
                <div className="bizly-empty-state" style={{ marginTop: '14px' }}>
                  <div className="bizly-empty-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 2v20l3-2 3 2 3-2 3 2 3-2 1 1V2H4z" />
                      <line x1="8" y1="8" x2="16" y2="8" />
                      <line x1="8" y1="12" x2="16" y2="12" />
                      <line x1="8" y1="16" x2="12" y2="16" />
                    </svg>
                  </div>
                  <h3 className="bizly-empty-title">
                    {busqueda.trim()
                      ? 'Sin facturas que coincidan con tu búsqueda'
                      : 'No hay facturas emitidas en este periodo'}
                  </h3>
                  <p className="bizly-empty-desc">
                    {busqueda.trim()
                      ? 'Prueba con otro número de factura o método de pago, o cambia el filtro de tiempo.'
                      : 'Registra una venta en el Punto de Venta y aparecerá reflejada aquí automáticamente.'}
                  </p>
                  <div className="bizly-empty-actions">
                    {busqueda.trim() ? (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setBusqueda('')}
                      >
                        Limpiar búsqueda
                      </button>
                    ) : (
                      <>
                        {filtroTiempo !== 'Todo' && (
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => setFiltroTiempo('Todo')}
                          >
                            Ver histórico completo
                          </button>
                        )}
                        <button
                          type="button"
                          className="bizly-empty-btn-primary"
                          onClick={() => navigate('/ventas')}
                        >
                          + Ir al Punto de Venta
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="bizly-rep-history-scroll">
                  <table className="bizly-table bizly-rep-history-table">
                    <thead>
                      <tr>
                        <th>NO. FACTURA</th>
                        <th>FECHA Y HORA</th>
                        <th>MÉTODO DE PAGO</th>
                        <th style={{ textAlign: 'right' }}>TOTAL</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ventasFiltradas.map((v) => (
                        <tr key={v.id}>
                          <td className="bizly-rep-invoice-id">
                            {v.numero_factura || `FAC-${String(v.id).padStart(5, '0')}`}
                          </td>
                          <td className="bizly-rep-invoice-meta">
                            {v.created_at ? new Date(v.created_at).toLocaleString() : 'Fecha no disponible'}
                          </td>
                          <td className="bizly-rep-invoice-method">
                            {v.es_credito ? 'Crédito / Fiado' : v.metodo_pago}
                          </td>
                          <td className="bizly-rep-invoice-total">$ {Number(v.total).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {/* ============================================================
            PESTAÑA 2: INFORME DE DEVOLUCIONES
           ============================================================ */}
        {tabActiva === 'devoluciones' && (
          <section aria-label="Informe de Devoluciones">
            {/* Barra de Filtros */}
            <form className="bizly-rep-filter-bar" onSubmit={aplicarFiltrosDevoluciones}>
              <div className="bizly-rep-filter-fields">
                <div className="bizly-rep-field">
                  <label htmlFor="dev-fecha-inicio">Fecha inicio</label>
                  <input
                    id="dev-fecha-inicio"
                    type="date"
                    value={fechaInicioDev}
                    onChange={(e) => setFechaInicioDev(e.target.value)}
                  />
                </div>

                <div className="bizly-rep-field">
                  <label htmlFor="dev-fecha-fin">Fecha fin</label>
                  <input
                    id="dev-fecha-fin"
                    type="date"
                    value={fechaFinDev}
                    onChange={(e) => setFechaFinDev(e.target.value)}
                  />
                </div>

                <div className="bizly-rep-field bizly-rep-field-grow">
                  <label htmlFor="dev-motivo">Motivo</label>
                  <input
                    id="dev-motivo"
                    type="text"
                    placeholder="Buscar por motivo (ej. vencido, defecto, garantía)..."
                    value={motivoDev}
                    onChange={(e) => setMotivoDev(e.target.value)}
                  />
                </div>
              </div>

              <div className="bizly-rep-filter-actions">
                <button type="submit" className="bizly-rep-btn bizly-rep-btn-primary">
                  Filtrar
                </button>
                <button
                  type="button"
                  className="bizly-rep-btn bizly-rep-btn-secondary"
                  onClick={limpiarFiltrosDevoluciones}
                >
                  Limpiar
                </button>
                <button
                  type="button"
                  className="bizly-rep-btn bizly-rep-btn-csv"
                  onClick={exportarDevolucionesCSV}
                >
                  Exportar CSV
                </button>
                <button
                  type="button"
                  className="bizly-rep-btn bizly-rep-btn-secondary"
                  onClick={() => window.print()}
                >
                  Imprimir informe
                </button>
              </div>
            </form>

            {errorInformeDev && (
              <div className="bizly-rep-error" role="alert">
                {errorInformeDev}
              </div>
            )}

            {/* Tarjetas Resumen con métricas del backend */}
            <div className="bizly-rep-summary-grid">
              <article className="bizly-rep-kpi">
                <span className="bizly-rep-kpi-label">Total Devoluciones</span>
                <p className="bizly-rep-kpi-value">
                  {cargandoInformeDev ? '...' : resumenDev.total_devoluciones}
                </p>
                <span className="bizly-rep-kpi-sub">Registros en el periodo</span>
              </article>

              <article className="bizly-rep-kpi">
                <span className="bizly-rep-kpi-label">Monto Total Devuelto</span>
                <p className="bizly-rep-kpi-value bizly-rep-kpi-value-danger">
                  $ {cargandoInformeDev ? '...' : Number(resumenDev.monto_total_devuelto || 0).toLocaleString()}
                </p>
                <span className="bizly-rep-kpi-sub">Total reembolsado a clientes</span>
              </article>

              <article className="bizly-rep-kpi">
                <span className="bizly-rep-kpi-label">Unidades Devueltas</span>
                <p className="bizly-rep-kpi-value">
                  {cargandoInformeDev ? '...' : resumenDev.unidades_devueltas}
                </p>
                <span className="bizly-rep-kpi-sub">Cantidad acumulada</span>
              </article>

              <article className="bizly-rep-kpi">
                <span className="bizly-rep-kpi-label">Ítem Más Devuelto</span>
                <p className="bizly-rep-kpi-value bizly-rep-kpi-value-top">
                  {cargandoInformeDev
                    ? '...'
                    : resumenDev.producto_mas_devuelto?.nombre || 'Sin registros'}
                </p>
                <span className="bizly-rep-kpi-sub">
                  {resumenDev.producto_mas_devuelto
                    ? `${resumenDev.producto_mas_devuelto.unidades} uds. · $ ${Number(resumenDev.producto_mas_devuelto.monto_total || 0).toLocaleString()}`
                    : 'No hay incidencias'}
                </span>
              </article>
            </div>

            {/* Tabla Detallada de Devoluciones */}
            <div className="bizly-rep-table-card">
              <div className="bizly-rep-table-head">
                <h3>Detalle de Devoluciones</h3>
                <span className="bizly-rep-table-count">
                  {detalleDev.length} {detalleDev.length === 1 ? 'registro' : 'registros'}
                </span>
              </div>

              <div className="bizly-rep-table-scroll">
                <table className="bizly-rep-table">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Factura / Cliente</th>
                      <th>Producto / Servicio</th>
                      <th className="bizly-rep-cell-right">Cant.</th>
                      <th>Motivo</th>
                      <th>Estado</th>
                      <th className="bizly-rep-cell-right">Valor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cargandoInformeDev ? (
                      <tr>
                        <td colSpan="7" className="bizly-rep-empty">
                          Cargando informe de devoluciones...
                        </td>
                      </tr>
                    ) : detalleDev.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="bizly-rep-empty">
                          No se encontraron devoluciones con los filtros seleccionados.
                        </td>
                      </tr>
                    ) : (
                      detalleDev.map((item) => (
                        <tr key={item.id}>
                          <td>
                            {item.fecha ? new Date(item.fecha).toLocaleString() : 'N/A'}
                          </td>
                          <td>
                            <span className="bizly-rep-cell-invoice">{item.numero_factura}</span>
                            <span className="bizly-rep-cell-sub">{item.cliente}</span>
                          </td>
                          <td>
                            <span className="bizly-rep-cell-strong">{item.producto}</span>
                            {item.tipo_item && (
                              <span className="bizly-rep-cell-sub" style={{ textTransform: 'capitalize' }}>
                                {item.tipo_item}
                              </span>
                            )}
                          </td>
                          <td className="bizly-rep-cell-right bizly-rep-cell-strong">
                            {item.cantidad}
                          </td>
                          <td>
                            <span className="bizly-rep-motivo-badge" title={item.motivo}>
                              {item.motivo}
                            </span>
                          </td>
                          <td>
                            <span className={obtenerClaseEstado(item.estado)}>
                              {item.estado}
                            </span>
                          </td>
                          <td className="bizly-rep-cell-right bizly-rep-cell-valor">
                            $ {Number(item.valor || 0).toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* ============================================================
            PESTAÑA 3: RENDIMIENTO DE CATÁLOGO E INSIGHTS
           ============================================================ */}
        {tabActiva === 'rendimiento' && (
          <section className="bizly-ins-stack" aria-label="Rendimiento de Catálogo e Insights">
            {errorInsights && (
              <div className="bizly-rep-error" role="alert">
                {errorInsights}
              </div>
            )}

            {/* 1. Recomendaciones Accionables (Motor de Reglas) */}
            <div className="bizly-ins-section-card">
              <div className="bizly-ins-head">
                <div>
                  <h2 className="bizly-ins-title">Recomendaciones accionables</h2>
                  <p className="bizly-ins-subtitle">
                    Reglas automáticas evaluadas sobre tus ventas reales, rotación de inventario y devoluciones.
                  </p>
                </div>
              </div>

              {cargandoInsights ? (
                <div className="bizly-rep-empty">Analizando catálogo y comportamiento de ventas...</div>
              ) : datosInsights.recomendaciones.length === 0 ? (
                <div className="bizly-ins-empty-box">
                  <strong>Aún no hay suficientes movimientos para generar insights</strong>
                  <p>
                    Registra tus primeras ventas en el Punto de Venta para que Bizly detecte productos estrella, ítems sin rotación y alertas de reposición.
                  </p>
                  <button
                    type="button"
                    className="btn-reporte btn-excel bizly-rep-no-print"
                    onClick={() => navigate('/ventas')}
                  >
                    Ir al Punto de Venta
                  </button>
                </div>
              ) : (
                <div className="bizly-ins-recs-grid">
                  {datosInsights.recomendaciones.map((rec) => (
                    <article
                      key={rec.id}
                      className={`bizly-ins-rec-card bizly-ins-rec-${rec.tipo || 'oportunidad'}`}
                    >
                      <div>
                        <span className="bizly-ins-rec-badge">{rec.etiqueta}</span>
                        <h3 className="bizly-ins-rec-title">{rec.titulo}</h3>
                        <p className="bizly-ins-rec-msg">{rec.mensaje}</p>
                      </div>
                      {rec.accionRuta && (
                        <button
                          type="button"
                          className="bizly-ins-rec-action bizly-rep-no-print"
                          onClick={() => navigate(rec.accionRuta)}
                        >
                          {rec.accionTexto || 'Ver módulo'} →
                        </button>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Comparativa Visual: Productos vs. Servicios vs. Personalizados */}
            <div className="bizly-ins-section-card">
              <div className="bizly-ins-head">
                <div>
                  <h2 className="bizly-ins-title">Comparativa Productos vs. Servicios</h2>
                  <p className="bizly-ins-subtitle">
                    Participación en ingresos y volumen de unidades vendidas por tipo de ítem.
                  </p>
                </div>
              </div>

              {cargandoInsights ? (
                <div className="bizly-rep-empty">Calculando comparativa...</div>
              ) : datosInsights.comparativa.length === 0 ? (
                <div className="bizly-rep-empty">No hay ítems activos registrados en el catálogo.</div>
              ) : (
                <div className="bizly-ins-compare-list">
                  {datosInsights.comparativa.map((cat) => (
                    <div key={cat.key} className="bizly-ins-compare-row">
                      <div className="bizly-ins-compare-meta">
                        <span className="bizly-ins-compare-label">
                          {cat.label}
                          <span>({cat.catalogo} en catálogo)</span>
                        </span>
                        <span className="bizly-ins-compare-vals">
                          <strong>$ {Number(cat.ingresos || 0).toLocaleString('es-CO')}</strong> ·{' '}
                          {cat.pct_ingresos}% ingresos · {cat.unidades} uds. ({cat.pct_unidades}% vol.)
                        </span>
                      </div>
                      <div className="bizly-ins-bar-track">
                        <div
                          className={`bizly-ins-bar-fill bizly-ins-bar-${cat.key}`}
                          style={{
                            width: `${cat.ingresos > 0 ? Math.max(cat.pct_ingresos, 4) : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 3. Clasificación Automática del Catálogo */}
            <div className="bizly-ins-section-card">
              <div className="bizly-ins-head">
                <div>
                  <h2 className="bizly-ins-title">Clasificación automática del catálogo</h2>
                  <p className="bizly-ins-subtitle">
                    Selecciona una categoría para inspeccionar el detalle de cada producto o servicio.
                  </p>
                </div>
              </div>

              <div className="bizly-ins-bucket-grid" role="tablist" aria-label="Clasificación de catálogo">
                {[
                  {
                    id: 'estrellas',
                    name: '⭐ Estrellas',
                    hint: 'Mayores ingresos y ventas',
                    count: datosInsights.resumen.conteo_estrellas,
                  },
                  {
                    id: 'estancados',
                    name: '🧊 Estancados',
                    hint: 'Stock > 0 sin rotación (30d)',
                    count: datosInsights.resumen.conteo_estancados,
                  },
                  {
                    id: 'alta_devolucion',
                    name: '⚠️ Alta devolución',
                    hint: 'Mayor tasa de devoluciones',
                    count: datosInsights.resumen.conteo_riesgo,
                  },
                  {
                    id: 'stock_critico',
                    name: '🔥 Stock crítico',
                    hint: 'Buena rotación y stock bajo',
                    count: datosInsights.resumen.conteo_critico,
                  },
                ].map((bucket) => {
                  const active = grupoInsightsActivo === bucket.id;
                  return (
                    <button
                      key={bucket.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={`bizly-ins-bucket-btn ${active ? 'bizly-ins-bucket-active' : ''}`}
                      onClick={() => setGrupoInsightsActivo(bucket.id)}
                    >
                      <span className="bizly-ins-bucket-count">
                        {cargandoInsights ? '...' : bucket.count}
                      </span>
                      <span className="bizly-ins-bucket-name">{bucket.name}</span>
                      <span className="bizly-ins-bucket-hint">{bucket.hint}</span>
                    </button>
                  );
                })}
              </div>

              <div className="bizly-rep-table-scroll">
                <table className="bizly-rep-table">
                  <thead>
                    <tr>
                      <th>Producto / Servicio</th>
                      <th>Tipo</th>
                      <th className="bizly-rep-cell-right">Unidades vendidas</th>
                      <th className="bizly-rep-cell-right">Ingresos</th>
                      <th className="bizly-rep-cell-right">Stock actual</th>
                      <th className="bizly-rep-cell-right">Devoluciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cargandoInsights ? (
                      <tr>
                        <td colSpan="6" className="bizly-rep-empty">
                          Cargando clasificación del catálogo...
                        </td>
                      </tr>
                    ) : itemsGrupoInsights.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="bizly-rep-empty">
                          No hay ítems clasificados en esta categoría todavía.
                        </td>
                      </tr>
                    ) : (
                      itemsGrupoInsights.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <span className="bizly-rep-cell-strong">{item.nombre}</span>
                            {item.codigo && (
                              <span className="bizly-rep-cell-sub">{item.codigo}</span>
                            )}
                          </td>
                          <td style={{ textTransform: 'capitalize' }}>{item.tipo_item}</td>
                          <td className="bizly-rep-cell-right bizly-rep-cell-strong">
                            {item.unidades_vendidas}
                          </td>
                          <td className="bizly-rep-cell-right bizly-rep-cell-strong">
                            $ {Number(item.ingresos_totales || 0).toLocaleString('es-CO')}
                          </td>
                          <td className="bizly-rep-cell-right">
                            {item.es_fisico ? `${item.stock_actual} ${item.unidad_medida}` : 'N/A'}
                          </td>
                          <td className="bizly-rep-cell-right">
                            {item.unidades_devueltas > 0
                              ? `${item.unidades_devueltas} uds. (${item.tasa_devolucion}%)`
                              : '0'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* ============================================================
            PESTAÑA 4: CIERRE / ARQUEO DE CAJA (TURNO DE HOY)
           ============================================================ */}
        {tabActiva === 'cierre' && (
          <section aria-label="Cierre y Arqueo de Caja">
            <div className="bizly-caja-grid">
              {/* Columna Izquierda: Resumen automático del sistema hoy */}
              <div className="bizly-caja-card">
                <div>
                  <h2 className="bizly-ins-title">Resumen del sistema — Hoy</h2>
                  <p className="bizly-ins-subtitle">
                    {new Date().toLocaleDateString('es-CO', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}{' '}
                    · {cierreHoy.cantidadVentas}{' '}
                    {cierreHoy.cantidadVentas === 1 ? 'venta' : 'ventas'} registradas
                  </p>
                </div>

                <div className="bizly-caja-methods">
                  <div className="bizly-caja-stat">
                    <span className="bizly-caja-stat-label">💵 Efectivo hoy</span>
                    <span className="bizly-caja-stat-val">
                      $ {cargando ? '...' : cierreHoy.efectivo.toLocaleString('es-CO')}
                    </span>
                  </div>

                  <div className="bizly-caja-stat">
                    <span className="bizly-caja-stat-label">💳 Tarjeta hoy</span>
                    <span className="bizly-caja-stat-val">
                      $ {cargando ? '...' : cierreHoy.tarjeta.toLocaleString('es-CO')}
                    </span>
                  </div>

                  <div className="bizly-caja-stat">
                    <span className="bizly-caja-stat-label">📱 Transferencia / Nequi</span>
                    <span className="bizly-caja-stat-val">
                      $ {cargando ? '...' : cierreHoy.transferencia.toLocaleString('es-CO')}
                    </span>
                  </div>

                  <div className="bizly-caja-stat bizly-caja-stat-danger">
                    <span className="bizly-caja-stat-label">
                      ↩️ Devoluciones hoy ({cierreHoy.cantidadDevoluciones})
                    </span>
                    <span className="bizly-caja-stat-val">
                      - $ {cargando ? '...' : cierreHoy.reembolsos.toLocaleString('es-CO')}
                    </span>
                  </div>
                </div>

                <div className="bizly-caja-expected-box">
                  <span>
                    Efectivo esperado en caja (Base + Efectivo − Devoluciones)
                  </span>
                  <strong>$ {cierreHoy.efectivoEsperado.toLocaleString('es-CO')}</strong>
                </div>

                <div className="bizly-ins-subtitle">
                  Total ventas brutas del día (todos los medios):{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>
                    $ {cierreHoy.totalBruto.toLocaleString('es-CO')}
                  </strong>
                </div>
              </div>

              {/* Columna Derecha: Conteo físico y cuadre */}
              <div className="bizly-caja-card">
                <div>
                  <h2 className="bizly-ins-title">Conteo físico y cuadre</h2>
                  <p className="bizly-ins-subtitle">
                    Ingresa el dinero real contado en caja para calcular automáticamente el cuadre del turno.
                  </p>
                </div>

                <div className="bizly-caja-form">
                  <div className="bizly-caja-field">
                    <label htmlFor="cierre-base-inicial">Base / Fondo inicial de caja ($)</label>
                    <input
                      id="cierre-base-inicial"
                      type="number"
                      min="0"
                      step="1000"
                      value={baseInicialCaja}
                      onChange={(e) => setBaseInicialCaja(e.target.value)}
                      placeholder="0"
                    />
                  </div>

                  <div className="bizly-caja-field">
                    <label htmlFor="cierre-conteo-fisico">Efectivo contado físicamente ($)</label>
                    <input
                      id="cierre-conteo-fisico"
                      type="number"
                      min="0"
                      step="100"
                      value={conteoFisicoCaja}
                      onChange={(e) => setConteoFisicoCaja(e.target.value)}
                      placeholder="Ej. 250000"
                    />
                  </div>

                  <div className="bizly-caja-field">
                    <label htmlFor="cierre-observaciones">Observaciones del turno (opcional)</label>
                    <textarea
                      id="cierre-observaciones"
                      rows="2"
                      value={observacionesCierre}
                      onChange={(e) => setObservacionesCierre(e.target.value)}
                      placeholder="Novedades de caja, retiros parciales o notas de entrega..."
                    />
                  </div>
                </div>

                {/* Resultado automático de diferencia */}
                {!cierreHoy.tieneConteo ? (
                  <div className="bizly-caja-diff">
                    <div className="bizly-caja-diff-label">
                      <strong>Pendiente de conteo físico</strong>
                      <span>Escribe el efectivo contado para ver el cuadre del turno.</span>
                    </div>
                    <span className="bizly-caja-diff-amount">—</span>
                  </div>
                ) : cierreHoy.diferencia === 0 ? (
                  <div className="bizly-caja-diff bizly-caja-diff-ok">
                    <div className="bizly-caja-diff-label">
                      <strong>✓ Cuadre exacto</strong>
                      <span>El efectivo físico coincide exactamente con el sistema.</span>
                    </div>
                    <span className="bizly-caja-diff-amount">$ 0</span>
                  </div>
                ) : cierreHoy.diferencia > 0 ? (
                  <div className="bizly-caja-diff bizly-caja-diff-surplus">
                    <div className="bizly-caja-diff-label">
                      <strong>+ Sobrante en caja</strong>
                      <span>Hay dinero adicional respecto al efectivo esperado.</span>
                    </div>
                    <span className="bizly-caja-diff-amount">
                      + $ {cierreHoy.diferencia.toLocaleString('es-CO')}
                    </span>
                  </div>
                ) : (
                  <div className="bizly-caja-diff bizly-caja-diff-shortage">
                    <div className="bizly-caja-diff-label">
                      <strong>! Faltante en caja</strong>
                      <span>Revisa billetes, vueltos o egresos no registrados.</span>
                    </div>
                    <span className="bizly-caja-diff-amount">
                      - $ {Math.abs(cierreHoy.diferencia).toLocaleString('es-CO')}
                    </span>
                  </div>
                )}

                <div className="bizly-caja-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setBaseInicialCaja('0');
                      setConteoFisicoCaja('');
                      setObservacionesCierre('');
                    }}
                  >
                    Limpiar conteo
                  </button>
                  <button
                    type="button"
                    className="btn-reporte btn-excel"
                    onClick={() => window.print()}
                  >
                    🖨️ Imprimir Cierre
                  </button>
                </div>

                {/* Firmas visibles únicamente en impresión */}
                <div className="bizly-caja-print-signatures">
                  <div className="bizly-caja-print-sig">
                    Responsable / Cajero: {usuario?.nombre || 'Admin'} {usuario?.apellido || ''}
                  </div>
                  <div className="bizly-caja-print-sig">
                    Verificado por / Administración
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
        </div>
      </main>
    </div>
  );
}

export default Reportes;