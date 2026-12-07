// src/components/Dock.jsx
import { useState, useContext } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import ThemeToggleButton from './ThemeToggleButton';
import '../styles_components/Dock.css';

const DOCK_ICONS = {
  dashboard: (
    <svg className="bizly-dock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
    </svg>
  ),
  ventas: (
    <svg className="bizly-dock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="20" r="1.5" />
      <circle cx="18" cy="20" r="1.5" />
      <path d="M2.5 3.5h2.6l2.2 11.2a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 1.9-1.5l1.6-6.8H6.1" />
    </svg>
  ),
  inventario: (
    <svg className="bizly-dock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2.8 3.5 7.4v9.2L12 21.2l8.5-4.6V7.4L12 2.8Z" />
      <path d="M3.5 7.4 12 12l8.5-4.6" />
      <path d="M12 12v9.2" />
    </svg>
  ),
  proveedores: (
    <svg className="bizly-dock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="7" width="13" height="10" rx="1.8" />
      <path d="M15 10h3.5L21.5 13v4H15z" />
      <circle cx="6.5" cy="18.5" r="1.5" />
      <circle cx="18" cy="18.5" r="1.5" />
    </svg>
  ),
  clientes: (
    <svg className="bizly-dock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 20v-1.5a4 4 0 0 0-4-4H6.5a4 4 0 0 0-4 4V20" />
      <circle cx="9.25" cy="7.5" r="3.5" />
      <path d="M21.5 20v-1.5a3.5 3.5 0 0 0-2.6-3.4" />
      <path d="M15.8 4.2a3.5 3.5 0 0 1 0 6.6" />
    </svg>
  ),
  devoluciones: (
    <svg className="bizly-dock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  ),
  reportes: (
    <svg className="bizly-dock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 19.5h16" />
      <rect x="6" y="11" width="3" height="8.5" rx="1" />
      <rect x="10.5" y="7" width="3" height="12.5" rx="1" />
      <rect x="15" y="4" width="3" height="15.5" rx="1" />
    </svg>
  ),
  auditoria: (
    <svg className="bizly-dock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3 5 6v6c0 4.8 3 8.1 7 9.5 4-1.4 7-4.7 7-9.5V6l-7-3Z" />
      <path d="m9.2 12.2 2 2 3.8-4.2" />
    </svg>
  ),
  configuracion: (
    <svg className="bizly-dock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.4 1Z" />
    </svg>
  ),
  micuenta: (
    <svg className="bizly-dock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="9.5" r="3" />
      <path d="M6.8 18.2a6.5 6.5 0 0 1 10.4 0" />
    </svg>
  ),
};

const DOCK_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', to: '/dashboard', soloAdmin: true },
  { id: 'ventas', label: 'Ventas', to: '/ventas', soloAdmin: false },
  { id: 'inventario', label: 'Inventario', to: '/inventario', soloAdmin: true },
  { id: 'proveedores', label: 'Proveedores', to: '/proveedores', soloAdmin: true },
  { id: 'clientes', label: 'Clientes', to: '/clientes', soloAdmin: false },
  { id: 'devoluciones', label: 'Devoluciones', to: '/devoluciones', soloAdmin: false },
  { id: 'reportes', label: 'Reportes', to: '/reportes', soloAdmin: true },
  { id: 'auditoria', label: 'Auditoría', to: '/auditoria', soloAdmin: true },
  { id: 'configuracion', label: 'Configuración', to: '/configuracion', soloAdmin: true },
  { id: 'micuenta', label: 'Mi Cuenta', to: '/micuenta', soloAdmin: false },
];

function DockItem({
  to,
  label,
  icon,
  isActive,
  badgeCount = 0,
  proximityClass = '',
  onMouseEnter,
  onMouseLeave,
}) {
  const showBadge = Number(badgeCount) > 0;
  const badgeLabel = Number(badgeCount) > 99 ? '99+' : badgeCount;

  const itemClasses = [
    'bizly-dock-item',
    isActive ? 'bizly-dock-item-active' : '',
    proximityClass,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <li
      className={itemClasses}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <span className="bizly-dock-tooltip" role="tooltip">
        {label}
      </span>

      <Link
        to={to}
        className="bizly-dock-link"
        aria-label={showBadge ? `${label} (${badgeLabel} notificaciones)` : label}
        aria-current={isActive ? 'page' : undefined}
      >
        {icon}
        {showBadge && (
          <span className="bizly-dock-badge" aria-hidden="true">
            {badgeLabel}
          </span>
        )}
      </Link>

      <span className="bizly-dock-indicator" aria-hidden="true" />
    </li>
  );
}

function Dock({ badges = {} }) {
  const { usuario } = useContext(AuthContext);
  const location = useLocation();
  const [hoveredIndex, setHoveredIndex] = useState(null);

  if (!usuario) {
    return null;
  }

  const esAdmin = String(usuario.rol || usuario.id_rol) === '1';
  const itemsVisibles = DOCK_ITEMS.filter((item) => !item.soloAdmin || esAdmin);

  const getProximityClass = (index) => {
    if (hoveredIndex === null) return '';
    const distance = Math.abs(index - hoveredIndex);
    if (distance === 0) return 'bizly-dock-item-hovered';
    if (distance === 1) return 'bizly-dock-item-neighbor';
    if (distance === 2) return 'bizly-dock-item-neighbor-far';
    return '';
  };

  return (
    <div className="bizly-dock-container">
      <nav
        className="bizly-dock-bar"
        aria-label="Navegación rápida de Bizly"
        onMouseLeave={() => setHoveredIndex(null)}
      >
        <ul className="bizly-dock-list">
          {itemsVisibles.map((item, index) => (
            <DockItem
              key={item.id}
              to={item.to}
              label={item.label}
              icon={DOCK_ICONS[item.id]}
              isActive={location.pathname === item.to}
              badgeCount={badges[item.id] ?? 0}
              proximityClass={getProximityClass(index)}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
            />
          ))}
          <li className="bizly-dock-item">
            <ThemeToggleButton className="bizly-dock-link bizly-dock-theme-btn" />
          </li>
        </ul>
      </nav>
    </div>
  );
}

export default Dock;
