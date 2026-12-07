// src/components/CommandPalette.jsx
import { useState, useEffect, useContext, useMemo, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { ThemeContext } from '../context/ThemeContext';
import '../styles_components/CommandPalette.css';

export const OPEN_COMMAND_PALETTE_EVENT = 'bizly:open-command-palette';

export function abrirPaletaComandos() {
  window.dispatchEvent(new CustomEvent(OPEN_COMMAND_PALETTE_EVENT));
}

const ICONS = {
  nav: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  ),
  dashboard: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
    </svg>
  ),
  ventas: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="20" r="1.5" />
      <circle cx="18" cy="20" r="1.5" />
      <path d="M2.5 3.5h2.6l2.2 11.2a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 1.9-1.5l1.6-6.8H6.1" />
    </svg>
  ),
  inventario: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2.8 3.5 7.4v9.2L12 21.2l8.5-4.6V7.4L12 2.8Z" />
      <path d="M3.5 7.4 12 12l8.5-4.6M12 12v9.2" />
    </svg>
  ),
  proveedores: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="7" width="13" height="10" rx="1.8" />
      <path d="M15 10h3.5L21.5 13v4H15z" />
      <circle cx="6.5" cy="18.5" r="1.5" />
      <circle cx="18" cy="18.5" r="1.5" />
    </svg>
  ),
  clientes: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 20v-1.5a4 4 0 0 0-4-4H6.5a4 4 0 0 0-4 4V20" />
      <circle cx="9.25" cy="7.5" r="3.5" />
      <path d="M21.5 20v-1.5a3.5 3.5 0 0 0-2.6-3.4" />
    </svg>
  ),
  devoluciones: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  ),
  reportes: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 19.5h16" />
      <rect x="6" y="11" width="3" height="8.5" rx="1" />
      <rect x="10.5" y="7" width="3" height="12.5" rx="1" />
      <rect x="15" y="4" width="3" height="15.5" rx="1" />
    </svg>
  ),
  auditoria: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3 5 6v6c0 4.8 3 8.1 7 9.5 4-1.4 7-4.7 7-9.5V6l-7-3Z" />
      <path d="m9.2 12.2 2 2 3.8-4.2" />
    </svg>
  ),
  configuracion: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.4 1Z" />
    </svg>
  ),
  cuenta: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="9.5" r="3" />
      <path d="M6.8 18.2a6.5 6.5 0 0 1 10.4 0" />
    </svg>
  ),
  tema: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2m-7.07-17.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41m12.73-12.73 1.41-1.41" />
    </svg>
  ),
  sidebar: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <line x1="9" y1="4" x2="9" y2="20" />
    </svg>
  ),
  caja: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6 12h.01M18 12h.01" />
    </svg>
  ),
  insights: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <polyline points="16 7 22 7 22 13" />
    </svg>
  ),
};

