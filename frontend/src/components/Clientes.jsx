// src/components/Clientes.jsx
import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import UserHeaderChip from './UserHeaderChip';
import { API_URL } from '../config/api';
import '../styles_components/Dashboard.css';
import '../styles_components/ventas.css';
import '../styles_components/Inventario.css';
import '../styles_components/Clientes.css';

const CLIENTE_VACIO = {
  id: null,
  nombre: '',
  apellido: '',
  documento: '',
  tipo_documento: 'CC',
  telefono: '',
  email: ''
};

function Clientes() {
  const { usuario } = useContext(AuthContext) || {};
  const [modalAbierto, setModalAbierto] = useState(false);
  const [clientes, setClientes] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [soloConSaldo, setSoloConSaldo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [verInactivos, setVerInactivos] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState(null);
  const [errorFormCliente, setErrorFormCliente] = useState('');

  // Datos del formulario de cliente
  const [form, setForm] = useState(CLIENTE_VACIO);
  const editando = Boolean(form.id);

  // Estado del Modal de Abonos / Cuentas por Cobrar
  const [clienteAbono, setClienteAbono] = useState(null);
  const [cargandoCreditos, setCargandoCreditos] = useState(false);
  const [creditosData, setCreditosData] = useState({
    saldo_total_pendiente: 0,
    ventas_credito: [],
    abonos: [],
  });
  const [abonoForm, setAbonoForm] = useState({
    id_venta: '',
    monto: '',
    metodo_pago: 'efectivo',
    observaciones: '',
  });
  const [guardandoAbono, setGuardandoAbono] = useState(false);
  const [feedbackAbono, setFeedbackAbono] = useState(null);

  const mostrarBanner = (tipo, texto) => {
    setFeedbackBanner({ tipo, texto });
    setTimeout(() => {
      setFeedbackBanner((actual) => (actual?.texto === texto ? null : actual));
    }, 4500);
  };

  const obtenerClientes = async () => {
    const token = localStorage.getItem('token');
    const parametro = verInactivos ? '?activo=0' : '?activo=1';

    try {
      const res = await fetch(`${API_URL}/api/clientes${parametro}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        }
      });
      
      if (!res.ok) throw new Error(`Error HTTP: ${res.status}`);
      
      const data = await res.json();
      setClientes(Array.isArray(data) ? data : data.clientes || []);
    } catch (err) {
      console.error("Error al cargar clientes:", err);
      setClientes([]);
    }
  };

  useEffect(() => {
    setLoading(true);
    if (verInactivos) setSoloConSaldo(false);
    obtenerClientes().finally(() => setLoading(false));
  }, [verInactivos]);

  const clientesConDeuda = Array.isArray(clientes)
    ? clientes.filter((c) => Number(c.saldo_pendiente || 0) > 0)
    : [];
  const totalPorCobrar = clientesConDeuda.reduce(
    (acc, c) => acc + Number(c.saldo_pendiente || 0),
    0
  );

  const clientesFiltrados = Array.isArray(clientes) ? clientes.filter(cliente => {
    if (soloConSaldo && Number(cliente.saldo_pendiente || 0) <= 0) return false;
    const texto = busqueda.toLowerCase();
    return (
      (cliente.nombre && cliente.nombre.toLowerCase().includes(texto)) ||
      (cliente.apellido && cliente.apellido.toLowerCase().includes(texto)) ||
      (cliente.documento && String(cliente.documento).includes(texto)) ||
      (cliente.telefono && String(cliente.telefono).includes(texto)) ||
      (cliente.email && cliente.email.toLowerCase().includes(texto))
    );
  }) : [];

  const abrirModalNuevo = () => {
    setForm(CLIENTE_VACIO);
    setErrorFormCliente('');
    setModalAbierto(true);
  };

  const abrirModalEditar = (cliente) => {
    setForm({
      id: cliente.id || cliente.id_cliente,
      nombre: cliente.nombre || '',
      apellido: cliente.apellido || '',
      documento: cliente.documento || '',
      tipo_documento: cliente.tipo_documento || 'CC',
      telefono: cliente.telefono || '',
      email: cliente.email || ''
    });
    setErrorFormCliente('');
    setModalAbierto(true);
  };

  const actualizarCampo = (campo, valor) => {
    setForm(prev => ({ ...prev, [campo]: valor }));
    setErrorFormCliente('');
  };

  const guardarCliente = async (e) => {
    e.preventDefault();
    setErrorFormCliente('');

    if (!form.nombre.trim()) {
      setErrorFormCliente('El nombre del cliente es obligatorio.');
      return;
    }

    setGuardando(true);
    const token = localStorage.getItem('token');
    const esEdicion = Boolean(form.id);
    const url = esEdicion
      ? `${API_URL}/api/clientes/${form.id}`
      : `${API_URL}/api/clientes`;

    const payload = {
      nombre: form.nombre,
      apellido: form.apellido,
      documento: form.documento,
      tipo_documento: form.tipo_documento,
      telefono: form.telefono,
      email: form.email
    };

    try {
      const response = await fetch(url, {
        method: esEdicion ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        await obtenerClientes();
        setModalAbierto(false);
        setForm(CLIENTE_VACIO);
        mostrarBanner('ok', esEdicion ? 'Cliente actualizado correctamente.' : 'Cliente registrado correctamente.');
      } else {
        const errorData = await response.json().catch(() => ({}));
        setErrorFormCliente(errorData.error || errorData.mensaje || 'No se pudo guardar el cliente.');
      }
    } catch (error) {
      console.error("Error de conexión:", error);
      setErrorFormCliente('No se pudo conectar con el servidor.');
    } finally {
      setGuardando(false);
    }
  };

  const confirmarDesactivacion = async (cliente) => {
    const id = cliente.id || cliente.id_cliente;
    const confirmar = window.confirm(`¿Desactivar a "${cliente.nombre}"? Sus ventas se conservarán.`);
    if (!confirmar) return;

    const token = localStorage.getItem('token');
    try {
      const response = await fetch(`${API_URL}/api/clientes/${id}/desactivar`, {
        method: 'PATCH',
        headers: { 'Authorization': token ? `Bearer ${token}` : '' }
      });

      if (response.ok) {
        await obtenerClientes();
        mostrarBanner('ok', `Cliente "${cliente.nombre}" desactivado.`);
      } else {
        mostrarBanner('error', 'No se pudo desactivar el cliente.');
      }
    } catch (error) {
      console.error("Error de conexión:", error);
      mostrarBanner('error', 'Error de conexión al desactivar el cliente.');
    }
  };

  const reactivarCliente = async (cliente) => {
    const id = cliente.id || cliente.id_cliente;
    if (!window.confirm(`¿Reactivar a "${cliente.nombre}"?`)) return;

    const token = localStorage.getItem('token');
    try {
      const response = await fetch(`${API_URL}/api/clientes/${id}/reactivar`, {
        method: 'PATCH',
        headers: { 'Authorization': token ? `Bearer ${token}` : '' }
      });

      if (response.ok) {
        await obtenerClientes();
        mostrarBanner('ok', `Cliente "${cliente.nombre}" reactivado.`);
      } else {
        mostrarBanner('error', 'No se pudo reactivar el cliente.');
      }
    } catch (error) {
      console.error("Error de conexión:", error);
      mostrarBanner('error', 'Error de conexión al reactivar el cliente.');
    }
  };

  // --- CUENTAS POR COBRAR / ABONOS ---
  const cargarCreditosCliente = async (idCliente) => {
    setCargandoCreditos(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/api/clientes/creditos?id_cliente=${idCliente}`, {
        headers: { 'Authorization': token ? `Bearer ${token}` : '' }
      });
      if (res.ok) {
        const data = await res.json();
        const ventasPendientes = (data.ventas_credito || []).filter((v) => Number(v.saldo_pendiente) > 0);
        setCreditosData({
          saldo_total_pendiente: Number(data.saldo_total_pendiente || 0),
          ventas_credito: data.ventas_credito || [],
          abonos: data.abonos || [],
        });
        setAbonoForm((prev) => ({
          ...prev,
          id_venta: ventasPendientes.length > 0 ? String(ventasPendientes[0].id_venta) : '',
          monto: '',
          observaciones: '',
        }));
      } else {
        setFeedbackAbono({ tipo: 'error', texto: 'No se pudo cargar el estado de cuenta del cliente.' });
      }
    } catch (err) {
      console.error('Error al cargar créditos:', err);
      setFeedbackAbono({ tipo: 'error', texto: 'Error de conexión al consultar créditos.' });
    } finally {
      setCargandoCreditos(false);
    }
  };

  const abrirModalAbono = (cliente) => {
    const id = cliente.id || cliente.id_cliente;
    setClienteAbono(cliente);
    setFeedbackAbono(null);
    setAbonoForm({ id_venta: '', monto: '', metodo_pago: 'efectivo', observaciones: '' });
    cargarCreditosCliente(id);
  };

  const cerrarModalAbono = () => {
    setClienteAbono(null);
    setFeedbackAbono(null);
  };

  const ventasConSaldoModal = creditosData.ventas_credito.filter((v) => Number(v.saldo_pendiente) > 0);
  const ventaSeleccionadaModal = ventasConSaldoModal.find(
    (v) => String(v.id_venta) === String(abonoForm.id_venta)
  );

  const registrarAbono = async (e) => {
    e.preventDefault();
    setFeedbackAbono(null);
    if (!clienteAbono) return;

    const montoNum = Number(abonoForm.monto);
    if (!abonoForm.id_venta) {
      setFeedbackAbono({ tipo: 'error', texto: 'Selecciona la factura a la que deseas abonar.' });
      return;
    }
    if (!Number.isFinite(montoNum) || montoNum <= 0) {
      setFeedbackAbono({ tipo: 'error', texto: 'Ingresa un monto de abono válido mayor a 0.' });
      return;
    }
    if (ventaSeleccionadaModal && montoNum > Number(ventaSeleccionadaModal.saldo_pendiente) + 0.01) {
      setFeedbackAbono({
        tipo: 'error',
        texto: `El abono no puede superar el saldo pendiente de la factura ($ ${Number(ventaSeleccionadaModal.saldo_pendiente).toLocaleString()}).`,
      });
      return;
    }

    setGuardandoAbono(true);
    try {
      const token = localStorage.getItem('token');
      const idClienteActual = clienteAbono.id || clienteAbono.id_cliente;
      const res = await fetch(`${API_URL}/api/clientes/abonos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          id_venta: Number(abonoForm.id_venta),
          id_cliente: Number(idClienteActual),
          monto: montoNum,
          metodo_pago: abonoForm.metodo_pago,
          observaciones: abonoForm.observaciones,
        })
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setFeedbackAbono({ tipo: 'ok', texto: data.mensaje || 'Abono registrado correctamente.' });
        await Promise.all([cargarCreditosCliente(idClienteActual), obtenerClientes()]);
      } else {
        setFeedbackAbono({ tipo: 'error', texto: data.error || 'No se pudo registrar el abono.' });
      }
    } catch (err) {
      console.error('Error registrando abono:', err);
      setFeedbackAbono({ tipo: 'error', texto: 'No se pudo conectar con el servidor.' });
    } finally {
      setGuardandoAbono(false);
    }
  };

  return (
    <div className="admin-container">
      <main className="main-content">
        <div className="bizly-page-container">
          <header className="top-header">
            <div>
              <div className="breadcrumbs">Bizly / Clientes</div>
              <h1>Clientes</h1>
              <p className="subtitle">
                {clientes.length} registrados
                {!verInactivos && totalPorCobrar > 0 && (
                  <span className="bizly-clients-receivable-summary">
                    {' '}· Por cobrar: <strong>$ {totalPorCobrar.toLocaleString()}</strong> ({clientesConDeuda.length})
                  </span>
                )}
              </p>
            </div>
            <div className="header-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setVerInactivos(prev => !prev)}
              >
                {verInactivos ? '← Ver clientes activos' : 'Ver clientes desactivados'}
              </button>
              <button type="button" className="btn-primary" onClick={abrirModalNuevo}>
                + Nuevo cliente
              </button>
              <UserHeaderChip />
            </div>
          </header>

          {feedbackBanner && (
            <div className={`bizly-clients-banner is-${feedbackBanner.tipo}`} role="status">
              <span>{feedbackBanner.tipo === 'ok' ? '✓' : '⚠'}</span>
              <span>{feedbackBanner.texto}</span>
            </div>
          )}

          {/* Buscador + Filtros rápidos de Cartera */}
          <div className="action-bar bizly-clients-toolbar">
            <div className="search-container" style={{ flex: 1 }}>
              <span className="search-icon">🔍</span>
              <input
                type="text"
                placeholder="Buscar por nombre, documento, teléfono o email..."
                className="search-input"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
            </div>

            {!verInactivos && (
              <div className="bizly-clients-filter-pills">
                <button
                  type="button"
                  className={`bizly-clients-pill ${!soloConSaldo ? 'is-active' : ''}`}
                  onClick={() => setSoloConSaldo(false)}
                >
                  Todos ({clientes.length})
                </button>
                <button
                  type="button"
                  className={`bizly-clients-pill ${soloConSaldo ? 'is-active' : ''}`}
                  onClick={() => setSoloConSaldo(true)}
                >
                  Con saldo pendiente ({clientesConDeuda.length})
                </button>
              </div>
            )}
          </div>

          {/* Cuadrícula de Tarjetas de Clientes o Estado Vacío */}
          {loading ? (
            <p style={{ color: 'var(--text-secondary)', padding: '16px 4px' }}>Cargando clientes...</p>
          ) : clientesFiltrados.length === 0 ? (
            <div className="bizly-empty-state">
              <div className="bizly-empty-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <h3 className="bizly-empty-title">
                {verInactivos
                  ? 'No hay clientes desactivados'
                  : soloConSaldo
                    ? 'Ningún cliente tiene saldo pendiente'
                    : busqueda.trim()
                      ? 'Sin coincidencias en tu búsqueda'
                      : 'Aún no tienes clientes registrados'}
              </h3>
              <p className="bizly-empty-desc">
                {verInactivos
                  ? 'Todos tus clientes se encuentran activos actualmente.'
                  : soloConSaldo
                    ? '¡Excelente! Tu cartera de fiados está al día o aún no has registrado ventas a crédito.'
                    : busqueda.trim()
                      ? 'Intenta con otro nombre, documento o correo electrónico.'
                      : 'Registra a tu primer cliente para asociar facturas, consultar historial de compras, gestionar créditos y agilizar devoluciones.'}
              </p>
              <div className="bizly-empty-actions">
                {verInactivos ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setVerInactivos(false)}
                  >
                    ← Ver clientes activos
                  </button>
                ) : soloConSaldo ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setSoloConSaldo(false)}
                  >
                    Ver todos los clientes
                  </button>
                ) : busqueda.trim() ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setBusqueda('')}
                  >
                    Limpiar búsqueda
                  </button>
                ) : (
                  <button
                    type="button"
                    className="bizly-empty-btn-primary"
                    onClick={abrirModalNuevo}
                  >
                    + Registrar primer cliente
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="products-grid">
              {clientesFiltrados.map((cliente) => {
                const iniciales = cliente.nombre ? cliente.nombre.substring(0, 2).toUpperCase() : 'CL';
                const totalCompras = cliente.total_compras || cliente.cantidad_compras || 0;
                const totalGastado = Number(cliente.total_gastado || 0).toLocaleString();
                const saldoPendiente = Number(cliente.saldo_pendiente || 0);

                return (
                  <div className="product-card client-card" key={cliente.id || cliente.id_cliente}>
                    <div className="client-header">
                      <div className="client-avatar">{iniciales}</div>
                      <div className="client-info">
                        <h4>{cliente.nombre} {cliente.apellido || ''}</h4>
                        <span className="client-doc">{cliente.tipo_documento || 'CC'} {cliente.documento || 'Sin doc.'}</span>
                      </div>
                    </div>

                    {saldoPendiente > 0 && (
                      <div className="bizly-client-debt-row">
                        <span className="bizly-client-debt-badge">
                          Saldo pendiente: $ {saldoPendiente.toLocaleString()}
                        </span>
                      </div>
                    )}

                    <div className="client-body">
                      <div className="client-stats">
                        <span>🛍️ {totalCompras} compras</span>
                        <span className="client-spent">$ {totalGastado}</span>
                      </div>
                      <div className="client-contact">
                        <span>📞 {cliente.telefono || 'Sin teléfono'}</span>
                        <span>✉️ {cliente.email || 'Sin correo'}</span>
                      </div>
                    </div>

                    <div className="product-actions bizly-client-actions">
                      {verInactivos ? (
                        <button type="button" className="btn-action" onClick={() => reactivarCliente(cliente)}>
                          ↺ Reactivar
                        </button>
                      ) : (
                        <>
                          {saldoPendiente > 0 && (
                            <button
                              type="button"
                              className="btn-action bizly-btn-abono"
                              onClick={() => abrirModalAbono(cliente)}
                            >
                              💳 Registrar Abono
                            </button>
                          )}
                          <button type="button" className="btn-action" onClick={() => abrirModalEditar(cliente)}>
                            ✎ Editar
                          </button>
                          <button
                            type="button"
                            className="btn-action danger"
                            onClick={() => confirmarDesactivacion(cliente)}
                          >
                            🗑 Desactivar
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* --- VENTANA MODAL (Nuevo / Editar Cliente) --- */}
      {modalAbierto && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ width: '450px' }}>
            <div className="modal-header">
              <h2>{editando ? 'Editar cliente' : 'Nuevo cliente'}</h2>
              <button type="button" className="close-btn" onClick={() => setModalAbierto(false)}>✕</button>
            </div>

            <form className="modal-body" onSubmit={guardarCliente}>
              {errorFormCliente && (
                <div className="bizly-clients-banner is-error" role="alert">
                  <span>⚠</span>
                  <span>{errorFormCliente}</span>
                </div>
              )}

              <div className="input-group">
                <label>Nombre <span>*</span></label>
                <input
                  type="text"
                  placeholder="Ej. Carlos"
                  value={form.nombre}
                  onChange={(e) => actualizarCampo('nombre', e.target.value)}
                  required
                />
              </div>

              <div className="input-group">
                <label>Apellido</label>
                <input
                  type="text"
                  placeholder="Ej. Pérez"
                  value={form.apellido}
                  onChange={(e) => actualizarCampo('apellido', e.target.value)}
                />
              </div>

              <div className="input-row">
                <div className="input-group">
                  <label>Documento</label>
                  <input
                    type="text"
                    placeholder="Ej. 10203040"
                    value={form.documento}
                    onChange={(e) => actualizarCampo('documento', e.target.value)}
                  />
                </div>
                <div className="input-group">
                  <label>Tipo</label>
                  <select
                    value={form.tipo_documento}
                    onChange={(e) => actualizarCampo('tipo_documento', e.target.value)}
                  >
                    <option value="CC">CC</option>
                    <option value="CE">CE</option>
                    <option value="NIT">NIT</option>
                    <option value="Pasaporte">Pasaporte</option>
                  </select>
                </div>
              </div>

              <div className="input-row">
                <div className="input-group">
                  <label>Teléfono</label>
                  <input
                    type="text"
                    placeholder="Ej. 3101234567"
                    value={form.telefono}
                    onChange={(e) => actualizarCampo('telefono', e.target.value)}
                  />
                </div>
                <div className="input-group">
                  <label>Email</label>
                  <input
                    type="email"
                    placeholder="correo@example.com"
                    value={form.email}
                    onChange={(e) => actualizarCampo('email', e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-footer" style={{ borderTop: 'none', padding: '10px 0 0' }}>
                <button type="button" className="btn-secondary" onClick={() => setModalAbierto(false)}>Cancelar</button>
                <button type="submit" className="btn-primary" disabled={guardando}>
                  {guardando ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL DE ABONOS Y CUENTAS POR COBRAR --- */}
      {clienteAbono && (
        <div className="modal-overlay" onClick={cerrarModalAbono}>
          <div className="modal-content bizly-abono-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>Cuenta Corriente / Abonos</h2>
                <p className="bizly-abono-subtitle">
                  {clienteAbono.nombre} {clienteAbono.apellido || ''}
                  {clienteAbono.documento ? ` · ${clienteAbono.documento}` : ''}
                </p>
              </div>
              <button type="button" className="close-btn" onClick={cerrarModalAbono}>✕</button>
            </div>

            <div className="modal-body bizly-abono-body">
              <div className="bizly-abono-balance-card">
                <span>Saldo total pendiente</span>
                <strong>$ {Number(creditosData.saldo_total_pendiente || 0).toLocaleString()}</strong>
              </div>

              {feedbackAbono && (
                <div className={`bizly-clients-banner is-${feedbackAbono.tipo}`} role="status">
                  <span>{feedbackAbono.tipo === 'ok' ? '✓' : '⚠'}</span>
                  <span>{feedbackAbono.texto}</span>
                </div>
              )}

              {cargandoCreditos ? (
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Consultando facturas y abonos...</p>
              ) : (
                <>
                  {ventasConSaldoModal.length > 0 ? (
                    <form className="bizly-abono-form" onSubmit={registrarAbono}>
                      <div className="input-group">
                        <label>Factura a abonar <span>*</span></label>
                        <select
                          value={abonoForm.id_venta}
                          onChange={(e) => setAbonoForm((prev) => ({ ...prev, id_venta: e.target.value }))}
                          required
                        >
                          {ventasConSaldoModal.map((v) => (
                            <option key={v.id_venta} value={v.id_venta}>
                              {v.numero_factura} — Saldo: $ {Number(v.saldo_pendiente).toLocaleString()} (Total: $ {Number(v.total).toLocaleString()})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="input-row">
                        <div className="input-group">
                          <label>Monto del abono ($) <span>*</span></label>
                          <input
                            type="number"
                            min="1"
                            step="100"
                            max={ventaSeleccionadaModal ? Number(ventaSeleccionadaModal.saldo_pendiente) : undefined}
                            placeholder="Ej. 20000"
                            value={abonoForm.monto}
                            onChange={(e) => setAbonoForm((prev) => ({ ...prev, monto: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="input-group">
                          <label>Método de pago</label>
                          <select
                            value={abonoForm.metodo_pago}
                            onChange={(e) => setAbonoForm((prev) => ({ ...prev, metodo_pago: e.target.value }))}
                          >
                            <option value="efectivo">Efectivo</option>
                            <option value="transferencia">Transferencia</option>
                            <option value="nequi">Nequi</option>
                            <option value="daviplata">Daviplata</option>
                            <option value="tarjeta">Tarjeta</option>
                          </select>
                        </div>
                      </div>

                      <div className="input-group">
                        <label>Observaciones (opcional)</label>
                        <input
                          type="text"
                          placeholder="Ej. Abono en efectivo en caja"
                          value={abonoForm.observaciones}
                          onChange={(e) => setAbonoForm((prev) => ({ ...prev, observaciones: e.target.value }))}
                        />
                      </div>

                      <div className="bizly-abono-form-actions">
                        {ventaSeleccionadaModal && (
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() =>
                              setAbonoForm((prev) => ({
                                ...prev,
                                monto: String(Number(ventaSeleccionadaModal.saldo_pendiente)),
                              }))
                            }
                          >
                            Saldar factura ($ {Number(ventaSeleccionadaModal.saldo_pendiente).toLocaleString()})
                          </button>
                        )}
                        <button type="submit" className="btn-primary" disabled={guardandoAbono}>
                          {guardandoAbono ? 'Registrando...' : 'Registrar Abono'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="bizly-abono-paid-note">
                      ✓ Este cliente no tiene facturas pendientes de pago.
                    </div>
                  )}

                  <div className="bizly-abono-history">
                    <h4>Historial de abonos ({creditosData.abonos.length})</h4>
                    {creditosData.abonos.length === 0 ? (
                      <p className="bizly-abono-empty-hist">Aún no se han registrado abonos para este cliente.</p>
                    ) : (
                      <div className="bizly-abono-history-list">
                        {creditosData.abonos.map((abono) => (
                          <div className="bizly-abono-history-item" key={abono.id}>
                            <div>
                              <strong>{abono.numero_factura || `Venta #${abono.id_venta}`}</strong>
                              <span className="bizly-abono-hist-meta">
                                {abono.fecha ? new Date(abono.fecha).toLocaleString() : ''} · {abono.metodo_pago}
                                {abono.observaciones ? ` · ${abono.observaciones}` : ''}
                              </span>
                            </div>
                            <span className="bizly-abono-hist-amount">
                              + $ {Number(abono.monto || 0).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Clientes;