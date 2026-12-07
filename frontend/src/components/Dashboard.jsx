// src/components/Dashboard.jsx
import { useState, useEffect, useContext, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { EmpresaContext } from '../context/EmpresaContext';
import { ThemeContext, DEFAULT_DASHBOARD_WIDGETS, DEFAULT_SALES_GOAL } from '../context/ThemeContext';
import { abrirPaletaComandos } from './CommandPalette';
import { API_URL } from '../config/api';
import '../styles_components/Dashboard.css';

// Hook ligero de conteo animado (count-up) con requestAnimationFrame
function useCountUp(targetValue, duration = 800, enabled = true) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (!enabled) return undefined;

    const finalValue = Number(targetValue) || 0;
    let frameId = null;
    let startTime = null;

    const step = (timestamp) => {
      if (startTime === null) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(finalValue * eased));

      if (progress < 1) {
        frameId = window.requestAnimationFrame(step);
      }
    };

    frameId = window.requestAnimationFrame(step);

    return () => {
      if (frameId !== null) window.cancelAnimationFrame(frameId);
    };
  }, [targetValue, duration, enabled]);

  return enabled ? displayValue : 0;
}

function obtenerSaludoDinamico() {
  const hora = new Date().getHours();
  if (hora < 12) return 'Buenos días';
  if (hora < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

function obtenerFechaLocalYYYYMMDD(fecha = new Date()) {
  const year = fecha.getFullYear();
  const month = String(fecha.getMonth() + 1).padStart(2, '0');
  const day = String(fecha.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatearTiempoRelativo(fechaRaw) {
  if (!fechaRaw) return 'Reciente';
  const fecha = new Date(fechaRaw);
  if (Number.isNaN(fecha.getTime())) return 'Reciente';

  const diffSeg = Math.floor((Date.now() - fecha.getTime()) / 1000);
  if (diffSeg < 0) return 'Ahora';
  if (diffSeg < 60) return 'Hace un momento';

  const diffMin = Math.floor(diffSeg / 60);
  if (diffMin < 60) return `Hace ${diffMin} min`;

  const diffHoras = Math.floor(diffMin / 60);
  if (diffHoras < 24) return `Hace ${diffHoras} h`;

  const diffDias = Math.floor(diffHoras / 24);
  if (diffDias === 1) return 'Ayer';
  if (diffDias < 30) return `Hace ${diffDias} d`;

  return fecha.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' });
}

function requiereControlStock(producto) {
  const esServicio = String(producto?.tipo_item || 'producto').toLowerCase() === 'servicio';
  const manejaStock =
    producto?.maneja_stock === undefined || producto?.maneja_stock === null
      ? !esServicio
      : Number(producto.maneja_stock) === 1;
  return !esServicio && manejaStock;
}

function Dashboard() {
  const navigate = useNavigate();
  const { usuario } = useContext(AuthContext) || {};
  const { nombreEmpresa } = useContext(EmpresaContext) || {};
  const { dashboardWidgets, salesGoal, updateSalesGoal } = useContext(ThemeContext) || {};
  const widgets = dashboardWidgets || DEFAULT_DASHBOARD_WIDGETS;
  const metaActual = salesGoal || DEFAULT_SALES_GOAL;

  const [ventas, setVentas] = useState([]);
  const [productos, setProductos] = useState([]);
  const [devoluciones, setDevoluciones] = useState([]);
  const [auditorias, setAuditorias] = useState([]);
  const [cargando, setCargando] = useState(true);

  const [alcanceResumen, setAlcanceResumen] = useState('historico'); // 'hoy' | 'historico'
  const [tabOperativa, setTabOperativa] = useState('top'); // 'top' | 'alertas'

  // Edición inline de Meta de Ventas
  const [editandoMeta, setEditandoMeta] = useState(false);
  const [metaPeriodoInput, setMetaPeriodoInput] = useState(metaActual.periodo);
  const [metaMontoInput, setMetaMontoInput] = useState(String(metaActual.monto));
  const [metaError, setMetaError] = useState('');

  useEffect(() => {
    const cargarDatosDashboard = async () => {
      try {
        const token = localStorage.getItem('token');
        const headers = { 'Authorization': token ? `Bearer ${token}` : '' };

        const [resVentas, resProductos, resDevoluciones, resAuditoria] = await Promise.all([
          fetch(`${API_URL}/api/ventas`, { headers }),
          fetch(`${API_URL}/api/productos`, { headers }),
          fetch(`${API_URL}/api/devoluciones`, { headers }).catch(() => null),
          fetch(`${API_URL}/api/auditoria`, { headers }).catch(() => null),
        ]);

        if (resVentas && resVentas.ok) {
          const dataVentas = await resVentas.json();
          const listaVentas = Array.isArray(dataVentas) ? dataVentas : [];
          setVentas(listaVentas);

          // Si hay actividad hoy, prioriza la vista del día automáticamente
          const hoy = obtenerFechaLocalYYYYMMDD();
          const hayHoy = listaVentas.some(
            (v) => v.created_at && String(v.created_at).slice(0, 10) === hoy
          );
          if (hayHoy) setAlcanceResumen('hoy');
        }

        if (resProductos && resProductos.ok) {
          const dataProductos = await resProductos.json();
          setProductos(Array.isArray(dataProductos) ? dataProductos : []);
        }

        if (resDevoluciones && resDevoluciones.ok) {
          const dataDev = await resDevoluciones.json();
          setDevoluciones(Array.isArray(dataDev) ? dataDev : []);
        }

        if (resAuditoria && resAuditoria.ok) {
          const dataAud = await resAuditoria.json();
          setAuditorias(Array.isArray(dataAud) ? dataAud : []);
        }
      } catch (error) {
        console.error('Error al cargar datos del dashboard:', error);
      } finally {
        setCargando(false);
      }
    };
    cargarDatosDashboard();
  }, []);

  const hoyKey = obtenerFechaLocalYYYYMMDD();

  // Filtrado según el alcance del bloque protagonista (Hoy vs Histórico)
  const ventasAlcance = useMemo(() => {
    if (alcanceResumen === 'hoy') {
      return ventas.filter((v) => v.created_at && String(v.created_at).slice(0, 10) === hoyKey);
    }
    return ventas;
  }, [ventas, alcanceResumen, hoyKey]);

  const devolucionesAlcance = useMemo(() => {
    if (alcanceResumen === 'hoy') {
      return devoluciones.filter(
        (d) => d.created_at && String(d.created_at).slice(0, 10) === hoyKey
      );
    }
    return devoluciones;
  }, [devoluciones, alcanceResumen, hoyKey]);

  const totalIngresos = useMemo(
    () => ventasAlcance.reduce((acc, v) => acc + Number(v.total || 0), 0),
    [ventasAlcance]
  );

  const totalDevolucionesMonto = useMemo(() => {
    const desdeTablaDev = devolucionesAlcance.reduce(
      (acc, d) => acc + Number(d.monto_reembolsado ?? d.monto_reembolso ?? 0),
      0
    );
    if (desdeTablaDev > 0) return desdeTablaDev;
    return ventasAlcance.reduce((acc, v) => acc + Number(v.total_reembolsado || 0), 0);
  }, [devolucionesAlcance, ventasAlcance]);

  const totalFacturas = ventasAlcance.length;
  const ticketPromedio = totalFacturas > 0 ? Math.round(totalIngresos / totalFacturas) : 0;

  // Proporciones para la barra segmentada (Ventas Netas vs. Devoluciones)
  const volumenBruto = totalIngresos + totalDevolucionesMonto;
  const pctVentas = volumenBruto > 0 ? Math.round((totalIngresos / volumenBruto) * 100) : 100;
  const pctDevoluciones = volumenBruto > 0 ? 100 - pctVentas : 0;

  // Inventario: productos con control físico vs servicios/N/A
  const productosConStock = useMemo(
    () => productos.filter((p) => requiereControlStock(p)),
    [productos]
  );

  const serviciosCount = productos.length - productosConStock.length;

  const stockBajoProductos = useMemo(
    () =>
      productosConStock
        .filter((p) => Number(p.stock_actual) <= Number(p.stock_minimo || 5))
        .sort((a, b) => Number(a.stock_actual) - Number(b.stock_actual)),
    [productosConStock]
  );

  const stockBajoCount = stockBajoProductos.length;
  const productosSaludables = Math.max(productosConStock.length - stockBajoCount, 0);
  const saludInventarioPct =
    productosConStock.length > 0
      ? Math.round((productosSaludables / productosConStock.length) * 100)
      : 100;

  // Top Productos / Servicios ordenados por valor comercial en catálogo
  const topProductosServicios = useMemo(() => {
    const ordenados = [...productos]
      .map((p) => {
        const esServicio = !requiereControlStock(p);
        const precio = Number(p.precio_venta || 0);
        const stock = Number(p.stock_actual || 0);
        const pesoVisual = esServicio ? precio : precio * Math.max(stock, 1);
        return { ...p, esServicio, precio, stock, pesoVisual };
      })
      .sort((a, b) => b.pesoVisual - a.pesoVisual)
      .slice(0, 5);

    const maxPeso = ordenados.length > 0 ? Math.max(ordenados[0].pesoVisual, 1) : 1;
    return ordenados.map((item) => ({
      ...item,
      porcentaje: Math.max(Math.round((item.pesoVisual / maxPeso) * 100), 8),
    }));
  }, [productos]);

  // Feed vertical unificado estilo Timeline (Ventas + Devoluciones + Auditoría)
  const timelineEventos = useMemo(() => {
    const eventosVentas = ventas.slice(0, 5).map((v) => ({
      id: `venta-${v.id}`,
      tipo: 'venta',
      fecha: v.created_at,
      titulo: `Venta FAC-${String(v.id).padStart(5, '0')}`,
      detalle: `$ ${Number(v.total || 0).toLocaleString()} · ${v.metodo_pago || 'efectivo'}`,
      ruta: '/reportes',
    }));

    const eventosDevoluciones = devoluciones.slice(0, 4).map((d) => ({
      id: `dev-${d.id}`,
      tipo: 'devolucion',
      fecha: d.created_at,
      titulo: `Devolución #${String(d.id).padStart(4, '0')}`,
      detalle: `${d.cantidad || 1} uds. · $ ${Number(d.monto_reembolsado ?? d.monto_reembolso ?? 0).toLocaleString()} (${d.motivo || 'Sin motivo'})`,
      ruta: '/reportes',
    }));

    const eventosAuditoria = auditorias.slice(0, 4).map((a) => ({
      id: `aud-${a.id}`,
      tipo: 'auditoria',
      fecha: a.created_at,
      titulo: `${a.accion || 'Movimiento'} en ${a.tabla || 'sistema'}`,
      detalle: a.id_registro ? `Registro #${a.id_registro}` : 'Actividad registrada',
      ruta: '/auditoria',
    }));

    return [...eventosVentas, ...eventosDevoluciones, ...eventosAuditoria]
      .sort((a, b) => new Date(b.fecha || 0).getTime() - new Date(a.fecha || 0).getTime())
      .slice(0, 7);
  }, [ventas, devoluciones, auditorias]);

  // Contadores animados
  const animadoIngresos = useCountUp(totalIngresos, 820, !cargando);
  const animadoFacturas = useCountUp(totalFacturas, 680, !cargando);
  const animadoTicket = useCountUp(ticketPromedio, 750, !cargando);
  const animadoDevoluciones = useCountUp(totalDevolucionesMonto, 750, !cargando);

  const obtenerNombreRol = (rol) => {
    if (String(rol) === '1') return 'Administrador';
    if (String(rol) === '2' || String(rol) === '3') return 'Vendedor';
    return rol || 'Administrador';
  };

  const fechaEditorial = new Date().toLocaleDateString('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  // Geometría del anillo SVG de Salud del Inventario
  const radioAnillo = 39;
  const circunferencia = 2 * Math.PI * radioAnillo;
  const offsetAnillo = cargando
    ? circunferencia
    : circunferencia - (saludInventarioPct / 100) * circunferencia;

  // Cálculo real de Meta de Ventas (Diaria o Mensual) usando las ventas cargadas
  const hoyClave = obtenerFechaLocalYYYYMMDD(new Date());
  const hoyDate = new Date();
  const ventasMetaPeriodo = useMemo(() => {
    return ventas.reduce((acc, v) => {
      if (!v?.created_at || String(v.estado || '').toLowerCase() === 'anulada') return acc;
      const f = new Date(v.created_at);
      if (Number.isNaN(f.getTime())) return acc;
      if (metaActual.periodo === 'diaria') {
        return obtenerFechaLocalYYYYMMDD(f) === hoyClave ? acc + Number(v.total || 0) : acc;
      }
      const mismoMes =
        f.getMonth() === hoyDate.getMonth() && f.getFullYear() === hoyDate.getFullYear();
      return mismoMes ? acc + Number(v.total || 0) : acc;
    }, 0);
  }, [ventas, metaActual.periodo, hoyClave]);

  const metaObjetivo = Math.max(Number(metaActual.monto) || 1, 1);
  const metaPctReal = Math.round((ventasMetaPeriodo / metaObjetivo) * 100);
  const metaPctBarra = Math.min(metaPctReal, 100);
  const metaRestante = Math.max(metaObjetivo - ventasMetaPeriodo, 0);
  const metaAlcanzada = ventasMetaPeriodo >= metaObjetivo;

  const abrirEditorMeta = () => {
    setMetaPeriodoInput(metaActual.periodo);
    setMetaMontoInput(String(metaActual.monto));
    setMetaError('');
    setEditandoMeta(true);
  };

  const guardarMetaVentas = (e) => {
    e.preventDefault();
    const montoNum = Number(metaMontoInput);
    if (!Number.isFinite(montoNum) || montoNum <= 0) {
      setMetaError('Ingresa un valor numérico mayor a 0.');
      return;
    }
    if (updateSalesGoal) {
      updateSalesGoal({ periodo: metaPeriodoInput, monto: Math.round(montoNum) });
    }
    setMetaError('');
    setEditandoMeta(false);
  };

  return (
    <div className="admin-container">
      <main className="main-content">
        <div className="bizly-cmd-root">
          {/* 1. CABECERA EDITORIAL + PULSO EN VIVO + ACCIONES RÁPIDAS */}
          <header className="bizly-cmd-header bizly-cmd-reveal bizly-cmd-delay-1">
            <div className="bizly-cmd-editorial">
              <div className="bizly-cmd-status-row">
                <span className="bizly-cmd-pulse-pill">
                  <span className="bizly-cmd-pulse-dot" aria-hidden="true" />
                  Operación activa
                </span>
                <span className="bizly-cmd-date">{fechaEditorial}</span>
                <button
                  type="button"
                  className="bizly-cmdk-trigger-badge"
                  onClick={abrirPaletaComandos}
                  title="Abrir paleta de comandos rápida (Ctrl + K)"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  <span>Buscar</span>
                  <span className="bizly-cmdk-trigger-key">Ctrl K</span>
                </button>
              </div>

              <h1 className="bizly-cmd-title">
                {obtenerSaludoDinamico()}, {usuario?.nombre || 'Usuario'} ·{' '}
                <span className="bizly-cmd-company-tag">{nombreEmpresa || 'Bizly'}</span>
              </h1>

              <p className="bizly-cmd-subline">
                Centro de Comando · {obtenerNombreRol(usuario?.rol || usuario?.id_rol)}
              </p>
            </div>

            <div className="bizly-cmd-actions" aria-label="Acciones rápidas">
              <button
                type="button"
                className="bizly-cmd-action-btn bizly-cmd-action-primary"
                onClick={() => navigate('/ventas')}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Nueva Venta
              </button>

              <button
                type="button"
                className="bizly-cmd-action-btn"
                onClick={() => navigate('/inventario')}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 2.8 3.5 7.4v9.2L12 21.2l8.5-4.6V7.4L12 2.8Z" />
                  <path d="M3.5 7.4 12 12l8.5-4.6M12 12v9.2" />
                </svg>
                + Producto / Servicio
              </button>

              <button
                type="button"
                className="bizly-cmd-action-btn bizly-cmd-action-danger"
                onClick={() => navigate('/devoluciones')}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 14 4 9l5-5" />
                  <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
                </svg>
                Registrar Devolución
              </button>
            </div>
          </header>

          {/* 2. SPLIT WORKSPACE ASIMÉTRICO (65% IZQUIERDA / 35% DERECHA) */}
          {(() => {
            const mostrarMeta = widgets.metaVentas !== false;
            const mostrarIzquierda = widgets.resumenDia || mostrarMeta || widgets.analisisOperativo;
            const mostrarDerecha = widgets.actividadReciente || widgets.saludInventario;

            if (!mostrarIzquierda && !mostrarDerecha) {
              return (
                <section className="bizly-cmd-panel" style={{ textAlign: 'center', padding: '42px 24px' }}>
                  <p className="bizly-cmd-subline" style={{ marginBottom: '14px', fontSize: '14px' }}>
                    Has ocultado todos los módulos del Dashboard desde Personalización de Interfaz.
                  </p>
                  <button
                    type="button"
                    className="bizly-cmd-action-btn bizly-cmd-action-primary"
                    onClick={() => navigate('/configuracion')}
                  >
                    Configurar módulos visibles
                  </button>
                </section>
              );
            }

            return (
              <div
                className={`bizly-cmd-workspace ${!mostrarIzquierda || !mostrarDerecha ? 'bizly-cmd-workspace-single' : ''}`}
              >
                {/* ZONA IZQUIERDA (65% — ENFOQUE OPERATIVO) */}
                {mostrarIzquierda && (
                  <div className="bizly-cmd-zone-left">
                    {/* WIDGET CONFIGURABLE: META DE VENTAS DIARIA / MENSUAL */}
                    {mostrarMeta && (
                      <section
                        className="bizly-cmd-goal-card bizly-cmd-reveal bizly-cmd-delay-2"
                        aria-label="Meta de ventas"
                      >
                        <div className="bizly-cmd-goal-head">
                          <div className="bizly-cmd-goal-title-wrap">
                            <div className="bizly-cmd-goal-title-row">
                              <h2 className="bizly-cmd-goal-title">Meta de Ventas</h2>
                              <span className="bizly-cmd-goal-period">
                                {metaActual.periodo === 'mensual' ? 'Mensual' : 'Diaria'}
                              </span>
                              {!cargando && metaAlcanzada && (
                                <span className="bizly-cmd-goal-badge-done">
                                  ✓ ¡Meta alcanzada!
                                </span>
                              )}
                            </div>
                            <p className="bizly-cmd-goal-sub">
                              Avance automático frente a las ventas registradas{' '}
                              {metaActual.periodo === 'mensual' ? 'este mes' : 'hoy'}.
                            </p>
                          </div>

                          <button
                            type="button"
                            className="bizly-cmd-goal-edit-btn"
                            onClick={() => (editandoMeta ? setEditandoMeta(false) : abrirEditorMeta())}
                          >
                            {editandoMeta ? 'Cerrar' : '✎ Editar meta'}
                          </button>
                        </div>

                        {editandoMeta && (
                          <form className="bizly-cmd-goal-editor" onSubmit={guardarMetaVentas}>
                            <div className="bizly-cmd-goal-field">
                              <label htmlFor="dash-meta-periodo">Periodo</label>
                              <select
                                id="dash-meta-periodo"
                                value={metaPeriodoInput}
                                onChange={(e) => setMetaPeriodoInput(e.target.value)}
                              >
                                <option value="diaria">Meta Diaria (Hoy)</option>
                                <option value="mensual">Meta Mensual (Este mes)</option>
                              </select>
                            </div>

                            <div className="bizly-cmd-goal-field">
                              <label htmlFor="dash-meta-monto">Monto objetivo ($)</label>
                              <input
                                id="dash-meta-monto"
                                type="number"
                                min="1"
                                step="1000"
                                value={metaMontoInput}
                                onChange={(e) => {
                                  setMetaMontoInput(e.target.value);
                                  if (metaError) setMetaError('');
                                }}
                                placeholder="Ej. 500000"
                                required
                              />
                            </div>

                            <div className="bizly-cmd-goal-editor-actions">
                              <button type="submit" className="bizly-cmd-goal-save">
                                Guardar
                              </button>
                              <button
                                type="button"
                                className="btn-secondary"
                                style={{ padding: '8px 12px', fontSize: '12.5px' }}
                                onClick={() => setEditandoMeta(false)}
                              >
                                Cancelar
                              </button>
                            </div>

                            {metaError && <div className="bizly-cmd-goal-error">{metaError}</div>}
                          </form>
                        )}

                        <div className="bizly-cmd-goal-metrics">
                          <div className="bizly-cmd-goal-amount">
                            $ {cargando ? '...' : ventasMetaPeriodo.toLocaleString('es-CO')}
                            <span>/ $ {metaObjetivo.toLocaleString('es-CO')}</span>
                          </div>
                          <span className="bizly-cmd-goal-pct">
                            {cargando ? '...' : `${metaPctReal}%`}
                          </span>
                        </div>

                        <div
                          className="bizly-cmd-goal-track"
                          role="progressbar"
                          aria-valuenow={metaPctBarra}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label="Progreso de meta de ventas"
                        >
                          <div
                            className={`bizly-cmd-goal-fill ${metaAlcanzada ? 'bizly-cmd-goal-fill-done' : ''}`}
                            style={{ width: `${cargando ? 0 : metaPctBarra}%` }}
                          />
                        </div>

                        <div className="bizly-cmd-goal-footer">
                          {cargando ? (
                            <span>Calculando avance del periodo...</span>
                          ) : metaAlcanzada ? (
                            <span>
                              Superaste tu objetivo por{' '}
                              <strong>
                                $ {(ventasMetaPeriodo - metaObjetivo).toLocaleString('es-CO')}
                              </strong>
                            </span>
                          ) : (
                            <span>
                              Restan <strong>$ {metaRestante.toLocaleString('es-CO')}</strong> para
                              alcanzar el 100%
                            </span>
                          )}
                          <span>
                            {metaActual.periodo === 'mensual' ? 'Corte mensual' : 'Corte del día'}
                          </span>
                        </div>
                      </section>
                    )}
                    {/* BLOQUE PROTAGONISTA: RESUMEN DEL DÍA */}
                    {widgets.resumenDia && (
                      <section
                        className="bizly-cmd-spotlight bizly-cmd-reveal bizly-cmd-delay-2"
                        aria-label="Resumen operativo"
                      >
                        <div className="bizly-cmd-spotlight-top">
                          <span className="bizly-cmd-kicker">
                            {alcanceResumen === 'hoy' ? 'Resumen del Día' : 'Resumen Operativo Acumulado'}
                          </span>

                          <div className="bizly-cmd-scope-switch" role="group" aria-label="Periodo de métricas">
                            <button
                              type="button"
                              className={`bizly-cmd-scope-btn ${alcanceResumen === 'hoy' ? 'bizly-cmd-scope-btn-active' : ''}`}
                              onClick={() => setAlcanceResumen('hoy')}
                            >
                              Hoy
                            </button>
                            <button
                              type="button"
                              className={`bizly-cmd-scope-btn ${alcanceResumen === 'historico' ? 'bizly-cmd-scope-btn-active' : ''}`}
                              onClick={() => setAlcanceResumen('historico')}
                            >
                              Histórico
                            </button>
                          </div>
                        </div>

                        <div className="bizly-cmd-hero-figure-row">
                          <div>
                            <p className="bizly-cmd-big-amount">
                              $ {cargando ? '...' : animadoIngresos.toLocaleString()}
                            </p>
                            <span className="bizly-cmd-big-caption">
                              Ingresos netos {alcanceResumen === 'hoy' ? 'registrados hoy' : 'totales en Bizly'}
                            </span>
                          </div>

                          <div className="bizly-cmd-inline-stats">
                            <div className="bizly-cmd-inline-stat">
                              <span className="bizly-cmd-inline-label">Facturas</span>
                              <span className="bizly-cmd-inline-val">
                                {cargando ? '...' : animadoFacturas}
                              </span>
                            </div>
                            <div className="bizly-cmd-inline-stat">
                              <span className="bizly-cmd-inline-label">Ticket Prom.</span>
                              <span className="bizly-cmd-inline-val">
                                $ {cargando ? '...' : animadoTicket.toLocaleString()}
                              </span>
                            </div>
                            <div className="bizly-cmd-inline-stat">
                              <span className="bizly-cmd-inline-label">Devoluciones</span>
                              <span className="bizly-cmd-inline-val bizly-cmd-inline-val-danger">
                                $ {cargando ? '...' : animadoDevoluciones.toLocaleString()}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Barra segmentada horizontal: Ventas vs. Devoluciones */}
                        <div className="bizly-cmd-ratio-box">
                          <div className="bizly-cmd-ratio-head">
                            <span className="bizly-cmd-ratio-title">Balance Ventas vs. Devoluciones</span>
                            <div className="bizly-cmd-ratio-legend">
                              <span className="bizly-cmd-legend-item">
                                <span className="bizly-cmd-legend-dot bizly-cmd-legend-sales" aria-hidden="true" />
                                Ventas netas ({pctVentas}%)
                              </span>
                              <span className="bizly-cmd-legend-item">
                                <span className="bizly-cmd-legend-dot bizly-cmd-legend-returns" aria-hidden="true" />
                                Devoluciones ({pctDevoluciones}%)
                              </span>
                            </div>
                          </div>

                          <div className="bizly-cmd-segmented-bar" role="img" aria-label={`Ventas netas ${pctVentas}%, Devoluciones ${pctDevoluciones}%`}>
                            {pctVentas > 0 && (
                              <div
                                className="bizly-cmd-seg-sales"
                                style={{ width: `${pctVentas}%` }}
                              />
                            )}
                            {pctDevoluciones > 0 && (
                              <div
                                className="bizly-cmd-seg-returns"
                                style={{ width: `${Math.max(pctDevoluciones, 3)}%` }}
                              />
                            )}
                          </div>
                        </div>
                      </section>
                    )}

                    {/* MÓDULO INTERACTIVO CON PESTAÑAS RÁPIDAS */}
                    {widgets.analisisOperativo && (
                      <section
                        className="bizly-cmd-panel bizly-cmd-reveal bizly-cmd-delay-3"
                        aria-label="Análisis operativo rápido"
                      >
                        <div className="bizly-cmd-panel-head">
                          <div className="bizly-cmd-tabs" role="tablist">
                            <button
                              type="button"
                              role="tab"
                              aria-selected={tabOperativa === 'top'}
                              className={`bizly-cmd-tab ${tabOperativa === 'top' ? 'bizly-cmd-tab-active' : ''}`}
                              onClick={() => setTabOperativa('top')}
                            >
                              Top Productos / Servicios
                            </button>
                            <button
                              type="button"
                              role="tab"
                              aria-selected={tabOperativa === 'alertas'}
                              className={`bizly-cmd-tab ${tabOperativa === 'alertas' ? 'bizly-cmd-tab-active' : ''}`}
                              onClick={() => setTabOperativa('alertas')}
                            >
                              Alertas de Stock
                              {stockBajoCount > 0 && (
                                <span className="bizly-cmd-tab-badge">{stockBajoCount}</span>
                              )}
                            </button>
                          </div>

                          <button
                            type="button"
                            className="bizly-cmd-ghost-link"
                            onClick={() => navigate('/inventario')}
                          >
                            Abrir inventario →
                          </button>
                        </div>

                        {tabOperativa === 'top' && (
                          <div key="tab-top" className="bizly-cmd-tab-body">
                            {cargando ? (
                              <div className="bizly-cmd-empty">Cargando catálogo...</div>
                            ) : topProductosServicios.length === 0 ? (
                              <div className="bizly-cmd-empty">
                                Aún no hay productos ni servicios registrados en el catálogo.
                              </div>
                            ) : (
                              topProductosServicios.map((item, idx) => (
                                <div className="bizly-cmd-prop-row" key={item.id}>
                                  <div className="bizly-cmd-prop-meta">
                                    <div className="bizly-cmd-prop-left">
                                      <span className="bizly-cmd-prop-name" title={item.nombre}>
                                        {item.nombre}
                                      </span>
                                      <span
                                        className={`bizly-cmd-prop-tag ${item.esServicio ? 'bizly-cmd-prop-tag-service' : ''}`}
                                      >
                                        {item.tipo_item || 'producto'}
                                      </span>
                                    </div>
                                    <span className="bizly-cmd-prop-right">
                                      $ {item.precio.toLocaleString()} ·{' '}
                                      {item.esServicio ? 'N/A' : `${item.stock} ${item.unidad_medida || 'uds.'}`}
                                    </span>
                                  </div>
                                  <div className="bizly-cmd-prop-track">
                                    <div
                                      className={`bizly-cmd-prop-fill ${idx % 2 === 0 ? 'bizly-cmd-fill-brand' : 'bizly-cmd-fill-green'}`}
                                      style={{ width: `${item.porcentaje}%` }}
                                    />
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        )}

                        {tabOperativa === 'alertas' && (
                          <div key="tab-alertas" className="bizly-cmd-tab-body">
                            {cargando ? (
                              <div className="bizly-cmd-empty">Revisando niveles de stock...</div>
                            ) : stockBajoProductos.length === 0 ? (
                              <div className="bizly-cmd-empty bizly-cmd-empty-ok">
                                ✓ Sin alertas críticas: todos los productos físicos están por encima de su mínimo.
                              </div>
                            ) : (
                              stockBajoProductos.slice(0, 6).map((prod) => {
                                const minimo = Number(prod.stock_minimo || 5);
                                const actual = Number(prod.stock_actual || 0);
                                const pct = minimo > 0 ? Math.min(Math.round((actual / minimo) * 100), 100) : 0;

                                return (
                                  <div className="bizly-cmd-prop-row" key={prod.id}>
                                    <div className="bizly-cmd-prop-meta">
                                      <div className="bizly-cmd-prop-left">
                                        <span className="bizly-cmd-prop-name" title={prod.nombre}>
                                          {prod.nombre}
                                        </span>
                                        <span className="bizly-cmd-prop-tag">{prod.codigo || 'SKU'}</span>
                                      </div>
                                      <span className="bizly-cmd-prop-right bizly-cmd-prop-right-danger">
                                        {actual} / {minimo} {prod.unidad_medida || 'uds.'}
                                      </span>
                                    </div>
                                    <div className="bizly-cmd-prop-track">
                                      <div
                                        className="bizly-cmd-prop-fill bizly-cmd-fill-danger"
                                        style={{ width: `${Math.max(pct, 6)}%` }}
                                      />
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        )}
                      </section>
                    )}
                  </div>
                )}

                {/* ZONA DERECHA (35% — PANEL LATERAL VIVO) */}
                {mostrarDerecha && (
                  <aside className="bizly-cmd-zone-right" aria-label="Pulso en vivo del negocio">
                    {/* FEED VERTICAL ESTILO TIMELINE */}
                    {widgets.actividadReciente && (
                      <section className="bizly-cmd-panel bizly-cmd-reveal bizly-cmd-delay-3">
                        <div className="bizly-cmd-panel-head">
                          <h2 className="bizly-cmd-panel-title">Actividad Reciente</h2>
                          <button
                            type="button"
                            className="bizly-cmd-ghost-link"
                            onClick={() => navigate('/auditoria')}
                          >
                            Ver todo →
                          </button>
                        </div>

                        {cargando ? (
                          <div className="bizly-cmd-empty">Cargando línea de tiempo...</div>
                        ) : timelineEventos.length === 0 ? (
                          <div className="bizly-cmd-empty">
                            Todavía no hay movimientos recientes registrados.
                          </div>
                        ) : (
                          <ul className="bizly-cmd-timeline">
                            {timelineEventos.map((ev) => (
                              <li
                                key={ev.id}
                                className="bizly-cmd-tl-item"
                                onClick={() => navigate(ev.ruta)}
                              >
                                <div className={`bizly-cmd-tl-dot bizly-cmd-tl-${ev.tipo}`} aria-hidden="true">
                                  {ev.tipo === 'venta' && (
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                      <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                  )}
                                  {ev.tipo === 'devolucion' && (
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                      <path d="M9 14 4 9l5-5" />
                                      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
                                    </svg>
                                  )}
                                  {ev.tipo === 'auditoria' && (
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                      <path d="M12 3 5 6v6c0 4.8 3 8.1 7 9.5 4-1.4 7-4.7 7-9.5V6l-7-3Z" />
                                    </svg>
                                  )}
                                </div>

                                <div className="bizly-cmd-tl-content">
                                  <div className="bizly-cmd-tl-top">
                                    <span className="bizly-cmd-tl-title">{ev.titulo}</span>
                                    <span className="bizly-cmd-tl-time">
                                      {formatearTiempoRelativo(ev.fecha)}
                                    </span>
                                  </div>
                                  <p className="bizly-cmd-tl-desc">{ev.detalle}</p>
                                </div>
                              </li>
                            ))}
                          </ul>
                        )}
                      </section>
                    )}

                    {/* MINI BLOQUE INFERIOR: SALUD DEL INVENTARIO CON ANILLO SVG PURO */}
                    {widgets.saludInventario && (
                      <section
                        className="bizly-cmd-health-card bizly-cmd-reveal bizly-cmd-delay-4"
                        onClick={() => navigate('/inventario')}
                        title="Gestionar salud del inventario"
                      >
                        <div className="bizly-cmd-ring-wrap">
                          <svg className="bizly-cmd-ring-svg" viewBox="0 0 92 92" aria-hidden="true">
                            <circle className="bizly-cmd-ring-bg" cx="46" cy="46" r={radioAnillo} />
                            <circle
                              className={`bizly-cmd-ring-progress ${saludInventarioPct < 70 ? 'bizly-cmd-ring-progress-warn' : ''}`}
                              cx="46"
                              cy="46"
                              r={radioAnillo}
                              strokeDasharray={circunferencia}
                              strokeDashoffset={offsetAnillo}
                            />
                          </svg>
                          <div className="bizly-cmd-ring-label">
                            <span className="bizly-cmd-ring-pct">
                              {cargando ? '...' : `${saludInventarioPct}%`}
                            </span>
                            <span className="bizly-cmd-ring-sub">Óptimo</span>
                          </div>
                        </div>

                        <div className="bizly-cmd-health-details">
                          <h3 className="bizly-cmd-health-title">Salud del Inventario</h3>
                          <div className="bizly-cmd-health-metrics">
                            <div className="bizly-cmd-health-line">
                              <span>Stock saludable</span>
                              <strong>{cargando ? '...' : productosSaludables}</strong>
                            </div>
                            <div className="bizly-cmd-health-line">
                              <span>Stock crítico</span>
                              <strong className={stockBajoCount > 0 ? 'bizly-cmd-text-danger' : ''}>
                                {cargando ? '...' : stockBajoCount}
                              </strong>
                            </div>
                            <div className="bizly-cmd-health-line">
                              <span>Servicios / N/A</span>
                              <strong>{cargando ? '...' : serviciosCount}</strong>
                            </div>
                          </div>
                        </div>
                      </section>
                    )}
                  </aside>
                )}
              </div>
            );
          })()}
        </div>
      </main>
    </div>
  );
}

export default Dashboard;