function CommandPalette() {
  const navigate = useNavigate();
  const { usuario } = useContext(AuthContext) || {};
  const { isDark, toggleTheme, sidebarAutoHide, setSidebarAutoHide } = useContext(ThemeContext) || {};

  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [indiceActivo, setIndiceActivo] = useState(0);

  const inputRef = useRef(null);
  const itemsRef = useRef([]);

  const esAdmin = String(usuario?.rol || usuario?.id_rol) === '1';

  const comandos = useMemo(() => {
    const navegacion = [
      {
        id: 'nav-dashboard',
        grupo: 'Navegación rápida',
        label: 'Dashboard',
        desc: 'Centro de comando, métricas y meta de ventas',
        keywords: 'inicio resumen panel kpi home',
        icon: ICONS.dashboard,
        tag: 'Ir',
        soloAdmin: true,
        run: () => navigate('/dashboard'),
      },
      {
        id: 'nav-ventas',
        grupo: 'Navegación rápida',
        label: 'Punto de Venta',
        desc: 'Registrar nueva venta y emitir factura',
        keywords: 'pos caja cobrar vender carrito',
        icon: ICONS.ventas,
        tag: 'Ir',
        soloAdmin: false,
        run: () => navigate('/ventas'),
      },
      {
        id: 'nav-inventario',
        grupo: 'Navegación rápida',
        label: 'Inventario',
        desc: 'Productos, servicios, precios y control de stock',
        keywords: 'catalogo productos servicios stock sku',
        icon: ICONS.inventario,
        tag: 'Ir',
        soloAdmin: true,
        run: () => navigate('/inventario'),
      },
      {
        id: 'nav-proveedores',
        grupo: 'Navegación rápida',
        label: 'Proveedores y Compras',
        desc: 'Directorio de proveedores y entradas de inventario',
        keywords: 'proveedores compras entradas reabastecer stock',
        icon: ICONS.proveedores,
        tag: 'Ir',
        soloAdmin: true,
        run: () => navigate('/proveedores'),
      },
      {
        id: 'nav-clientes',
        grupo: 'Navegación rápida',
        label: 'Clientes',
        desc: 'Directorio de clientes, créditos y abonos',
        keywords: 'contactos compradores directorio fiados abonos creditos',
        icon: ICONS.clientes,
        tag: 'Ir',
        soloAdmin: false,
        run: () => navigate('/clientes'),
      },
      {
        id: 'nav-devoluciones',
        grupo: 'Navegación rápida',
        label: 'Devoluciones',
        desc: 'Procesar reembolsos y notas de crédito',
        keywords: 'reembolso garantia nota credito devolver',
        icon: ICONS.devoluciones,
        tag: 'Ir',
        soloAdmin: false,
        run: () => navigate('/devoluciones'),
      },
      {
        id: 'nav-reportes',
        grupo: 'Navegación rápida',
        label: 'Reportes',
        desc: 'Ventas, devoluciones, insights y cierre de caja',
        keywords: 'facturas historial estadisticas excel csv',
        icon: ICONS.reportes,
        tag: 'Ir',
        soloAdmin: true,
        run: () => navigate('/reportes'),
      },
      {
        id: 'nav-auditoria',
        grupo: 'Navegación rápida',
        label: 'Auditoría',
        desc: 'Registro histórico de actividad del sistema',
        keywords: 'logs trazabilidad seguridad eventos',
        icon: ICONS.auditoria,
        tag: 'Ir',
        soloAdmin: true,
        run: () => navigate('/auditoria'),
      },
      {
        id: 'nav-configuracion',
        grupo: 'Navegación rápida',
        label: 'Configuración',
        desc: 'Mi empresa, UI Studio y permisos de vendedor',
        keywords: 'ajustes tema colores logo usuarios',
        icon: ICONS.configuracion,
        tag: 'Ir',
        soloAdmin: true,
        run: () => navigate('/configuracion'),
      },
      {
        id: 'nav-micuenta',
        grupo: 'Navegación rápida',
        label: 'Mi Cuenta',
        desc: 'Perfil personal, seguridad y contraseña',
        keywords: 'perfil usuario clave sesion',
        icon: ICONS.cuenta,
        tag: 'Ir',
        soloAdmin: false,
        run: () => navigate('/micuenta'),
      },
    ];

    const acciones = [
      {
        id: 'act-theme',
        grupo: 'Acciones rápidas',
        label: isDark ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro',
        desc: 'Alternar tema visual al instante en toda la aplicación',
        keywords: 'tema oscuro claro dark light apariencia',
        icon: ICONS.tema,
        tag: isDark ? 'Claro' : 'Oscuro',
        soloAdmin: false,
        run: () => toggleTheme && toggleTheme(),
      },
      {
        id: 'act-autohide',
        grupo: 'Acciones rápidas',
        label: sidebarAutoHide
          ? 'Desactivar Sidebar auto-ocultable'
          : 'Activar Sidebar auto-ocultable',
        desc: 'Alternar barra fija o retráctil a pantalla completa',
        keywords: 'barra lateral menu ocultar expandir pantalla',
        icon: ICONS.sidebar,
        tag: sidebarAutoHide ? 'Desactivar' : 'Activar',
        soloAdmin: false,
        run: () => setSidebarAutoHide && setSidebarAutoHide(!sidebarAutoHide),
      },
      {
        id: 'act-nuevo-prod',
        grupo: 'Acciones rápidas',
        label: 'Ir a Nuevo Producto / Servicio',
        desc: 'Abrir catálogo para agregar un ítem al inventario',
        keywords: 'crear agregar producto servicio alta',
        icon: ICONS.inventario,
        tag: 'Acción',
        soloAdmin: true,
        run: () => navigate('/inventario'),
      },
      {
        id: 'act-cierre-caja',
        grupo: 'Acciones rápidas',
        label: 'Ir a Cierre de Caja',
        desc: 'Arqueo diario por método de pago y conteo físico',
        keywords: 'arqueo caja turno efectivo cuadre imprimir',
        icon: ICONS.caja,
        tag: 'Cierre',
        soloAdmin: true,
        run: () => navigate('/reportes?tab=cierre'),
      },
      {
        id: 'act-insights',
        grupo: 'Acciones rápidas',
        label: 'Ir a Rendimiento e Insights',
        desc: 'Clasificación de catálogo, estancados y recomendaciones',
        keywords: 'estrellas estancados devolucion comparativa servicios',
        icon: ICONS.insights,
        tag: 'Insights',
        soloAdmin: true,
        run: () => navigate('/reportes?tab=rendimiento'),
      },
    ];

    return [...navegacion, ...acciones].filter((cmd) => !cmd.soloAdmin || esAdmin);
  }, [esAdmin, isDark, sidebarAutoHide, navigate, toggleTheme, setSidebarAutoHide]);

  const comandosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return comandos;
    return comandos.filter((c) => {
      const texto = `${c.label} ${c.desc} ${c.keywords} ${c.grupo}`.toLowerCase();
      return texto.includes(q);
    });
  }, [comandos, busqueda]);

  const cerrarPaleta = useCallback(() => {
    setAbierto(false);
    setBusqueda('');
    setIndiceActivo(0);
  }, []);

  const ejecutarComando = useCallback(
    (cmd) => {
      if (!cmd) return;
      cerrarPaleta();
      cmd.run();
    },
    [cerrarPaleta]
  );

  // Atajo global Ctrl + K / Cmd + K y evento personalizado para abrir con clic
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setAbierto((prev) => {
          const next = !prev;
          if (next) {
            setBusqueda('');
            setIndiceActivo(0);
          }
          return next;
        });
      } else if (e.key === 'Escape' && abierto) {
        e.preventDefault();
        cerrarPaleta();
      }
    };

    const onOpenEvent = () => {
      setBusqueda('');
      setIndiceActivo(0);
      setAbierto(true);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpenEvent);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpenEvent);
    };
  }, [abierto, cerrarPaleta]);

  // Enfocar buscador al abrir
  useEffect(() => {
    if (abierto) {
      window.requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }, [abierto]);

  // Ajustar índice activo si cambia el filtro
  useEffect(() => {
    setIndiceActivo(0);
  }, [busqueda]);

  // Mantener ítem activo dentro del scroll visible
  useEffect(() => {
    if (!abierto) return;
    const el = itemsRef.current[indiceActivo];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [indiceActivo, abierto]);

  const manejarTeclasInput = (e) => {
    if (comandosFiltrados.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIndiceActivo((prev) => (prev + 1) % comandosFiltrados.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndiceActivo((prev) => (prev - 1 + comandosFiltrados.length) % comandosFiltrados.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      ejecutarComando(comandosFiltrados[indiceActivo]);
    }
  };

  if (!abierto || !usuario) return null;

  const grupos = ['Navegación rápida', 'Acciones rápidas']
    .map((nombreGrupo) => ({
      nombre: nombreGrupo,
      items: comandosFiltrados
        .map((cmd, flatIndex) => ({ cmd, flatIndex }))
        .filter(({ cmd }) => cmd.grupo === nombreGrupo),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <div
      className="bizly-cmdk-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Paleta de comandos de Bizly"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) cerrarPaleta();
      }}
    >
      <div className="bizly-cmdk-dialog">
        <div className="bizly-cmdk-search-row">
          <svg
            className="bizly-cmdk-search-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            className="bizly-cmdk-input"
            placeholder="Buscar módulo o acción rápida (ej. Cierre de Caja, Inventario, Tema...)"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            onKeyDown={manejarTeclasInput}
            aria-label="Buscar comando"
          />
          <button
            type="button"
            className="bizly-cmdk-esc-btn"
            onClick={cerrarPaleta}
          >
            ESC
          </button>
        </div>

        <div className="bizly-cmdk-body" role="listbox">
          {grupos.length === 0 ? (
            <div className="bizly-cmdk-empty">
              No se encontraron comandos para "{busqueda}".
            </div>
          ) : (
            grupos.map((grupo) => (
              <div key={grupo.nombre} className="bizly-cmdk-group">
                <div className="bizly-cmdk-group-title">{grupo.nombre}</div>
                {grupo.items.map(({ cmd, flatIndex }) => {
                  const isActive = flatIndex === indiceActivo;
                  return (
                    <button
                      key={cmd.id}
                      ref={(el) => {
                        itemsRef.current[flatIndex] = el;
                      }}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      className={`bizly-cmdk-item ${isActive ? 'bizly-cmdk-item-active' : ''}`}
                      onMouseEnter={() => setIndiceActivo(flatIndex)}
                      onClick={() => ejecutarComando(cmd)}
                    >
                      <div className="bizly-cmdk-item-left">
                        <span className="bizly-cmdk-item-icon">{cmd.icon}</span>
                        <div className="bizly-cmdk-item-text">
                          <span className="bizly-cmdk-item-label">{cmd.label}</span>
                          <span className="bizly-cmdk-item-desc">{cmd.desc}</span>
                        </div>
                      </div>
                      <span className="bizly-cmdk-item-tag">{cmd.tag}</span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="bizly-cmdk-footer">
          <div className="bizly-cmdk-hints">
            <span>
              <kbd className="bizly-cmdk-kbd">↑</kbd>
              <kbd className="bizly-cmdk-kbd">↓</kbd>
              Navegar
            </span>
            <span>
              <kbd className="bizly-cmdk-kbd">↵</kbd>
              Ejecutar
            </span>
            <span>
              <kbd className="bizly-cmdk-kbd">Esc</kbd>
              Cerrar
            </span>
          </div>
          <span>Paleta Bizly</span>
        </div>
      </div>
    </div>
  );
}

export default CommandPalette;
