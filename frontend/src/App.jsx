// src/App.jsx
import { useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import { EmpresaProvider } from './context/EmpresaContext';
import { ThemeProvider } from './context/ThemeContext';

import Auditoria from './components/Auditoria';
import Configuracion from './components/Configuracion';
import Clientes from './components/Clientes';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Registro from './components/Registro';
import RecuperarPassword from './components/RecuperarPassword';
import Ventas from './components/Ventas';
import Inventario from './components/Inventario';
import Proveedores from './components/Proveedores';
import Reportes from './components/Reportes';
import MiCuenta from './components/MiCuenta';
import Devolucion from './components/Devolucion';
import Sidebar from './components/Sidebar';
import Dock from './components/Dock';
import CommandPalette from './components/CommandPalette';
import OfflineBanner from './components/OfflineBanner';
import Landing from './components/Landing';
import './styles_components/sidebar.css';

const RUTAS_PUBLICAS = ['/', '/login', '/registro', '/recuperar', '/recuperar-password'];

// Componente Guardia de Seguridad (Ahora con validación de roles)
const RutaProtegida = ({ children, soloAdmin = false }) => {
  const { usuario, cargando } = useContext(AuthContext);

  if (cargando) {
    return <div style={{ padding: '20px', textAlign: 'center' }}>Cargando Bizly...</div>;
  }

  // 1. Si no hay sesión, al login
  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  // 2. Si la ruta exige ser Admin, verificamos el rol
  if (soloAdmin) {
    const esAdmin = String(usuario.rol || usuario.id_rol) === '1';
    if (!esAdmin) {
      // Si es un vendedor de curioso intentando entrar por URL, lo rebotamos a ventas
      return <Navigate to="/ventas" replace />;
    }
  }

  return (
    <div className="bizly-layout-main bizly-dock-view-container">
      {children}
    </div>
  );
};

// Renderiza el Sidebar de forma persistente en rutas privadas para no perder estado/hover al navegar
const SidebarPrivado = () => {
  const { usuario, cargando } = useContext(AuthContext);
  const location = useLocation();

  if (cargando || !usuario || RUTAS_PUBLICAS.includes(location.pathname)) {
    return null;
  }

  return <Sidebar />;
};

// Paleta de comandos global (Ctrl + K) para rutas autenticadas
const CommandPalettePrivada = () => {
  const { usuario, cargando } = useContext(AuthContext);
  const location = useLocation();

  if (cargando || !usuario || RUTAS_PUBLICAS.includes(location.pathname)) {
    return null;
  }

  return <CommandPalette />;
};

// Renderiza el Dock únicamente cuando el usuario está autenticado en vistas privadas
const DockPrivado = () => {
  const { usuario, cargando } = useContext(AuthContext);
  const location = useLocation();

  if (cargando || !usuario || RUTAS_PUBLICAS.includes(location.pathname)) {
    return null;
  }

  // Preparado para conectar alertas reales (stock bajo, devoluciones pendientes, etc.)
  const badgesIniciales = {
    inventario: 0,
    devoluciones: 0,
  };

  return <Dock badges={badgesIniciales} />;
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <EmpresaProvider>
          <BrowserRouter>
            <OfflineBanner />
            <SidebarPrivado />
            <Routes>
              {/* Rutas Públicas */}
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/registro" element={<Registro />} />
              <Route path="/recuperar" element={<RecuperarPassword />} />
              <Route path="/recuperar-password" element={<RecuperarPassword />} />

              {/* 🟢 Rutas Protegidas Generales (Acceso para Admin y Vendedores) */}
              <Route path="/ventas" element={<RutaProtegida><Ventas /></RutaProtegida>} />
              <Route path="/devoluciones" element={<RutaProtegida><Devolucion /></RutaProtegida>} />
              <Route path="/clientes" element={<RutaProtegida><Clientes /></RutaProtegida>} />
              <Route path="/micuenta" element={<RutaProtegida><MiCuenta /></RutaProtegida>} />
              <Route path="/mi-cuenta" element={<RutaProtegida><MiCuenta /></RutaProtegida>} />
              
              {/* 🔴 Rutas Protegidas ESTRICTAS (Solo Administradores) */}
              <Route path="/dashboard" element={<RutaProtegida soloAdmin={true}><Dashboard /></RutaProtegida>} />
              <Route path="/inventario" element={<RutaProtegida soloAdmin={true}><Inventario /></RutaProtegida>} />
              <Route path="/proveedores" element={<RutaProtegida soloAdmin={true}><Proveedores /></RutaProtegida>} />
              <Route path="/reportes" element={<RutaProtegida soloAdmin={true}><Reportes /></RutaProtegida>} />
              <Route path="/auditoria" element={<RutaProtegida soloAdmin={true}><Auditoria /></RutaProtegida>} />
              <Route path="/configuracion" element={<RutaProtegida soloAdmin={true}><Configuracion /></RutaProtegida>} />
            </Routes>
            <DockPrivado />
            <CommandPalettePrivada />
          </BrowserRouter>
        </EmpresaProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;