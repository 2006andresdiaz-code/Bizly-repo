// src/context/ThemeContext.jsx
import { createContext, useState, useEffect, useCallback } from 'react';

const STORAGE_KEYS = {
  theme: 'bizly_theme',
  accentColor: 'bizly_accent_color',
  navPosition: 'bizly_nav_position',
  sidebarAutoHide: 'bizly_sidebar_autohide',
  dashboardWidgets: 'bizly_dashboard_widgets',
  vendedorPermisos: 'bizly_vendedor_permisos',
  salesGoal: 'bizly_sales_goal',
};

export const DEFAULT_ACCENT_COLOR = '#4bd152';

export const DEFAULT_DASHBOARD_WIDGETS = {
  resumenDia: true,
  metaVentas: true,
  analisisOperativo: true,
  actividadReciente: true,
  saludInventario: true,
};

export const DEFAULT_SALES_GOAL = {
  periodo: 'diaria', // 'diaria' | 'mensual'
  monto: 500000,
};

export const DEFAULT_VENDEDOR_PERMISOS = {
  verCostos: false,
  aplicarDescuentos: true,
  registrarDevoluciones: true,
  verReportesFinancieros: false,
};

const VALID_THEMES = ['light', 'dark', 'custom'];
const VALID_NAV_POSITIONS = ['left', 'right', 'top', 'bottom'];

function safeGetStorage(key, fallback) {
  try {
    const val = localStorage.getItem(key);
    return val !== null ? val : fallback;
  } catch {
    return fallback;
  }
}

function safeGetJson(key, defaults) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { ...defaults };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return { ...defaults, ...parsed };
    }
  } catch {
    // Fallback seguro
  }
  return { ...defaults };
}

function hexToRgb(hex) {
  const limpio = String(hex || '').replace('#', '').trim();
  const full =
    limpio.length === 3
      ? limpio.split('').map((c) => c + c).join('')
      : limpio;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return { r: 75, g: 209, b: 82 };
  }
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

function aplicarColorAcentoEnDOM(hexColor) {
  const hex = /^#[0-9a-fA-F]{6}$/.test(String(hexColor || ''))
    ? hexColor
    : DEFAULT_ACCENT_COLOR;
  const { r, g, b } = hexToRgb(hex);
  const root = document.documentElement;

  root.style.setProperty('--accent-color', hex);
  root.style.setProperty('--accent-color-rgb', `${r}, ${g}, ${b}`);
  root.style.setProperty('--accent-color-soft', `rgba(${r}, ${g}, ${b}, 0.16)`);
  root.style.setProperty('--accent-color-border', `rgba(${r}, ${g}, ${b}, 0.38)`);
  root.style.setProperty('--accent-color-glow', `rgba(${r}, ${g}, ${b}, 0.28)`);
  root.style.setProperty('--accent-color-tint', `rgba(${r}, ${g}, ${b}, 0.08)`);

  // Sincroniza los acentos principales de Bizly con el color elegido
  root.style.setProperty('--bizly-emerald', hex);
  root.style.setProperty('--bizly-emerald-bright', hex);
  root.style.setProperty('--bizly-accent-green', hex);
  root.style.setProperty('--bizly-accent-green-soft', `rgba(${r}, ${g}, ${b}, 0.18)`);
}

