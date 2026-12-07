// src/components/Proveedores.jsx
import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import UserHeaderChip from './UserHeaderChip';
import { API_URL } from '../config/api';
import '../styles_components/Dashboard.css';
import '../styles_components/Inventario.css';
import '../styles_components/Proveedores.css';

const PROVEEDOR_VACIO = {
  id: null,
  nombre: '',
  contacto: '',
  telefono: '',
  email: '',
  direccion: '',
};

const COMPRA_VACIA = {
  id_proveedor: '',
  id_producto: '',
  cantidad: '1',
  costo_unitario: '',
  actualizar_costo: true,
  observaciones: '',
};

function Proveedores() {
  const { usuario } = useContext(AuthContext) || {};
  const [tabActiva, setTabActiva] = useState('directorio'); // 'directorio' | 'compras'
  const [proveedores, setProveedores] = useState([]);
  const [compras, setCompras] = useState([]);
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);

  // Filtros y UI
  const [busqueda, setBusqueda] = useState('');
  const [mostrarInactivos, setMostrarInactivos] = useState(false);
  const [banner, setBanner] = useState(null);

  // Modal de Proveedor
  const [modalAbierto, setModalAbierto] = useState(false);
  const [formProveedor, setFormProveedor] = useState(PROVEEDOR_VACIO);
  const [errorModal, setErrorModal] = useState('');
  const [guardandoProv, setGuardandoProv] = useState(false);

  // Formulario de Compra / Entrada
  const [formCompra, setFormCompra] = useState(COMPRA_VACIA);
  const [errorCompra, setErrorCompra] = useState('');
  const [guardandoCompra, setGuardandoCompra] = useState(false);

  const mostrarBanner = (tipo, texto) => {
    setBanner({ tipo, texto });
    setTimeout(() => {
      setBanner((actual) => (actual?.texto === texto ? null : actual));
    }, 4500);
  };

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : '',
    };
  };

  const cargarProveedores = async (verTodos = mostrarInactivos) => {
    try {
      const url = verTodos
        ? `${API_URL}/api/proveedores?todos=1`
        : `${API_URL}/api/proveedores`;
      const res = await fetch(url, { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        setProveedores(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Error al cargar proveedores:', err);
    }
  };

  const cargarCompras = async () => {
    try {
      const res = await fetch(`${API_URL}/api/proveedores/compras`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setCompras(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Error al cargar compras:', err);
    }
  };

  const cargarProductos = async () => {
    try {
      const res = await fetch(`${API_URL}/api/productos`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setProductos(Array.isArray(data) ? data : data.productos || []);
      }
    } catch (err) {
      console.error('Error al cargar productos:', err);
    }
  };

  useEffect(() => {
    setCargando(true);
    Promise.all([cargarProveedores(mostrarInactivos), cargarCompras(), cargarProductos()]).finally(
      () => setCargando(false)
    );
  }, []);

  useEffect(() => {
    cargarProveedores(mostrarInactivos);
  }, [mostrarInactivos]);

  // KPIs
  const proveedoresActivos = proveedores.filter((p) => Number(p.activo ?? 1) === 1);
  const inversionTotal = compras.reduce((acc, c) => acc + Number(c.total || 0), 0);

  const proveedoresFiltrados = proveedores.filter((p) => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return true;
    return (
      String(p.nombre || '').toLowerCase().includes(q) ||
      String(p.contacto || '').toLowerCase().includes(q) ||
      String(p.telefono || '').toLowerCase().includes(q) ||
      String(p.email || '').toLowerCase().includes(q)
    );
  });

  // --- CRUD Proveedores ---
  const abrirModalNuevo = () => {
    setFormProveedor(PROVEEDOR_VACIO);
    setErrorModal('');
    setModalAbierto(true);
  };

  const abrirModalEditar = (prov) => {
    setFormProveedor({
      id: prov.id,
      nombre: prov.nombre || '',
      contacto: prov.contacto || '',
      telefono: prov.telefono || '',
      email: prov.email || '',
      direccion: prov.direccion || '',
    });
    setErrorModal('');
    setModalAbierto(true);
  };

  const guardarProveedor = async (e) => {
    e.preventDefault();
    setErrorModal('');

    if (!formProveedor.nombre.trim()) {
      setErrorModal('El nombre del proveedor es obligatorio.');
      return;
    }

    setGuardandoProv(true);
    const esEdicion = Boolean(formProveedor.id);
    const url = esEdicion
      ? `${API_URL}/api/proveedores/${formProveedor.id}`
      : `${API_URL}/api/proveedores`;

    try {
      const res = await fetch(url, {
        method: esEdicion ? 'PUT' : 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          nombre: formProveedor.nombre,
          contacto: formProveedor.contacto,
          telefono: formProveedor.telefono,
          email: formProveedor.email,
          direccion: formProveedor.direccion,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setModalAbierto(false);
        setFormProveedor(PROVEEDOR_VACIO);
        await cargarProveedores(mostrarInactivos);
        mostrarBanner(
          'ok',
          esEdicion ? 'Proveedor actualizado correctamente.' : 'Proveedor registrado correctamente.'
        );
      } else {
        setErrorModal(data.error || 'No se pudo guardar el proveedor.');
      }
    } catch (err) {
      console.error('Error guardando proveedor:', err);
      setErrorModal('No se pudo conectar con el servidor.');
    } finally {
      setGuardandoProv(false);
    }
  };

  const cambiarEstadoProveedor = async (prov) => {
    const nuevoEstado = Number(prov.activo ?? 1) === 1 ? 0 : 1;
    const accion = nuevoEstado === 0 ? 'desactivar' : 'reactivar';
    if (!window.confirm(`¿Deseas ${accion} a "${prov.nombre}"?`)) return;

    try {
      const res = await fetch(`${API_URL}/api/proveedores/${prov.id}/estado`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ activo: nuevoEstado }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        await cargarProveedores(mostrarInactivos);
        mostrarBanner('ok', data.mensaje || 'Estado actualizado.');
      } else {
        mostrarBanner('error', data.error || 'No se pudo cambiar el estado del proveedor.');
      }
    } catch (err) {
      console.error('Error al cambiar estado:', err);
      mostrarBanner('error', 'No se pudo conectar con el servidor.');
    }
  };

  const irARegistrarCompraConProveedor = (provId) => {
    setFormCompra((prev) => ({ ...prev, id_proveedor: String(provId) }));
    setTabActiva('compras');
  };

  // --- Registro de Compras / Entradas ---
  const handleSelectProductoCompra = (idProd) => {
    const prod = productos.find((p) => String(p.id) === String(idProd));
    setFormCompra((prev) => ({
      ...prev,
      id_producto: idProd,
      costo_unitario:
        prod && Number(prod.precio_compra || 0) > 0
          ? String(Number(prod.precio_compra))
          : prev.costo_unitario,
    }));
    setErrorCompra('');
  };

  const productoSeleccionado = productos.find(
    (p) => String(p.id) === String(formCompra.id_producto)
  );
  const totalEstimadoCompra =
    (Number(formCompra.cantidad) || 0) * (Number(formCompra.costo_unitario) || 0);

  const registrarCompra = async (e) => {
    e.preventDefault();
    setErrorCompra('');

    if (!formCompra.id_proveedor) {
      setErrorCompra('Selecciona un proveedor para registrar la compra.');
      return;
    }
    if (!formCompra.id_producto) {
      setErrorCompra('Selecciona el producto que ingresa al inventario.');
      return;
    }
    if (!Number(formCompra.cantidad) || Number(formCompra.cantidad) <= 0) {
      setErrorCompra('La cantidad debe ser mayor a 0.');
      return;
    }
    if (formCompra.costo_unitario === '' || Number(formCompra.costo_unitario) < 0) {
      setErrorCompra('Indica un costo unitario válido.');
      return;
    }

    setGuardandoCompra(true);
    try {
      const res = await fetch(`${API_URL}/api/proveedores/compras`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          id_proveedor: Number(formCompra.id_proveedor),
          id_producto: Number(formCompra.id_producto),
          cantidad: Number(formCompra.cantidad),
          costo_unitario: Number(formCompra.costo_unitario),
          actualizar_costo: formCompra.actualizar_costo,
          observaciones: formCompra.observaciones,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setFormCompra((prev) => ({
          ...COMPRA_VACIA,
          id_proveedor: prev.id_proveedor,
        }));
        await Promise.all([cargarCompras(), cargarProductos(), cargarProveedores(mostrarInactivos)]);
        mostrarBanner(
          'ok',
          `Compra registrada correctamente. Nuevo stock disponible: ${data.stock_nuevo ?? 'actualizado'}.`
        );
      } else {
        setErrorCompra(data.error || 'No se pudo registrar la compra.');
      }
    } catch (err) {
      console.error('Error registrando compra:', err);
      setErrorCompra('No se pudo conectar con el servidor.');
    } finally {
      setGuardandoCompra(false);
    }
  };

  return (
    <div className="admin-container">
      <main className="main-content">
        <div className="bizly-page-container">
          <header className="top-header bizly-prov-header">
            <div>
              <div className="breadcrumbs">Bizly / Proveedores</div>
              <h1>Proveedores y Compras</h1>
              <p className="subtitle">
                Gestiona tus proveedores y registra entradas de mercancía que suman stock al instante.
              </p>
            </div>
            <div className="header-actions">
              <button type="button" className="btn-secondary" onClick={() => setTabActiva('compras')}>
                + Registrar compra
              </button>
              <button type="button" className="btn-primary" onClick={abrirModalNuevo}>
                + Nuevo proveedor
              </button>
              <UserHeaderChip />
            </div>
          </header>

          {banner && (
            <div className={`bizly-prov-banner is-${banner.tipo}`} role="status">
              <span>{banner.tipo === 'ok' ? '✓' : '⚠'}</span>
              <span>{banner.texto}</span>
            </div>
          )}

          {/* KPIs compactos */}
          <div className="bizly-prov-kpis">
            <div className="bizly-prov-kpi-card">
              <span className="bizly-prov-kpi-label">Proveedores activos</span>
              <strong className="bizly-prov-kpi-value">{proveedoresActivos.length}</strong>
            </div>
            <div className="bizly-prov-kpi-card">
              <span className="bizly-prov-kpi-label">Compras registradas</span>
              <strong className="bizly-prov-kpi-value">{compras.length}</strong>
            </div>
            <div className="bizly-prov-kpi-card">
              <span className="bizly-prov-kpi-label">Inversión acumulada</span>
              <strong className="bizly-prov-kpi-value is-accent">
                $ {inversionTotal.toLocaleString()}
              </strong>
            </div>
          </div>

          {/* Pestañas */}
          <div className="bizly-prov-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tabActiva === 'directorio'}
              className={`bizly-prov-tab ${tabActiva === 'directorio' ? 'is-active' : ''}`}
              onClick={() => setTabActiva('directorio')}
            >
              Directorio de Proveedores ({proveedores.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tabActiva === 'compras'}
              className={`bizly-prov-tab ${tabActiva === 'compras' ? 'is-active' : ''}`}
              onClick={() => setTabActiva('compras')}
            >
              Registro de Compras / Entradas ({compras.length})
            </button>
          </div>

          {/* TAB 1: DIRECTORIO DE PROVEEDORES */}
          {tabActiva === 'directorio' && (
            <section>
              <div className="action-bar bizly-prov-toolbar">
                <div className="search-container" style={{ flex: 1 }}>
                  <span className="search-icon">🔍</span>
                  <input
                    type="text"
                    className="search-input"
                    placeholder="Buscar proveedor por nombre, contacto, teléfono o correo..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                  />
                </div>
                <label className="bizly-prov-toggle">
                  <input
                    type="checkbox"
                    checked={mostrarInactivos}
                    onChange={(e) => setMostrarInactivos(e.target.checked)}
                  />
                  <span>Mostrar inactivos</span>
                </label>
              </div>

              {cargando ? (
                <p className="bizly-prov-loading">Cargando proveedores...</p>
              ) : proveedoresFiltrados.length === 0 ? (
                <div className="bizly-empty-state">
                  <div className="bizly-empty-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="7" width="14" height="10" rx="2" />
                      <path d="M16 10h3.5L22 13v4h-6z" />
                      <circle cx="6.5" cy="18.5" r="1.5" />
                      <circle cx="18.5" cy="18.5" r="1.5" />
                    </svg>
                  </div>
                  <h3 className="bizly-empty-title">
                    {busqueda.trim()
                      ? 'Sin proveedores que coincidan'
                      : 'Aún no tienes proveedores registrados'}
                  </h3>
                  <p className="bizly-empty-desc">
                    {busqueda.trim()
                      ? 'Prueba con otro nombre, contacto o teléfono.'
                      : 'Agrega tus proveedores para llevar el historial de compras y reabastecer tu inventario automáticamente.'}
                  </p>
                  <div className="bizly-empty-actions">
                    {busqueda.trim() ? (
                      <button type="button" className="btn-secondary" onClick={() => setBusqueda('')}>
                        Limpiar búsqueda
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="bizly-empty-btn-primary"
                        onClick={abrirModalNuevo}
                      >
                        + Registrar primer proveedor
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="bizly-prov-grid">
                  {proveedoresFiltrados.map((prov) => {
                    const activo = Number(prov.activo ?? 1) === 1;
                    const iniciales = String(prov.nombre || 'PR').slice(0, 2).toUpperCase();
                    return (
                      <article
                        key={prov.id}
                        className={`bizly-prov-card ${!activo ? 'is-inactive' : ''}`}
                      >
                        <div className="bizly-prov-card-top">
                          <div className="bizly-prov-avatar">{iniciales}</div>
                          <div className="bizly-prov-title-block">
                            <h4>{prov.nombre}</h4>
                            <span>{prov.contacto || 'Sin contacto asignado'}</span>
                          </div>
                          <span className={`bizly-prov-status ${activo ? 'is-on' : 'is-off'}`}>
                            {activo ? 'Activo' : 'Inactivo'}
                          </span>
                        </div>

                        <div className="bizly-prov-card-meta">
                          <span>📞 {prov.telefono || 'Sin teléfono'}</span>
                          <span>✉️ {prov.email || 'Sin correo'}</span>
                          {prov.direccion && <span>📍 {prov.direccion}</span>}
                        </div>

                        <div className="bizly-prov-card-stats">
                          <span>📦 {prov.total_compras || 0} compras</span>
                          <strong>$ {Number(prov.monto_comprado || 0).toLocaleString()}</strong>
                        </div>

                        <div className="bizly-prov-card-actions">
                          {activo && (
                            <button
                              type="button"
                              className="btn-action bizly-prov-btn-buy"
                              onClick={() => irARegistrarCompraConProveedor(prov.id)}
                            >
                              + Compra
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn-action"
                            onClick={() => abrirModalEditar(prov)}
                          >
                            ✎ Editar
                          </button>
                          <button
                            type="button"
                            className={`btn-action ${activo ? 'danger' : ''}`}
                            onClick={() => cambiarEstadoProveedor(prov)}
                          >
                            {activo ? 'Desactivar' : '↺ Reactivar'}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* TAB 2: REGISTRO DE COMPRAS / ENTRADAS */}
          {tabActiva === 'compras' && (
            <section className="bizly-compras-layout">
              {/* Formulario de nueva compra */}
              <div className="bizly-compras-form-card">
                <h3>Registrar entrada de inventario</h3>
                <p className="bizly-compras-form-desc">
                  Al guardar, el stock del producto físico se sumará automáticamente y quedará trazado en movimientos de inventario.
                </p>

                {errorCompra && (
                  <div className="bizly-prov-banner is-error" role="alert">
                    <span>⚠</span>
                    <span>{errorCompra}</span>
                  </div>
                )}

                <form onSubmit={registrarCompra} className="bizly-compras-form">
                  <div className="input-group">
                    <label>Proveedor <span>*</span></label>
                    <select
                      value={formCompra.id_proveedor}
                      onChange={(e) => {
                        setFormCompra((prev) => ({ ...prev, id_proveedor: e.target.value }));
                        setErrorCompra('');
                      }}
                      required
                    >
                      <option value="">Selecciona un proveedor...</option>
                      {proveedoresActivos.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="input-group">
                    <label>Producto del inventario <span>*</span></label>
                    <select
                      value={formCompra.id_producto}
                      onChange={(e) => handleSelectProductoCompra(e.target.value)}
                      required
                    >
                      <option value="">Selecciona un producto...</option>
                      {productos.map((prod) => (
                        <option key={prod.id} value={prod.id}>
                          {prod.nombre} ({prod.codigo}) — Stock: {prod.stock_actual ?? 0}
                        </option>
                      ))}
                    </select>
                  </div>

                  {productoSeleccionado && (
                    <div className="bizly-compra-prod-chip">
                      <span>Stock actual: <strong>{productoSeleccionado.stock_actual ?? 0}</strong></span>
                      <span>
                        Nuevo stock:{' '}
                        <strong>
                          {Number(productoSeleccionado.maneja_stock ?? 1) === 1
                            ? Number(productoSeleccionado.stock_actual || 0) + (Number(formCompra.cantidad) || 0)
                            : 'N/A'}
                        </strong>
                      </span>
                    </div>
                  )}

                  <div className="input-row">
                    <div className="input-group">
                      <label>Cantidad a ingresar <span>*</span></label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={formCompra.cantidad}
                        onChange={(e) => {
                          setFormCompra((prev) => ({ ...prev, cantidad: e.target.value }));
                          setErrorCompra('');
                        }}
                        required
                      />
                    </div>
                    <div className="input-group">
                      <label>Costo unitario ($) <span>*</span></label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Ej. 15000"
                        value={formCompra.costo_unitario}
                        onChange={(e) => {
                          setFormCompra((prev) => ({ ...prev, costo_unitario: e.target.value }));
                          setErrorCompra('');
                        }}
                        required
                      />
                    </div>
                  </div>

                  <label className="bizly-prov-toggle">
                    <input
                      type="checkbox"
                      checked={formCompra.actualizar_costo}
                      onChange={(e) =>
                        setFormCompra((prev) => ({ ...prev, actualizar_costo: e.target.checked }))
                      }
                    />
                    <span>Actualizar precio de compra del producto con este costo</span>
                  </label>

                  <div className="input-group">
                    <label>Observaciones / No. de remisión (opcional)</label>
                    <input
                      type="text"
                      placeholder="Ej. Factura proveedor #4582"
                      value={formCompra.observaciones}
                      onChange={(e) =>
                        setFormCompra((prev) => ({ ...prev, observaciones: e.target.value }))
                      }
                    />
                  </div>

                  <div className="bizly-compra-total-box">
                    <span>Total de la compra</span>
                    <strong>$ {totalEstimadoCompra.toLocaleString()}</strong>
                  </div>

                  <button
                    type="submit"
                    className="btn-primary bizly-compra-submit"
                    disabled={guardandoCompra || proveedoresActivos.length === 0 || productos.length === 0}
                  >
                    {guardandoCompra ? 'Registrando entrada...' : '✓ Registrar Compra y Sumar Stock'}
                  </button>

                  {proveedoresActivos.length === 0 && (
                    <p className="bizly-compra-hint">
                      Primero crea al menos un proveedor activo para registrar compras.
                    </p>
                  )}
                </form>
              </div>

              {/* Historial de compras */}
              <div className="bizly-compras-history-card">
                <div className="bizly-compras-history-header">
                  <h3>Historial de Compras y Entradas</h3>
                  <span>{compras.length} registros</span>
                </div>

                {compras.length === 0 ? (
                  <div className="bizly-empty-state bizly-empty-compact">
                    <div className="bizly-empty-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 2.8 3.5 7.4v9.2L12 21.2l8.5-4.6V7.4L12 2.8Z" />
                        <path d="M3.5 7.4 12 12l8.5-4.6" />
                        <path d="M12 12v9.2" />
                      </svg>
                    </div>
                    <h3 className="bizly-empty-title">Aún no hay compras registradas</h3>
                    <p className="bizly-empty-desc">
                      Usa el formulario de la izquierda para ingresar mercancía de tus proveedores y verás el historial aquí.
                    </p>
                  </div>
                ) : (
                  <div className="bizly-compras-table-wrap">
                    <table className="bizly-compras-table">
                      <thead>
                        <tr>
                          <th>Fecha</th>
                          <th>Proveedor</th>
                          <th>Producto</th>
                          <th>Cant.</th>
                          <th>Costo Unit.</th>
                          <th>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {compras.map((c) => (
                          <tr key={c.id}>
                            <td className="bizly-col-date">
                              {c.fecha ? new Date(c.fecha).toLocaleDateString() : '—'}
                            </td>
                            <td>
                              <strong>{c.proveedor_nombre || 'Proveedor'}</strong>
                              {c.observaciones && (
                                <span className="bizly-col-sub">{c.observaciones}</span>
                              )}
                            </td>
                            <td>
                              <strong>{c.producto_nombre || 'Producto'}</strong>
                              {c.producto_codigo && (
                                <span className="bizly-col-sub">{c.producto_codigo}</span>
                              )}
                            </td>
                            <td>
                              <span className="bizly-qty-pill">+{c.cantidad}</span>
                            </td>
                            <td>$ {Number(c.costo_unitario || 0).toLocaleString()}</td>
                            <td className="bizly-col-total">
                              $ {Number(c.total || 0).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </main>

      {/* MODAL CREAR / EDITAR PROVEEDOR */}
      {modalAbierto && (
        <div className="modal-overlay" onClick={() => setModalAbierto(false)}>
          <div className="modal-content bizly-prov-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{formProveedor.id ? 'Editar proveedor' : 'Nuevo proveedor'}</h2>
              <button type="button" className="close-btn" onClick={() => setModalAbierto(false)}>
                ✕
              </button>
            </div>

            <form className="modal-body" onSubmit={guardarProveedor}>
              {errorModal && (
                <div className="bizly-prov-banner is-error" role="alert">
                  <span>⚠</span>
                  <span>{errorModal}</span>
                </div>
              )}

              <div className="input-group">
                <label>Nombre / Razón social <span>*</span></label>
                <input
                  type="text"
                  placeholder="Ej. Distribuidora Central S.A.S."
                  value={formProveedor.nombre}
                  onChange={(e) => setFormProveedor((prev) => ({ ...prev, nombre: e.target.value }))}
                  required
                />
              </div>

              <div className="input-group">
                <label>Persona de contacto</label>
                <input
                  type="text"
                  placeholder="Ej. Laura Gómez"
                  value={formProveedor.contacto}
                  onChange={(e) => setFormProveedor((prev) => ({ ...prev, contacto: e.target.value }))}
                />
              </div>

              <div className="input-row">
                <div className="input-group">
                  <label>Teléfono</label>
                  <input
                    type="text"
                    placeholder="Ej. 3001234567"
                    value={formProveedor.telefono}
                    onChange={(e) => setFormProveedor((prev) => ({ ...prev, telefono: e.target.value }))}
                  />
                </div>
                <div className="input-group">
                  <label>Correo electrónico</label>
                  <input
                    type="email"
                    placeholder="ventas@proveedor.com"
                    value={formProveedor.email}
                    onChange={(e) => setFormProveedor((prev) => ({ ...prev, email: e.target.value }))}
                  />
                </div>
              </div>

              <div className="input-group">
                <label>Dirección</label>
                <input
                  type="text"
                  placeholder="Ej. Calle 45 #12-30, Bodega 4"
                  value={formProveedor.direccion}
                  onChange={(e) => setFormProveedor((prev) => ({ ...prev, direccion: e.target.value }))}
                />
              </div>

              <div className="modal-footer" style={{ borderTop: 'none', padding: '12px 0 0' }}>
                <button type="button" className="btn-secondary" onClick={() => setModalAbierto(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary" disabled={guardandoProv}>
                  {guardandoProv ? 'Guardando...' : 'Guardar proveedor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Proveedores;
