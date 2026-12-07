// src/components/Auditoria.jsx
import { useState, useEffect, useContext, useMemo } from 'react';
import { AuthContext } from '../context/AuthContext';
import UserHeaderChip from './UserHeaderChip';
import { API_URL } from '../config/api';
import '../styles_components/Dashboard.css';
import '../styles_components/ventas.css';
import '../styles_components/Auditoria.css';

function clasificarModulo(reg) {
  const texto = `${reg.tabla || ''} ${reg.accion || ''}`.toLowerCase();
  if (texto.includes('venta') || texto.includes('factura') || texto.includes('devolucion') || texto.includes('abono')) {
    return 'ventas';
  }
  if (texto.includes('producto') || texto.includes('inventario') || texto.includes('compra') || texto.includes('stock') || texto.includes('proveedor')) {
    return 'inventario';
  }
  if (texto.includes('usuario') || texto.includes('login') || texto.includes('sesion') || texto.includes('cliente') || texto.includes('rol')) {
    return 'usuarios';
  }
  return 'otros';
}

function Auditoria() {
  const { usuario } = useContext(AuthContext) || {};
  const [registros, setRegistros] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [moduloActivo, setModuloActivo] = useState('todos'); // 'todos' | 'ventas' | 'inventario' | 'usuarios'
  const [cargando, setCargando] = useState(true);

  // Cargar registros de auditoría reales desde el Backend con Token JWT
  useEffect(() => {
    const cargarAuditoria = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_URL}/api/auditoria`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': token ? `Bearer ${token}` : ''
          }
        });

        if (response.ok) {
          const data = await response.json();
          setRegistros(Array.isArray(data) ? data : data.auditoria || []);
        } else {
          setRegistros([]);
        }
      } catch (error) {
        console.error("Error al cargar auditoría:", error);
        setRegistros([]);
      } finally {
        setCargando(false);
      }
    };

    cargarAuditoria();
  }, []);

  const conteos = useMemo(() => {
    const lista = Array.isArray(registros) ? registros : [];
    return {
      todos: lista.length,
      ventas: lista.filter((r) => clasificarModulo(r) === 'ventas').length,
      inventario: lista.filter((r) => clasificarModulo(r) === 'inventario').length,
      usuarios: lista.filter((r) => clasificarModulo(r) === 'usuarios').length,
    };
  }, [registros]);

  // Filtrar registros de auditoría de forma segura
  const registrosFiltrados = Array.isArray(registros) ? registros.filter(reg => {
    if (moduloActivo !== 'todos' && clasificarModulo(reg) !== moduloActivo) {
      return false;
    }
    const texto = busqueda.trim().toLowerCase();
    if (!texto) return true;
    return (
      (reg.accion && reg.accion.toLowerCase().includes(texto)) ||
      (reg.tabla && reg.tabla.toLowerCase().includes(texto)) ||
      (reg.usuario && reg.usuario.toLowerCase().includes(texto)) ||
      (reg.id_registro && String(reg.id_registro).includes(texto))
    );
  }) : [];

  const nombreUsuarioActual = usuario?.nombre
    ? `${usuario.nombre} ${usuario.apellido || ''}`.trim()
    : 'Administrador';

  const tieneFiltrosActivos = Boolean(busqueda.trim()) || moduloActivo !== 'todos';

  return (
    <div className="admin-container">
      <main className="main-content">
        <div className="bizly-page-container">
          <header className="top-header">
            <div>
              <div className="breadcrumbs">Bizly / Auditoría</div>
              <h1>Centro de Auditoría</h1>
              <p className="subtitle">Actividad registrada automáticamente por el servidor</p>
            </div>
            <div className="header-actions">
              <UserHeaderChip />
            </div>
          </header>

          {/* KPIs compactos + Filtros rápidos por módulo */}
          <div className="bizly-audit-kpis">
            <button
              type="button"
              className={`bizly-audit-kpi ${moduloActivo === 'todos' ? 'is-active' : ''}`}
              onClick={() => setModuloActivo('todos')}
            >
              <span className="bizly-audit-kpi-label">Total eventos</span>
              <strong className="bizly-audit-kpi-value">{conteos.todos}</strong>
            </button>
            <button
              type="button"
              className={`bizly-audit-kpi ${moduloActivo === 'ventas' ? 'is-active' : ''}`}
              onClick={() => setModuloActivo('ventas')}
            >
              <span className="bizly-audit-kpi-label">Ventas</span>
              <strong className="bizly-audit-kpi-value">{conteos.ventas}</strong>
            </button>
            <button
              type="button"
              className={`bizly-audit-kpi ${moduloActivo === 'inventario' ? 'is-active' : ''}`}
              onClick={() => setModuloActivo('inventario')}
            >
              <span className="bizly-audit-kpi-label">Inventario</span>
              <strong className="bizly-audit-kpi-value">{conteos.inventario}</strong>
            </button>
            <button
              type="button"
              className={`bizly-audit-kpi ${moduloActivo === 'usuarios' ? 'is-active' : ''}`}
              onClick={() => setModuloActivo('usuarios')}
            >
              <span className="bizly-audit-kpi-label">Usuarios y Clientes</span>
              <strong className="bizly-audit-kpi-value">{conteos.usuarios}</strong>
            </button>
          </div>

          {/* Buscador */}
          <div className="action-bar bizly-audit-toolbar">
            <div className="search-container" style={{ flex: 1 }}>
              <span className="search-icon">🔍</span>
              <input
                type="text"
                placeholder="Buscar por usuario, acción, tabla o ID de registro..."
                className="search-input"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
            </div>
            {tieneFiltrosActivos && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setBusqueda('');
                  setModuloActivo('todos');
                }}
              >
                Limpiar filtros
              </button>
            )}
          </div>

          {/* Lista de Auditoría Dinámica con datos reales */}
          <div className="bizly-audit-feed">
            {cargando ? (
              <p className="bizly-audit-loading">Cargando registros de auditoría...</p>
            ) : registrosFiltrados.length === 0 ? (
              <div className="bizly-empty-state">
                <div className="bizly-empty-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3 5 6v6c0 4.8 3 8.1 7 9.5 4-1.4 7-4.7 7-9.5V6l-7-3Z" />
                    <path d="m9.2 12.2 2 2 3.8-4.2" />
                  </svg>
                </div>
                <h3 className="bizly-empty-title">
                  {tieneFiltrosActivos ? 'Sin eventos para este filtro' : 'Sin actividad registrada aún'}
                </h3>
                <p className="bizly-empty-desc">
                  {tieneFiltrosActivos
                    ? 'No se encontraron eventos de auditoría que coincidan con tu búsqueda o módulo seleccionado.'
                    : 'Cuando se registren acciones administrativas o cambios importantes en tu negocio, aparecerán trazados aquí automáticamente.'}
                </p>
                {tieneFiltrosActivos && (
                  <div className="bizly-empty-actions">
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        setBusqueda('');
                        setModuloActivo('todos');
                      }}
                    >
                      Ver todos los eventos
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="audit-list">
                {registrosFiltrados.map((reg) => {
                  const iniciales = reg.usuario ? reg.usuario.substring(0, 2).toUpperCase() : 'US';
                  const fechaFormateada = reg.created_at ? new Date(reg.created_at).toLocaleString() : 'Sin fecha';
                  const modulo = clasificarModulo(reg);

                  return (
                    <div key={reg.id} className="audit-item bizly-audit-row">
                      <div className="bizly-audit-row-left">
                        <div className="bizly-audit-avatar">{iniciales}</div>
                        <div className="audit-info">
                          <div className="audit-title-row">
                            <strong className="audit-name">{reg.usuario || 'Usuario del Sistema'}</strong>
                            <span className={`audit-badge ${modulo === 'ventas' ? 'badge-green' : 'badge-blue'}`}>
                              {reg.accion || 'EVENTO'}
                            </span>
                            <span className="audit-module">Tabla: {reg.tabla || 'sistema'}</span>
                          </div>
                          <p className="audit-desc" style={{ margin: 0 }}>
                            Registro ID: {reg.id_registro || 'N/A'}
                          </p>
                        </div>
                      </div>
                      <div className="audit-time bizly-audit-time">{fechaFormateada}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default Auditoria;