export const ThemeContext = createContext({
  theme: 'light',
  isDark: false,
  toggleTheme: () => {},
  setThemeMode: () => {},
  accentColor: DEFAULT_ACCENT_COLOR,
  setAccentColor: () => {},
  navPosition: 'left',
  setNavPosition: () => {},
  sidebarAutoHide: false,
  setSidebarAutoHide: () => {},
  dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS,
  toggleDashboardWidget: () => {},
  salesGoal: DEFAULT_SALES_GOAL,
  updateSalesGoal: () => {},
  vendedorPermisos: DEFAULT_VENDEDOR_PERMISOS,
  toggleVendedorPermiso: () => {},
  resetUiPreferences: () => {},
});

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    const saved = safeGetStorage(STORAGE_KEYS.theme, 'light');
    return VALID_THEMES.includes(saved) ? saved : 'light';
  });

  const [accentColor, setAccentColorState] = useState(() => {
    const saved = safeGetStorage(STORAGE_KEYS.accentColor, DEFAULT_ACCENT_COLOR);
    return /^#[0-9a-fA-F]{6}$/.test(saved) ? saved : DEFAULT_ACCENT_COLOR;
  });

  const [navPosition, setNavPositionState] = useState(() => {
    const saved = safeGetStorage(STORAGE_KEYS.navPosition, 'left');
    return VALID_NAV_POSITIONS.includes(saved) ? saved : 'left';
  });

  const [sidebarAutoHide, setSidebarAutoHideState] = useState(() => {
    return safeGetStorage(STORAGE_KEYS.sidebarAutoHide, 'false') === 'true';
  });

  const [dashboardWidgets, setDashboardWidgets] = useState(() =>
    safeGetJson(STORAGE_KEYS.dashboardWidgets, DEFAULT_DASHBOARD_WIDGETS)
  );

  const [salesGoal, setSalesGoal] = useState(() => {
    const loaded = safeGetJson(STORAGE_KEYS.salesGoal, DEFAULT_SALES_GOAL);
    return {
      periodo: loaded.periodo === 'mensual' ? 'mensual' : 'diaria',
      monto: Number(loaded.monto) > 0 ? Number(loaded.monto) : DEFAULT_SALES_GOAL.monto,
    };
  });

  const [vendedorPermisos, setVendedorPermisos] = useState(() =>
    safeGetJson(STORAGE_KEYS.vendedorPermisos, DEFAULT_VENDEDOR_PERMISOS)
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // Ignorar errores de cuota/privacidad
    }
  }, [theme]);

  useEffect(() => {
    aplicarColorAcentoEnDOM(accentColor);
    try {
      localStorage.setItem(STORAGE_KEYS.accentColor, accentColor);
    } catch {
      // Ignorar errores de cuota/privacidad
    }
  }, [accentColor]);

  useEffect(() => {
    document.documentElement.setAttribute('data-nav-position', navPosition);
    try {
      localStorage.setItem(STORAGE_KEYS.navPosition, navPosition);
    } catch {
      // Ignorar errores de cuota/privacidad
    }
  }, [navPosition]);

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-sidebar-autohide',
      sidebarAutoHide ? 'true' : 'false'
    );
    try {
      localStorage.setItem(STORAGE_KEYS.sidebarAutoHide, String(sidebarAutoHide));
    } catch {
      // Ignorar errores de cuota/privacidad
    }
  }, [sidebarAutoHide]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.dashboardWidgets,
        JSON.stringify(dashboardWidgets)
      );
    } catch {
      // Ignorar errores de cuota/privacidad
    }
  }, [dashboardWidgets]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.salesGoal, JSON.stringify(salesGoal));
    } catch {
      // Ignorar errores de cuota/privacidad
    }
  }, [salesGoal]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.vendedorPermisos,
        JSON.stringify(vendedorPermisos)
      );
    } catch {
      // Ignorar errores de cuota/privacidad
    }
  }, [vendedorPermisos]);

  const setThemeMode = useCallback((nextTheme) => {
    if (!VALID_THEMES.includes(nextTheme)) return;
    const root = document.documentElement;

    // Desactiva temporalmente todas las transiciones CSS para un cambio 100% instantáneo y sincronizado
    root.classList.add('no-theme-transition');
    root.setAttribute('data-theme', nextTheme);

    try {
      localStorage.setItem(STORAGE_KEYS.theme, nextTheme);
    } catch {
      // Ignorar errores de cuota/privacidad
    }

    setTheme(nextTheme);

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        root.classList.remove('no-theme-transition');
      });
    });
  }, []);

  const toggleTheme = useCallback(() => {
    const nextTheme = theme === 'dark' || theme === 'custom' ? 'light' : 'dark';
    setThemeMode(nextTheme);
  }, [theme, setThemeMode]);

  const setAccentColor = useCallback((color) => {
    if (/^#[0-9a-fA-F]{6}$/.test(String(color || ''))) {
      setAccentColorState(color);
    }
  }, []);

  const setNavPosition = useCallback((pos) => {
    if (VALID_NAV_POSITIONS.includes(pos)) {
      setNavPositionState(pos);
    }
  }, []);

  const setSidebarAutoHide = useCallback((enabled) => {
    setSidebarAutoHideState(Boolean(enabled));
  }, []);

  const toggleDashboardWidget = useCallback((widgetKey) => {
    setDashboardWidgets((prev) => ({
      ...prev,
      [widgetKey]: !prev[widgetKey],
    }));
  }, []);

  const updateSalesGoal = useCallback((partial) => {
    setSalesGoal((prev) => {
      const nextPeriodo =
        partial?.periodo === 'mensual' || partial?.periodo === 'diaria'
          ? partial.periodo
          : prev.periodo;
      const parsedMonto =
        partial?.monto !== undefined ? Number(partial.monto) : prev.monto;
      return {
        periodo: nextPeriodo,
        monto: parsedMonto > 0 ? parsedMonto : prev.monto,
      };
    });
  }, []);

  const toggleVendedorPermiso = useCallback((permKey) => {
    setVendedorPermisos((prev) => ({
      ...prev,
      [permKey]: !prev[permKey],
    }));
  }, []);

  const resetUiPreferences = useCallback(() => {
    setThemeMode('light');
    setAccentColorState(DEFAULT_ACCENT_COLOR);
    setNavPositionState('left');
    setSidebarAutoHideState(false);
    setDashboardWidgets({ ...DEFAULT_DASHBOARD_WIDGETS });
  }, [setThemeMode]);

  const isDark = theme === 'dark' || theme === 'custom';

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark,
        toggleTheme,
        setThemeMode,
        accentColor,
        setAccentColor,
        navPosition,
        setNavPosition,
        sidebarAutoHide,
        setSidebarAutoHide,
        dashboardWidgets,
        toggleDashboardWidget,
        salesGoal,
        updateSalesGoal,
        vendedorPermisos,
        toggleVendedorPermiso,
        resetUiPreferences,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};
