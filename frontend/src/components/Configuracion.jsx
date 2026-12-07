// src/components/Configuracion.jsx
import { useState, useEffect, useCallback, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { EmpresaContext } from '../context/EmpresaContext';
import { ThemeContext } from '../context/ThemeContext';
import UserHeaderChip from './UserHeaderChip';
import { filtrarNitInput, filtrarSoloDigitos, NIT_REGEX } from './PasswordStrengthMeter';
import { API_URL } from '../config/api';
import '../styles_components/Dashboard.css';
import '../styles_components/ventas.css';
import '../styles_components/Configuracion.css';

const TIPOS_NEGOCIO_ESTANDAR = [
  'general',
  'tecnologia',
  'supermercado',
  'farmacia',
  'ropa',
  'ferreteria',
];

const ACCENT_PRESETS = [
  { id: 'esmeralda', label: 'Esmeralda Bizly', hex: '#4bd152' },
  { id: 'petroleo', label: 'Azul Petróleo', hex: '#175d7e' },
  { id: 'azul', label: 'Azul Cobalto', hex: '#3b82f6' },
  { id: 'indigo', label: 'Índigo Studio', hex: '#6366f1' },
  { id: 'ambar', label: 'Ámbar Cálido', hex: '#f59e0b' },
  { id: 'coral', label: 'Coral Vivo', hex: '#ef4444' },
];

const NAV_POSITION_OPTIONS = [
  { id: 'left', label: 'Izquierda', sub: 'Barra lateral clásica', wfClass: 'bizly-cfg-wf-left' },
  { id: 'right', label: 'Derecha', sub: 'Rail lateral derecho', wfClass: 'bizly-cfg-wf-right' },
  { id: 'top', label: 'Arriba', sub: 'Barra superior fija', wfClass: 'bizly-cfg-wf-top' },
  { id: 'bottom', label: 'Abajo (Dock)', sub: 'Dock flotante inferior', wfClass: 'bizly-cfg-wf-bottom' },
];

const THEME_OPTIONS = [
  {
    id: 'light',
    label: 'Modo Claro',
    desc: 'Luminoso, limpio y de alto contraste para jornadas de día.',
    previewClass: 'bizly-cfg-preview-light',
  },
  {
    id: 'dark',
    label: 'Modo Oscuro',
    desc: 'Superficies profundas pensadas para reducir la fatiga visual.',
    previewClass: 'bizly-cfg-preview-dark',
  },
  {
    id: 'custom',
    label: 'Personalizado',
    desc: 'Estudio envolvente tintado dinámicamente con tu color de acento.',
    previewClass: 'bizly-cfg-preview-custom',
  },
];

const WIDGET_OPTIONS = [
  {
    key: 'metaVentas',
    title: 'Meta de Ventas',
    desc: 'Barra de progreso diaria o mensual frente a tus ventas reales con edición rápida.',
  },
  {
    key: 'actividadReciente',
    title: 'Actividad Reciente',
    desc: 'Línea de tiempo en vivo con ventas, devoluciones y eventos de auditoría.',
  },
  {
    key: 'saludInventario',
    title: 'Salud del Inventario',
    desc: 'Anillo de estado de stock saludable, alertas críticas y servicios N/A.',
  },
  {
    key: 'resumenDia',
    title: 'Resumen del Día',
    desc: 'Bloque principal de ingresos, facturas, ticket promedio y balance.',
  },
  {
    key: 'analisisOperativo',
    title: 'Top Productos y Alertas de Stock',
    desc: 'Panel con pestañas rápidas de catálogo más relevante y mínimos.',
  },
];

const VENDEDOR_PERMISO_OPTIONS = [
  {
    key: 'verCostos',
    title: 'Ver costos de compra',
    desc: 'Permite visualizar precios de costo y márgenes de ganancia en el catálogo.',
  },
  {
    key: 'aplicarDescuentos',
    title: 'Aplicar descuentos',
    desc: 'Autoriza aplicar descuentos o ajustes de precio durante el cobro en caja.',
  },
  {
    key: 'registrarDevoluciones',
    title: 'Registrar devoluciones',
    desc: 'Habilita el registro de devoluciones, reembolsos y notas de crédito.',
  },
  {
    key: 'verReportesFinancieros',
    title: 'Ver reportes financieros',
    desc: 'Permite consultar métricas de ingresos totales, IVA estimado y cierres.',
  },
];

const obtenerIniciales = (texto, fallback = 'MN') => {
  const limpio = String(texto || '').trim();
  if (!limpio) return fallback;
  const palabras = limpio.split(/[\s_-]+/).filter(Boolean);
  if (palabras.length >= 2) {
    return `${palabras[0][0]}${palabras[1][0]}`.toUpperCase();
  }
  return limpio.slice(0, 2).toUpperCase();
};

function Configuracion() {
  const [tabActiva, setTabActiva] = useState('empresa'); // 'empresa' | 'interfaz' | 'usuarios'
  const { usuario, login } = useContext(AuthContext) || {};
  const {
    nombreEmpresa,
    actualizarNombreEmpresa,
    logoEmpresa,
    actualizarLogoEmpresa,
  } = useContext(EmpresaContext) || {};
  const {
    theme,
    setThemeMode,
    accentColor,
    setAccentColor,
    navPosition,
    setNavPosition,
    sidebarAutoHide,
    setSidebarAutoHide,
    dashboardWidgets,
    toggleDashboardWidget,
    vendedorPermisos,
    toggleVendedorPermiso,
    resetUiPreferences,
  } = useContext(ThemeContext) || {};

  const tipoGuardado = usuario?.tipo_negocio || localStorage.getItem('tipo_negocio') || 'general';
  const esTipoEstandar = TIPOS_NEGOCIO_ESTANDAR.includes(String(tipoGuardado).toLowerCase());

  // Estado local del formulario de empresa
  const [nombreInput, setNombreInput] = useState(nombreEmpresa || '');
  const [nitInput, setNitInput] = useState(usuario?.empresa_nit || '');
  const [tipoNegocio, setTipoNegocio] = useState(
    esTipoEstandar ? String(tipoGuardado).toLowerCase() : 'personalizado'
  );
  const [tipoNegocioPersonalizado, setTipoNegocioPersonalizado] = useState(
    esTipoEstandar ? '' : tipoGuardado
  );
  const [telefonoInput, setTelefonoInput] = useState('');
  const [emailInput, setEmailInput] = useState(usuario?.email || '');
  const [direccionInput, setDireccionInput] = useState('');
  const [guardandoEmpresa, setGuardandoEmpresa] = useState(false);

  // Banner inline de confirmación / error
  const [feedback, setFeedback] = useState(null); // { tipo: 'success' | 'error', texto: string }

  const mostrarFeedback = (tipo, texto) => {
    setFeedback({ tipo, texto });
  };

  // Cargar datos persistidos de Mi Empresa desde el servidor
  useEffect(() => {
    let cancelado = false;
    const cargarEmpresa = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/api/empresa`, {
          headers: {
            Authorization: token ? `Bearer ${token}` : '',
          },
        });
        if (!res.ok || cancelado) return;
        const emp = await res.json();
        if (cancelado) return;

        if (emp.nombre) setNombreInput(emp.nombre);
        setNitInput(emp.nit || '');
        setTelefonoInput(filtrarSoloDigitos(emp.telefono || '', 15));
        setEmailInput(emp.email || '');
        setDireccionInput(emp.direccion || '');

        if (emp.tipo_negocio) {
          const esEst = TIPOS_NEGOCIO_ESTANDAR.includes(String(emp.tipo_negocio).toLowerCase());
          setTipoNegocio(esEst ? String(emp.tipo_negocio).toLowerCase() : 'personalizado');
          setTipoNegocioPersonalizado(esEst ? '' : emp.tipo_negocio);
        }
      } catch (err) {
        console.error('Error al consultar datos de Mi Empresa:', err);
      }
    };
    cargarEmpresa();
    return () => {
      cancelado = true;
    };
  }, []);

  const manejarSubirLogo = (e) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;

    if (!archivo.type.startsWith('image/')) {
      mostrarFeedback('error', 'Selecciona una imagen válida (PNG, JPG, WEBP o SVG).');
      return;
    }

    if (archivo.size > 2 * 1024 * 1024) {
      mostrarFeedback('error', 'El archivo del logo no puede superar los 2 MB.');
      return;
    }

    const lector = new FileReader();
    lector.onload = () => {
      if (typeof lector.result === 'string' && actualizarLogoEmpresa) {
        actualizarLogoEmpresa(lector.result);
        mostrarFeedback('success', 'Logo del negocio actualizado y aplicado en la barra de navegación.');
      }
    };
    lector.readAsDataURL(archivo);
    e.target.value = '';
  };

  const manejarEliminarLogo = () => {
    if (actualizarLogoEmpresa) {
      actualizarLogoEmpresa('');
    }
    mostrarFeedback('success', 'Logo eliminado. Ahora se muestra el monograma con las iniciales de tu negocio.');
  };

  const nitValidoEmpresa = !nitInput.trim() || NIT_REGEX.test(nitInput.trim());

  const manejarGuardarEmpresa = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!nombreInput.trim()) {
      mostrarFeedback('error', 'El nombre del negocio es obligatorio.');
      return;
    }

    if (!nitValidoEmpresa) {
      mostrarFeedback(
        'error',
        'El NIT / RUT no es válido. Usa entre 6 y 12 dígitos y dígito de verificación opcional con guion (ej. 900123456-7).'
      );
      return;
    }

    if (tipoNegocio === 'personalizado' && !tipoNegocioPersonalizado.trim()) {
      mostrarFeedback('error', 'Por favor escribe tu tipo de negocio personalizado.');
      return;
    }

    setGuardandoEmpresa(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/empresa`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          nombre: nombreInput.trim(),
          nit: nitInput.trim(),
          tipo_negocio: tipoNegocio,
          tipo_negocio_personalizado:
            tipoNegocio === 'personalizado' ? tipoNegocioPersonalizado.trim() : '',
          telefono: telefonoInput.trim(),
          email: emailInput.trim(),
          direccion: direccionInput.trim(),
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        mostrarFeedback('error', data.error || 'No se pudo actualizar la información de la empresa en el servidor.');
        return;
      }

      const tipoFinal =
        data.tipo_negocio ||
        (tipoNegocio === 'personalizado' ? tipoNegocioPersonalizado.trim() : tipoNegocio);

      if (actualizarNombreEmpresa) {
        actualizarNombreEmpresa(nombreInput.trim());
      }
      localStorage.setItem('tipo_negocio', tipoFinal);
      if (usuario && login) {
        login({
          ...usuario,
          tipo_negocio: tipoFinal,
          empresa_nombre: nombreInput.trim(),
          empresa_nit: nitInput.trim(),
        });
      }

      mostrarFeedback('success', 'Información de la empresa guardada correctamente.');
    } catch (error) {
      console.error('Error al actualizar configuración de empresa:', error);
      mostrarFeedback('error', 'Error de conexión con el servidor al guardar la configuración.');
    } finally {
      setGuardandoEmpresa(false);
    }
  };

  // Usuarios reales del negocio autenticado (sin datos mockeados)
  const [usuarios, setUsuarios] = useState([]);
  const [cargandoUsuarios, setCargandoUsuarios] = useState(false);

  const cargarUsuarios = useCallback(async (notificar = false) => {
    setCargandoUsuarios(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/api/usuarios`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
      });

      if (!res.ok) {
        const dataErr = await res.json().catch(() => ({}));
        throw new Error(dataErr.error || `Error HTTP ${res.status}`);
      }

      const data = await res.json();
      const listaReal = Array.isArray(data) ? data : [];
      setUsuarios(
        listaReal.map((u) => {
          const nombreCompleto = `${u.nombre || ''} ${u.apellido || ''}`.trim() || u.email || 'Usuario';
          const esAdminItem = String(u.id_rol ?? u.rol) === '1';
          return {
            id: u.id,
            usuario: nombreCompleto,
            correo: u.email || '',
            rol: esAdminItem ? 'Administrador' : 'Vendedor',
            estado: Number(u.activo ?? 1) === 1 ? 'Activo' : 'Inactivo',
          };
        })
      );

      if (notificar) {
        mostrarFeedback('success', 'Lista de usuarios actualizada desde el servidor.');
      }
    } catch (error) {
      console.error('Error al cargar usuarios del negocio:', error);
      setUsuarios([]);
      if (notificar) {
        mostrarFeedback('error', error.message || 'No se pudo cargar la lista de usuarios.');
      }
    } finally {
      setCargandoUsuarios(false);
    }
  }, []);

  useEffect(() => {
    if (tabActiva === 'usuarios') {
      cargarUsuarios(false);
    }
  }, [tabActiva, cargarUsuarios]);

  const vendedoresCount = usuarios.filter((u) => u.rol === 'Vendedor').length;
  const permisosActivosCount = Object.values(vendedorPermisos || {}).filter(Boolean).length;

  return (
    <div className="admin-container">
      <main className="main-content">
        <div className="bizly-cfg-root">
          <header className="top-header">
            <div>
              <div className="breadcrumbs">Bizly / Configuración</div>
              <h1>Configuración</h1>
              <p className="subtitle">
                Personaliza la identidad de tu negocio, la interfaz de trabajo y los permisos de tu equipo
              </p>
            </div>
            <div className="header-actions">
              <UserHeaderChip />
            </div>
          </header>

          {feedback && (
            <div
              className={`bizly-cfg-banner ${
                feedback.tipo === 'error' ? 'bizly-cfg-banner-error' : 'bizly-cfg-banner-success'
              }`}
              role="status"
            >
              <span>{feedback.texto}</span>
              <button
                type="button"
                className="bizly-cfg-banner-close"
                onClick={() => setFeedback(null)}
                aria-label="Cerrar notificación"
              >
                ×
              </button>
            </div>
          )}

          {/* Navegación por Pestañas (3 pestañas profesionales, sin Plan) */}
          <nav className="bizly-cfg-tabs" role="tablist" aria-label="Secciones de configuración">
            <button
              type="button"
              role="tab"
              aria-selected={tabActiva === 'empresa'}
              className={`bizly-cfg-tab ${tabActiva === 'empresa' ? 'bizly-cfg-tab-active' : ''}`}
              onClick={() => {
                setTabActiva('empresa');
                setFeedback(null);
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 21h18" />
                <path d="M5 21V7l7-4 7 4v14" />
                <path d="M9 21v-6h6v6" />
              </svg>
              Mi Empresa
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tabActiva === 'interfaz'}
              className={`bizly-cfg-tab ${tabActiva === 'interfaz' ? 'bizly-cfg-tab-active' : ''}`}
              onClick={() => {
                setTabActiva('interfaz');
                setFeedback(null);
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="13.5" cy="6.5" r="0.5" fill="currentColor" />
                <circle cx="17.5" cy="10.5" r="0.5" fill="currentColor" />
                <circle cx="8.5" cy="7.5" r="0.5" fill="currentColor" />
                <circle cx="6.5" cy="12.5" r="0.5" fill="currentColor" />
                <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2Z" />
              </svg>
              Personalización de Interfaz
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tabActiva === 'usuarios'}
              className={`bizly-cfg-tab ${tabActiva === 'usuarios' ? 'bizly-cfg-tab-active' : ''}`}
              onClick={() => {
                setTabActiva('usuarios');
                setFeedback(null);
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              Usuarios y Vendedor
            </button>
          </nav>

          {/* ================================================================
              PESTAÑA 1: MI EMPRESA (IDENTIDAD VISUAL + DATOS DEL NEGOCIO)
             ================================================================ */}
          {tabActiva === 'empresa' && (
            <div className="bizly-cfg-stack">
              {/* Tarjeta 1: Identidad visual y logo */}
              <section className="bizly-cfg-card">
                <div className="bizly-cfg-card-head">
                  <div>
                    <h2 className="bizly-cfg-card-title">Identidad visual del negocio</h2>
                    <p className="bizly-cfg-card-desc">
                      Sube el logotipo de tu marca para mostrarlo en la barra de navegación. Si no hay logo, Bizly genera un monograma limpio con tus iniciales.
                    </p>
                  </div>
                  <span className="bizly-cfg-pill-badge">
                    {logoEmpresa ? 'Logo activo' : 'Monograma automático'}
                  </span>
                </div>

                <div className="bizly-cfg-brand-row">
                  <div className="bizly-cfg-logo-box" aria-hidden="true">
                    {logoEmpresa ? (
                      <img src={logoEmpresa} alt={nombreInput || 'Logo del negocio'} />
                    ) : (
                      <span>{obtenerIniciales(nombreInput || nombreEmpresa, 'MN')}</span>
                    )}
                  </div>

                  <div className="bizly-cfg-brand-meta">
                    <div className="bizly-cfg-brand-actions">
                      <label htmlFor="cfg-logo-upload" className="btn-secondary">
                        {logoEmpresa ? 'Cambiar logo' : 'Subir logo'}
                      </label>
                      <input
                        id="cfg-logo-upload"
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        className="bizly-cfg-file-input"
                        onChange={manejarSubirLogo}
                      />
                      {logoEmpresa && (
                        <button
                          type="button"
                          className="bizly-cfg-btn-danger-ghost"
                          onClick={manejarEliminarLogo}
                        >
                          Eliminar logo
                        </button>
                      )}
                    </div>
                    <span className="bizly-cfg-helper">
                      Formatos recomendados: PNG, JPG, WEBP o SVG · Tamaño máximo 2 MB.
                    </span>
                  </div>
                </div>
              </section>

              {/* Tarjeta 2: Información comercial */}
              <section className="bizly-cfg-card">
                <div className="bizly-cfg-card-head">
                  <div>
                    <h2 className="bizly-cfg-card-title">Información del negocio</h2>
                    <p className="bizly-cfg-card-desc">
                      Define el nombre, giro comercial y parámetros operativos de tu empresa.
                    </p>
                  </div>
                </div>

                <form className="bizly-cfg-form" onSubmit={manejarGuardarEmpresa}>
                  <div className="bizly-cfg-grid-2">
                    <div className="bizly-cfg-field">
                      <label htmlFor="cfg-nombre-negocio">
                        Nombre del negocio <span>*</span>
                      </label>
                      <input
                        id="cfg-nombre-negocio"
                        type="text"
                        value={nombreInput}
                        onChange={(e) => setNombreInput(e.target.value)}
                        placeholder="Ej. Café Central, TechStore..."
                        maxLength={80}
                        required
                      />
                    </div>

                    <div className="bizly-cfg-field">
                      <label htmlFor="cfg-tipo-negocio">
                        Tipo / categoría de negocio <span>*</span>
                      </label>
                      <select
                        id="cfg-tipo-negocio"
                        value={tipoNegocio}
                        onChange={(e) => setTipoNegocio(e.target.value)}
                        required
                      >
                        <option value="general">Negocio General / Varios</option>
                        <option value="tecnologia">Tecnología y Electrónica</option>
                        <option value="supermercado">Supermercado y Abarrotes</option>
                        <option value="farmacia">Farmacia y Droguería</option>
                        <option value="ropa">Ropa, Calzado y Boutique</option>
                        <option value="ferreteria">Ferretería y Construcción</option>
                        <option value="personalizado">Personalizado / Otro</option>
                      </select>
                    </div>
                  </div>

                  {tipoNegocio === 'personalizado' && (
                    <div className="bizly-cfg-field">
                      <label htmlFor="cfg-tipo-custom">
                        Especifica tu tipo de negocio <span>*</span>
                      </label>
                      <input
                        id="cfg-tipo-custom"
                        type="text"
                        value={tipoNegocioPersonalizado}
                        onChange={(e) => setTipoNegocioPersonalizado(e.target.value)}
                        placeholder="Ej. Clínica Veterinaria, Peluquería, Consultoría..."
                        maxLength={100}
                        required
                      />
                    </div>
                  )}

                  <div className="bizly-cfg-grid-2">
                    <div className="bizly-cfg-field">
                      <label htmlFor="cfg-nit">NIT / RUT (opcional)</label>
                      <input
                        id="cfg-nit"
                        type="text"
                        inputMode="numeric"
                        value={nitInput}
                        onChange={(e) => setNitInput(filtrarNitInput(e.target.value))}
                        placeholder="Ej. 900123456-7 o Cédula"
                        maxLength={15}
                      />
                      {!nitValidoEmpresa && (
                        <span className="bizly-pw-mismatch" role="alert">
                          ⚠ Usa entre 6 y 12 dígitos y dígito de verificación opcional con guion.
                        </span>
                      )}
                    </div>
                    <div className="bizly-cfg-field">
                      <label htmlFor="cfg-telefono">Teléfono</label>
                      <input
                        id="cfg-telefono"
                        type="text"
                        inputMode="numeric"
                        value={telefonoInput}
                        onChange={(e) => setTelefonoInput(filtrarSoloDigitos(e.target.value, 15))}
                        placeholder="Ej. 3001234567"
                        maxLength={15}
                      />
                    </div>
                  </div>

                  <div className="bizly-cfg-grid-2">
                    <div className="bizly-cfg-field">
                      <label htmlFor="cfg-email">Correo de contacto</label>
                      <input
                        id="cfg-email"
                        type="email"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder="contacto@tunegocio.com"
                        maxLength={100}
                      />
                    </div>
                    <div className="bizly-cfg-field">
                      <label htmlFor="cfg-direccion">Dirección comercial</label>
                      <input
                        id="cfg-direccion"
                        type="text"
                        value={direccionInput}
                        onChange={(e) => setDireccionInput(e.target.value)}
                        placeholder="Ej. Calle 45 # 12-30, Local 4"
                        maxLength={150}
                      />
                    </div>
                  </div>

                  <div className="bizly-cfg-grid-3">
                    <div className="bizly-cfg-field">
                      <label htmlFor="cfg-moneda">Moneda</label>
                      <select id="cfg-moneda" defaultValue="COP">
                        <option value="COP">COP ($)</option>
                        <option value="USD">USD ($)</option>
                      </select>
                    </div>
                    <div className="bizly-cfg-field">
                      <label htmlFor="cfg-iva">
                        IVA / Impuesto (%) <span>*</span>
                      </label>
                      <input id="cfg-iva" type="number" defaultValue="19" />
                    </div>
                    <div className="bizly-cfg-field">
                      <label htmlFor="cfg-umbral">
                        Umbral de stock bajo <span>*</span>
                      </label>
                      <input id="cfg-umbral" type="number" defaultValue="10" />
                    </div>
                  </div>

                  <span className="bizly-cfg-helper">
                    El Dashboard mostrará alertas cuando el stock físico sea igual o inferior al umbral configurado.
                  </span>

                  <div className="bizly-cfg-form-footer">
                    <button
                      type="submit"
                      className="bizly-cfg-btn-primary"
                      disabled={guardandoEmpresa}
                    >
                      {guardandoEmpresa ? 'Guardando...' : 'Guardar cambios'}
                    </button>
                  </div>
                </form>
              </section>
            </div>
          )}

          {/* ================================================================
              PESTAÑA 2: PERSONALIZACIÓN DE INTERFAZ (UI STUDIO)
             ================================================================ */}
          {tabActiva === 'interfaz' && (
            <div className="bizly-cfg-stack">
              {/* Tarjeta 1: Posición y Comportamiento del Sidebar */}
              <section className="bizly-cfg-card">
                <div className="bizly-cfg-card-head">
                  <div>
                    <h2 className="bizly-cfg-card-title">Navegación y Comportamiento</h2>
                    <p className="bizly-cfg-card-desc">
                      Elige dónde ubicar la barra de navegación y activa el modo auto-ocultable para trabajar a pantalla completa.
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span className="bizly-cfg-pill-badge">● En tiempo real</span>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '7px 12px', fontSize: '12.5px' }}
                      onClick={() => {
                        resetUiPreferences();
                        mostrarFeedback('success', 'Interfaz restablecida a los valores predeterminados de Bizly.');
                      }}
                    >
                      Restablecer UI
                    </button>
                  </div>
                </div>

                <div className="bizly-cfg-pos-grid" role="radiogroup" aria-label="Posición de la barra de navegación">
                  {NAV_POSITION_OPTIONS.map((opt) => {
                    const active = navPosition === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`bizly-cfg-pos-card ${active ? 'bizly-cfg-pos-card-active' : ''}`}
                        onClick={() => setNavPosition(opt.id)}
                      >
                        <div className={`bizly-cfg-wireframe ${opt.wfClass}`} aria-hidden="true">
                          <span className="bizly-cfg-wf-bar" />
                          <span className="bizly-cfg-wf-content" />
                        </div>
                        <span className="bizly-cfg-pos-label">{opt.label}</span>
                        <span className="bizly-cfg-pos-sub">{opt.sub}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="bizly-cfg-switch-list">
                  <div className="bizly-cfg-switch-row">
                    <div className="bizly-cfg-switch-info">
                      <span className="bizly-cfg-switch-title">Sidebar auto-ocultable</span>
                      <span className="bizly-cfg-switch-desc">
                        Oculta automáticamente la barra al alejar el cursor dejando una pestaña de 6px en el borde. El contenido se expande al 100% de la pantalla.
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={sidebarAutoHide}
                      aria-label="Activar modo auto-ocultable del Sidebar"
                      className={`bizly-cfg-toggle ${sidebarAutoHide ? 'bizly-cfg-toggle-on' : ''}`}
                      onClick={() => setSidebarAutoHide(!sidebarAutoHide)}
                    >
                      <span className="bizly-cfg-toggle-thumb" />
                    </button>
                  </div>
                </div>
              </section>

              {/* Tarjeta 2: Tema y Color de Acento */}
              <section className="bizly-cfg-card">
                <div className="bizly-cfg-card-head">
                  <div>
                    <h2 className="bizly-cfg-card-title">Tema y Color de Acento</h2>
                    <p className="bizly-cfg-card-desc">
                      Cambia el modo visual general y personaliza el color de acento (`--accent-color`) aplicado al Sidebar, botones y controles activos.
                    </p>
                  </div>
                </div>

                <div className="bizly-cfg-theme-grid" role="radiogroup" aria-label="Tema de la aplicación">
                  {THEME_OPTIONS.map((opt) => {
                    const active = theme === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`bizly-cfg-theme-card ${active ? 'bizly-cfg-theme-card-active' : ''}`}
                        onClick={() => setThemeMode(opt.id)}
                      >
                        <div className={`bizly-cfg-theme-preview ${opt.previewClass}`} aria-hidden="true">
                          <span className="bizly-cfg-preview-dot" />
                          <div className="bizly-cfg-preview-lines">
                            <span />
                            <span />
                          </div>
                        </div>
                        <span className="bizly-cfg-theme-name">{opt.label}</span>
                        <span className="bizly-cfg-theme-desc">{opt.desc}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="bizly-cfg-accent-box">
                  <div className="bizly-cfg-switch-info">
                    <span className="bizly-cfg-switch-title">Color de acento principal</span>
                    <span className="bizly-cfg-switch-desc">
                      Elige un tono de la paleta rápida o selecciona cualquier color personalizado.
                    </span>
                  </div>

                  <div className="bizly-cfg-swatches">
                    {ACCENT_PRESETS.map((preset) => {
                      const active = String(accentColor).toLowerCase() === preset.hex.toLowerCase();
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          title={preset.label}
                          aria-label={`Color de acento ${preset.label}`}
                          className={`bizly-cfg-swatch ${active ? 'bizly-cfg-swatch-active' : ''}`}
                          style={{ backgroundColor: preset.hex }}
                          onClick={() => setAccentColor(preset.hex)}
                        />
                      );
                    })}

                    <label className="bizly-cfg-color-picker-wrap" title="Elegir color personalizado">
                      <input
                        type="color"
                        value={accentColor}
                        onChange={(e) => setAccentColor(e.target.value)}
                        className="bizly-cfg-color-picker"
                        aria-label="Selector de color personalizado"
                      />
                      <span className="bizly-cfg-color-hex">{accentColor}</span>
                    </label>
                  </div>
                </div>
              </section>

              {/* Tarjeta 3: Módulos visibles del Dashboard */}
              <section className="bizly-cfg-card">
                <div className="bizly-cfg-card-head">
                  <div>
                    <h2 className="bizly-cfg-card-title">Módulos visibles del Dashboard</h2>
                    <p className="bizly-cfg-card-desc">
                      Activa o desactiva los widgets del Centro de Comando según el flujo diario de tu negocio.
                    </p>
                  </div>
                </div>

                <div className="bizly-cfg-switch-grid">
                  {WIDGET_OPTIONS.map((widget) => {
                    const enabled = Boolean(dashboardWidgets?.[widget.key]);
                    return (
                      <div key={widget.key} className="bizly-cfg-switch-row">
                        <div className="bizly-cfg-switch-info">
                          <span className="bizly-cfg-switch-title">{widget.title}</span>
                          <span className="bizly-cfg-switch-desc">{widget.desc}</span>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          aria-label={`Mostrar ${widget.title}`}
                          className={`bizly-cfg-toggle ${enabled ? 'bizly-cfg-toggle-on' : ''}`}
                          onClick={() => toggleDashboardWidget(widget.key)}
                        >
                          <span className="bizly-cfg-toggle-thumb" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* ================================================================
              PESTAÑA 3: USUARIOS Y CONFIGURACIÓN DE VENDEDOR
             ================================================================ */}
          {tabActiva === 'usuarios' && (
            <div className="bizly-cfg-stack">
              {/* Tarjeta 1: Tabla de usuarios */}
              <section className="bizly-cfg-card bizly-cfg-card-flush">
                <div className="bizly-cfg-card-head">
                  <div>
                    <h2 className="bizly-cfg-card-title">
                      Usuarios y roles
                      <span className="bizly-cfg-pill-badge">
                        {usuarios.length} {usuarios.length === 1 ? 'cuenta' : 'cuentas'}
                      </span>
                    </h2>
                    <p className="bizly-cfg-card-desc">
                      Miembros registrados únicamente en tu negocio. Los negocios nuevos inician solo con su Administrador.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '8px 14px', fontSize: '13px' }}
                    disabled={cargandoUsuarios}
                    onClick={() => cargarUsuarios(true)}
                  >
                    ↻ {cargandoUsuarios ? 'Actualizando...' : 'Actualizar'}
                  </button>
                </div>

                <div className="bizly-cfg-table-wrap">
                  <table className="bizly-cfg-table">
                    <thead>
                      <tr>
                        <th>USUARIO</th>
                        <th>CORREO</th>
                        <th>ROL</th>
                        <th>ESTADO</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cargandoUsuarios ? (
                        <tr>
                          <td colSpan="4" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>
                            Cargando usuarios del negocio...
                          </td>
                        </tr>
                      ) : usuarios.length === 0 ? (
                        <tr>
                          <td colSpan="4" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>
                            No se encontraron cuentas asociadas a este negocio.
                          </td>
                        </tr>
                      ) : (
                        usuarios.map((user) => (
                          <tr key={user.id}>
                            <td>
                              <div className="bizly-cfg-user-cell">
                                <span className="bizly-cfg-user-avatar" aria-hidden="true">
                                  {obtenerIniciales(user.usuario, 'U')}
                                </span>
                                <span className="bizly-cfg-user-name">{user.usuario}</span>
                              </div>
                            </td>
                            <td>{user.correo}</td>
                            <td>
                              <span className={`status-badge ${user.rol === 'Administrador' ? 'verified' : 'pending'}`}>
                                {user.rol}
                              </span>
                            </td>
                            <td>
                              <span className={`status-badge ${user.estado === 'Activo' ? 'verified' : 'pending'}`}>
                                {user.estado}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="bizly-cfg-note">
                  {vendedoresCount === 0
                    ? 'Aún no hay vendedores creados para este negocio (0 vendedores). Solo aparece la cuenta de Administrador registrada.'
                    : `Actualmente tienes ${vendedoresCount} ${vendedoresCount === 1 ? 'vendedor activo' : 'vendedores activos'} en este negocio.`}
                </div>
              </section>

              {/* Tarjeta 2: Bloque de Permisos de Vendedor */}
              <section className="bizly-cfg-card">
                <div className="bizly-cfg-card-head">
                  <div>
                    <h2 className="bizly-cfg-card-title">Permisos de Vendedor</h2>
                    <p className="bizly-cfg-card-desc">
                      Define con precisión qué acciones comerciales e información financiera están habilitadas para el rol Vendedor.
                    </p>
                  </div>
                  <span className="bizly-cfg-pill-badge">
                    {permisosActivosCount} de {VENDEDOR_PERMISO_OPTIONS.length} activos
                  </span>
                </div>

                <div className="bizly-cfg-switch-grid">
                  {VENDEDOR_PERMISO_OPTIONS.map((perm) => {
                    const enabled = Boolean(vendedorPermisos?.[perm.key]);
                    return (
                      <div key={perm.key} className="bizly-cfg-switch-row">
                        <div className="bizly-cfg-switch-info">
                          <span className="bizly-cfg-switch-title">{perm.title}</span>
                          <span className="bizly-cfg-switch-desc">{perm.desc}</span>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          aria-label={perm.title}
                          className={`bizly-cfg-toggle ${enabled ? 'bizly-cfg-toggle-on' : ''}`}
                          onClick={() => toggleVendedorPermiso(perm.key)}
                        >
                          <span className="bizly-cfg-toggle-thumb" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default Configuracion;