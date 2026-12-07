// src/components/Inventario.jsx
import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import UserHeaderChip from './UserHeaderChip';
import { API_URL } from '../config/api';
import '../styles_components/Inventario.css';

const UNIDADES_ESTANDAR = ['unidad', 'kg', 'litro', 'libra', 'caja', 'hora', 'servicio'];

const requiereControlStock = (item) => {
  const esServicio = String(item?.tipo_item || 'producto').toLowerCase() === 'servicio';
  const manejaStock = item?.maneja_stock === undefined || item?.maneja_stock === null
    ? !esServicio
    : Number(item.maneja_stock) === 1;
  return !esServicio && manejaStock;
};

function Inventario() {
  const { usuario } = useContext(AuthContext);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [idProductoEditando, setIdProductoEditando] = useState(null);

  const [busqueda, setBusqueda] = useState('');
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('Todas');
  const [filtroStock, setFiltroStock] = useState('todos');

  const estadoInicialForm = {
    codigo: '',
    nombre: '',
    tipo_item: 'producto',
    tipo_item_personalizado: '',
    maneja_stock: true,
    id_categoria: '',
    categoria_personalizada: '',
    precio_venta: '',
    precio_compra: '',
    stock_actual: '',
    stock_minimo: 5,
    unidad_medida: 'unidad',
    unidad_medida_personalizada: '',
    tipo_control: 'ESTANDAR',
    numero_serie: '',
    ficha_tecnica: {}
  };

  const [formulario, setFormulario] = useState(estadoInicialForm);

  const categoriasDB = [
    { id: 1, nombre: "Abarrotes / General" },
    { id: 2, nombre: "Lácteos y refrigerados" },
    { id: 3, nombre: "Bebidas" },
    { id: 4, nombre: "Aseo y hogar" },
    { id: 5, nombre: "Cuidado personal" },
    { id: 6, nombre: "Tecnología / Repuestos" }
  ];

  const cargarInventario = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/productos`, {
        headers: { 'Authorization': token ? `Bearer ${token}` : '' }
      });
      if (response.ok) {
        const data = await response.json();
        setProductos(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargarInventario(); }, []);

  const manejarCambio = (e) => {
    const { name, value } = e.target;
    setFormulario((prev) => ({ ...prev, [name]: value }));
  };

  const cambiarTipoItem = (nuevoTipo) => {
    setFormulario((prev) => {
      if (nuevoTipo === 'servicio') {
        return {
          ...prev,
          tipo_item: 'servicio',
          tipo_item_personalizado: '',
          maneja_stock: false,
          stock_actual: '',
          stock_minimo: 0,
          unidad_medida: prev.unidad_medida === 'unidad' ? 'servicio' : prev.unidad_medida,
          tipo_control: 'SERVICIO',
        };
      }
      if (nuevoTipo === 'producto') {
        return {
          ...prev,
          tipo_item: 'producto',
          tipo_item_personalizado: '',
          maneja_stock: true,
          stock_minimo: prev.stock_minimo || 5,
          unidad_medida: prev.unidad_medida === 'servicio' ? 'unidad' : prev.unidad_medida,
          tipo_control: prev.tipo_control === 'SERVICIO' ? 'ESTANDAR' : prev.tipo_control,
        };
      }
      return {
        ...prev,
        tipo_item: 'personalizado',
        tipo_control: prev.tipo_control === 'SERVICIO' ? 'ESTANDAR' : prev.tipo_control,
      };
    });
  };

  const handleFichaTecnicaChange = (campo, valor) => {
    setFormulario(prev => ({
      ...prev,
      ficha_tecnica: { ...prev.ficha_tecnica, [campo]: valor }
    }));
  };

  const abrirModalCrear = () => {
    setIdProductoEditando(null);
    setFormulario(estadoInicialForm);
    setModalAbierto(true);
  };

  const abrirModalEditar = (producto) => {
    setIdProductoEditando(producto.id);

    const tipoGuardado = String(producto.tipo_item || 'producto');
    const esTipoEstandar = ['producto', 'servicio'].includes(tipoGuardado.toLowerCase());

    const tieneCatPersonalizada = Boolean(producto.categoria_personalizada) && !producto.id_categoria;

    const unidadGuardada = producto.unidad_medida || 'unidad';
    const esUnidadEstandar = UNIDADES_ESTANDAR.includes(String(unidadGuardada).toLowerCase());

    const manejaStockGuardado = requiereControlStock(producto);

    setFormulario({
      codigo: producto.codigo || '',
      nombre: producto.nombre || '',
      tipo_item: esTipoEstandar ? tipoGuardado.toLowerCase() : 'personalizado',
      tipo_item_personalizado: esTipoEstandar ? '' : tipoGuardado,
      maneja_stock: manejaStockGuardado,
      id_categoria: tieneCatPersonalizada ? 'otro' : (producto.id_categoria || ''),
      categoria_personalizada: producto.categoria_personalizada || '',
      precio_venta: producto.precio_venta || '',
      precio_compra: producto.precio_compra || '',
      stock_actual: manejaStockGuardado ? (producto.stock_actual ?? '') : '',
      stock_minimo: manejaStockGuardado ? (producto.stock_minimo ?? 5) : 0,
      unidad_medida: esUnidadEstandar ? String(unidadGuardada).toLowerCase() : 'otro',
      unidad_medida_personalizada: esUnidadEstandar ? '' : unidadGuardada,
      tipo_control: producto.tipo_control || 'ESTANDAR',
      numero_serie: producto.numero_serie || '',
      ficha_tecnica: producto.ficha_tecnica || {}
    });
    setModalAbierto(true);
  };

  const guardarProducto = async () => {
    if (!formulario.nombre.trim() || !formulario.codigo.trim() || formulario.precio_venta === '') {
      alert("Por favor, llena los campos obligatorios (nombre, código y precio de venta).");
      return;
    }

    if (formulario.tipo_item === 'personalizado' && !formulario.tipo_item_personalizado.trim()) {
      alert("Por favor, escribe la etiqueta para el tipo de ítem personalizado.");
      return;
    }

    if (!formulario.id_categoria) {
      alert("Por favor, selecciona una categoría o elige 'Otra categoría (Personalizada)'.");
      return;
    }

    if (formulario.id_categoria === 'otro' && !formulario.categoria_personalizada.trim()) {
      alert("Por favor, escribe el nombre de la categoría personalizada.");
      return;
    }

    if (formulario.unidad_medida === 'otro' && !formulario.unidad_medida_personalizada.trim()) {
      alert("Por favor, escribe la unidad de medida personalizada.");
      return;
    }

    const esSinStock = formulario.tipo_item === 'servicio' || !formulario.maneja_stock;

    const payload = {
      ...formulario,
      maneja_stock: esSinStock ? 0 : 1,
      stock_actual: esSinStock ? 0 : (formulario.stock_actual === '' ? 0 : Number(formulario.stock_actual)),
      stock_minimo: esSinStock ? 0 : (formulario.stock_minimo === '' ? 5 : Number(formulario.stock_minimo)),
      categoria_personalizada:
        formulario.id_categoria === 'otro' ? formulario.categoria_personalizada.trim() : null,
      unidad_medida_personalizada:
        formulario.unidad_medida === 'otro' ? formulario.unidad_medida_personalizada.trim() : '',
      created_by: usuario?.id,
    };

    try {
      const token = localStorage.getItem('token');
      const url = idProductoEditando
        ? `${API_URL}/api/productos/${idProductoEditando}`
        : `${API_URL}/api/productos`;
      const response = await fetch(url, {
        method: idProductoEditando ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        alert(idProductoEditando ? "Actualizado exitosamente" : "Guardado exitosamente");
        setModalAbierto(false);
        cargarInventario();
      } else {
        const err = await response.json().catch(() => ({}));
        alert(`Error: ${err.error || err.mensaje}`);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const desactivarProducto = async (producto) => {
    if (!window.confirm(`¿Desactivar "${producto.nombre}"?`)) return;
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/productos/${producto.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': token ? `Bearer ${token}` : '' }
      });
      if (response.ok) cargarInventario();
    } catch (error) { console.error(error); }
  };

  // Categorías personalizadas presentes en los productos para el filtro superior
  const categoriasPersonalizadasUnicas = Array.from(
    new Set(
      productos
        .map((p) => p.categoria_personalizada)
        .filter((cat) => typeof cat === 'string' && cat.trim() !== '')
    )
  );

  const productosFiltrados = productos.filter(producto => {
    const textoMatch = (producto.nombre?.toLowerCase().includes(busqueda.toLowerCase())) ||
                       (producto.codigo?.toLowerCase().includes(busqueda.toLowerCase())) ||
                       (producto.tipo_item?.toLowerCase().includes(busqueda.toLowerCase()));

    let categoriaMatch = true;
    if (categoriaSeleccionada !== 'Todas') {
      if (categoriaSeleccionada.startsWith('custom:')) {
        const nombreCustom = categoriaSeleccionada.slice(7);
        categoriaMatch = producto.categoria_personalizada === nombreCustom;
      } else {
        categoriaMatch = String(producto.id_categoria) === String(categoriaSeleccionada);
      }
    }

    const stockMatch =
      filtroStock === 'bajo'
        ? requiereControlStock(producto) && Number(producto.stock_actual) <= Number(producto.stock_minimo || 5)
        : filtroStock === 'servicios'
          ? !requiereControlStock(producto)
          : true;

    return textoMatch && categoriaMatch && stockMatch;
  });

  // Excluye servicios / ítems sin stock físico de las alertas de stock bajo
  const stockBajoCount = productos.filter(
    (p) => requiereControlStock(p) && Number(p.stock_actual) <= Number(p.stock_minimo || 5)
  ).length;

  const valorInventario = productos.reduce((acc, p) => {
    if (!requiereControlStock(p)) return acc;
    return acc + Number(p.precio_venta || 0) * Math.max(Number(p.stock_actual || 0), 0);
  }, 0);

  const serviciosPersonalizadosCount = productos.filter((p) => {
    const tipo = String(p.tipo_item || 'producto').trim().toLowerCase();
    return tipo !== 'producto' || !requiereControlStock(p);
  }).length;

  const esSinControlStockForm = formulario.tipo_item === 'servicio' || !formulario.maneja_stock;

  return (
    <div className="admin-container">
      <main className="main-content">
        <div className="bizly-page-container">
          <header className="top-header">
            <div>
              <div className="breadcrumbs">Bizly / Inventario</div>
              <h1>Inventario y Servicios</h1>
              <p className="subtitle">{productos.length} ítems · {stockBajoCount} con stock bajo</p>
            </div>
            <div className="header-actions">
              <button type="button" className="btn-secondary">⭳ Importar CSV</button>
              <button type="button" className="btn-primary" onClick={abrirModalCrear}>+ Nuevo ítem</button>
              <UserHeaderChip />
            </div>
          </header>

          {/* Fila superior compacta de 4 mini-tarjetas KPI */}
          <div className="bizly-inv-kpi-grid">
            <article className="bizly-inv-kpi-card">
              <span className="bizly-inv-kpi-label">Total en catálogo</span>
              <p className="bizly-inv-kpi-value">{cargando ? '...' : productos.length}</p>
              <span className="bizly-inv-kpi-sub">Productos y servicios activos</span>
            </article>

            <article className="bizly-inv-kpi-card">
              <span className="bizly-inv-kpi-label">Valor del inventario</span>
              <p className="bizly-inv-kpi-value">
                $ {cargando ? '...' : Math.round(valorInventario).toLocaleString('es-CO')}
              </p>
              <span className="bizly-inv-kpi-sub">Precio de venta × stock físico</span>
            </article>

            <article
              className={`bizly-inv-kpi-card bizly-inv-kpi-clickable ${stockBajoCount > 0 ? 'bizly-inv-kpi-warn' : ''}`}
              onClick={() => setFiltroStock(filtroStock === 'bajo' ? 'todos' : 'bajo')}
              title="Filtrar productos con stock bajo"
            >
              <span className="bizly-inv-kpi-label">Alertas de stock bajo</span>
              <p className="bizly-inv-kpi-value">{cargando ? '...' : stockBajoCount}</p>
              <span className="bizly-inv-kpi-sub">
                {stockBajoCount > 0 ? 'Clic para filtrar críticos' : 'Todo en niveles óptimos'}
              </span>
            </article>

            <article
              className="bizly-inv-kpi-card bizly-inv-kpi-clickable"
              onClick={() => setFiltroStock(filtroStock === 'servicios' ? 'todos' : 'servicios')}
              title="Filtrar servicios y personalizados"
            >
              <span className="bizly-inv-kpi-label">Servicios / Personalizados</span>
              <p className="bizly-inv-kpi-value">
                {cargando ? '...' : serviciosPersonalizadosCount}
              </p>
              <span className="bizly-inv-kpi-sub">Ítems activos sin límite físico</span>
            </article>
          </div>

          {stockBajoCount > 0 && (
            <div className="alert-warning" onClick={() => setFiltroStock(filtroStock === 'bajo' ? 'todos' : 'bajo')} style={{ cursor: 'pointer' }}>
              ⚠️ {stockBajoCount} producto(s) con stock bajo o agotado.
            </div>
          )}

          <div className="action-bar">
            <div className="search-container">
              <span className="search-icon">🔍</span>
              <input type="text" placeholder="Buscar por nombre, tipo o SKU..." className="search-input" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            </div>
            <select className="filter-select" value={categoriaSeleccionada} onChange={(e) => setCategoriaSeleccionada(e.target.value)}>
              <option value="Todas">Todas las categorías</option>
              {categoriasDB.map((cat) => <option key={cat.id} value={cat.id}>{cat.nombre}</option>)}
              {categoriasPersonalizadasUnicas.map((catCustom) => (
                <option key={`custom:${catCustom}`} value={`custom:${catCustom}`}>
                  {catCustom} (Personalizada)
                </option>
              ))}
            </select>
            <select className="filter-select" value={filtroStock} onChange={(e) => setFiltroStock(e.target.value)}>
              <option value="todos">Todos los ítems</option>
              <option value="bajo">Stock bajo</option>
              <option value="servicios">Servicios / Sin stock</option>
            </select>
          </div>

          {cargando ? (
            <p style={{ color: 'var(--text-secondary)', padding: '16px 4px' }}>Cargando catálogo...</p>
          ) : productosFiltrados.length === 0 ? (
            <div className="bizly-empty-state">
              <div className="bizly-empty-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2.8 3.5 7.4v9.2L12 21.2l8.5-4.6V7.4L12 2.8Z" />
                  <path d="M3.5 7.4 12 12l8.5-4.6" />
                  <path d="M12 12v9.2" />
                </svg>
              </div>
              <h3 className="bizly-empty-title">
                {productos.length === 0
                  ? 'Tu catálogo está listo para empezar'
                  : 'No hay ítems que coincidan con tu búsqueda'}
              </h3>
              <p className="bizly-empty-desc">
                {productos.length === 0
                  ? 'Agrega tus primeros productos físicos, servicios o ítems personalizados para comenzar a vender desde el Punto de Venta.'
                  : 'Prueba ajustando el texto de búsqueda o restableciendo los filtros de categoría y stock.'}
              </p>
              <div className="bizly-empty-actions">
                {productos.length === 0 ? (
                  <>
                    <button
                      type="button"
                      className="bizly-empty-btn-primary"
                      onClick={abrirModalCrear}
                    >
                      + Crear primer ítem
                    </button>
                    <button type="button" className="btn-secondary">
                      ⭳ Importar CSV
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="bizly-empty-btn-primary"
                      onClick={() => {
                        setBusqueda('');
                        setCategoriaSeleccionada('Todas');
                        setFiltroStock('todos');
                      }}
                    >
                      Limpiar filtros
                    </button>
                    <button type="button" className="btn-secondary" onClick={abrirModalCrear}>
                      + Nuevo ítem
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="products-grid">
              {productosFiltrados.map((producto) => {
                const conControlStock = requiereControlStock(producto);
                const esServicio = String(producto.tipo_item || '').toLowerCase() === 'servicio';

                return (
                  <div className="product-card" key={producto.id}>
                    <div className="product-image-placeholder">
                      {esServicio ? '🛠️' : '📦'}
                      <span className={`badge-tipo badge-${producto.tipo_control?.toLowerCase() || 'estandar'}`}>
                        {producto.tipo_control || 'ESTANDAR'}
                      </span>
                    </div>
                    <div className="product-info">
                      <h4>{producto.nombre}</h4>
                      <span className="sku">Código: {producto.codigo}</span>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                        <span className={`bizly-inv-badge-item ${esServicio ? 'bizly-inv-badge-servicio' : ''}`}>
                          {producto.tipo_item || 'producto'}
                        </span>
                        <span className="category-tag">
                          {producto.categoria_personalizada || producto.categoria || `Cat: ${producto.id_categoria}`}
                        </span>
                      </div>
                      <div className="product-price-row">
                        <span className="price">$ {Number(producto.precio_venta).toLocaleString()}</span>
                        {conControlStock ? (
                          <span className={`stock ${Number(producto.stock_actual) <= Number(producto.stock_minimo || 5) ? 'low-stock' : ''}`}>
                            {producto.stock_actual} {producto.unidad_medida}
                          </span>
                        ) : (
                          <span className="bizly-inv-stock-na">
                            N/A · {producto.unidad_medida || 'servicio'}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="product-actions">
                      <button className="btn-action" onClick={() => abrirModalEditar(producto)}>✎ Editar</button>
                      <button className="btn-action danger" onClick={() => desactivarProducto(producto)}>🗑 Eliminar</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {modalAbierto && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="modal-header">
              <h2>{idProductoEditando ? 'Editar ítem' : 'Nuevo producto o servicio'}</h2>
              <button className="close-btn" onClick={() => setModalAbierto(false)}>✕</button>
            </div>

            <div className="modal-body">
              {/* Selector de Tipo de Ítem: Producto / Servicio / Personalizado */}
              <div className="input-group" style={{ marginBottom: '14px' }}>
                <label>Tipo de ítem <span>*</span></label>
                <div className="bizly-inv-type-group">
                  <button
                    type="button"
                    className={`bizly-inv-type-btn ${formulario.tipo_item === 'producto' ? 'bizly-inv-type-btn-active' : ''}`}
                    onClick={() => cambiarTipoItem('producto')}
                  >
                    📦 Producto
                  </button>
                  <button
                    type="button"
                    className={`bizly-inv-type-btn ${formulario.tipo_item === 'servicio' ? 'bizly-inv-type-btn-active' : ''}`}
                    onClick={() => cambiarTipoItem('servicio')}
                  >
                    🛠️ Servicio
                  </button>
                  <button
                    type="button"
                    className={`bizly-inv-type-btn ${formulario.tipo_item === 'personalizado' ? 'bizly-inv-type-btn-active' : ''}`}
                    onClick={() => cambiarTipoItem('personalizado')}
                  >
                    ✨ Personalizado
                  </button>
                </div>

                {formulario.tipo_item === 'personalizado' && (
                  <div style={{ marginTop: '10px' }}>
                    <label>Etiqueta personalizada del ítem <span>*</span></label>
                    <input
                      type="text"
                      name="tipo_item_personalizado"
                      value={formulario.tipo_item_personalizado}
                      onChange={manejarCambio}
                      placeholder="Ej. Membresía, Combo, Suscripción, Alquiler..."
                      maxLength={80}
                      required
                    />
                    <label className="bizly-inv-checkbox-row">
                      <input
                        type="checkbox"
                        checked={!formulario.maneja_stock}
                        onChange={(e) =>
                          setFormulario((prev) => ({
                            ...prev,
                            maneja_stock: !e.target.checked,
                            stock_actual: e.target.checked ? '' : prev.stock_actual,
                            stock_minimo: e.target.checked ? 0 : (prev.stock_minimo || 5),
                          }))
                        }
                      />
                      <span>Sin control de stock físico (N/A, no genera alertas de stock bajo)</span>
                    </label>
                  </div>
                )}

                {formulario.tipo_item === 'servicio' && (
                  <div className="bizly-inv-service-note">
                    Los servicios se marcan automáticamente como <strong>N/A (sin control de inventario)</strong> para no bloquear ventas ni generar alertas falsas de stock bajo.
                  </div>
                )}
              </div>

              <div className="input-row">
                <div className="input-group">
                  <label>Nombre del ítem <span>*</span></label>
                  <input type="text" name="nombre" value={formulario.nombre} onChange={manejarCambio} placeholder={formulario.tipo_item === 'servicio' ? 'Ej. Mantenimiento Preventivo PC' : 'Ej. Moto Eléctrica / Yogurt Fresa'} required />
                </div>
                <div className="input-group">
                  <label>SKU / Código de barras <span>*</span></label>
                  <input
                    type="text"
                    name="codigo"
                    value={formulario.codigo}
                    onChange={manejarCambio}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                      }
                    }}
                    placeholder={formulario.tipo_item === 'servicio' ? 'Ej. SRV-001' : 'Escanea o escribe (Ej. 77012345)'}
                    required
                  />
                </div>
              </div>

              <div className="input-row">
                <div className="input-group">
                  <label>Categoría <span>*</span></label>
                  <select name="id_categoria" value={formulario.id_categoria} onChange={manejarCambio} required>
                    <option value="">Seleccione una categoría...</option>
                    {categoriasDB.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                    <option value="otro">+ Otra categoría (Personalizada)</option>
                  </select>
                </div>
                <div className="input-group">
                  <label>Unidad de medida</label>
                  <select name="unidad_medida" value={formulario.unidad_medida} onChange={manejarCambio}>
                    <option value="unidad">Unidad (und.)</option>
                    <option value="kg">Kilogramo (kg)</option>
                    <option value="litro">Litro (L)</option>
                    <option value="libra">Libra (lb)</option>
                    <option value="caja">Caja</option>
                    <option value="hora">Hora (hr)</option>
                    <option value="servicio">Servicio</option>
                    <option value="otro">+ Otra unidad (Personalizada)</option>
                  </select>
                </div>
              </div>

              {(formulario.id_categoria === 'otro' || formulario.unidad_medida === 'otro') && (
                <div className="input-row">
                  {formulario.id_categoria === 'otro' && (
                    <div className="input-group">
                      <label>Nombre de categoría personalizada <span>*</span></label>
                      <input
                        type="text"
                        name="categoria_personalizada"
                        value={formulario.categoria_personalizada}
                        onChange={manejarCambio}
                        placeholder="Ej. Soporte Técnico, Estética, Cursos..."
                        maxLength={100}
                        required
                      />
                    </div>
                  )}
                  {formulario.unidad_medida === 'otro' && (
                    <div className="input-group">
                      <label>Unidad de medida personalizada <span>*</span></label>
                      <input
                        type="text"
                        name="unidad_medida_personalizada"
                        value={formulario.unidad_medida_personalizada}
                        onChange={manejarCambio}
                        placeholder="Ej. sesión, paquete, m², mes..."
                        maxLength={50}
                        required
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="input-row">
                <div className="input-group">
                  <label>Precio de venta ($) <span>*</span></label>
                  <input type="number" step="0.01" name="precio_venta" value={formulario.precio_venta} onChange={manejarCambio} placeholder="0" required />
                </div>
                <div className="input-group">
                  <label>
                    {esSinControlStockForm ? 'Stock físico (N/A · Opcional)' : <>Stock inicial <span>*</span></>}
                  </label>
                  <input
                    type="number"
                    name="stock_actual"
                    value={esSinControlStockForm ? '' : formulario.stock_actual}
                    onChange={manejarCambio}
                    placeholder={esSinControlStockForm ? 'N/A — Sin control de inventario' : '0'}
                    disabled={esSinControlStockForm}
                    required={!esSinControlStockForm}
                  />
                </div>
              </div>

              {/* Clasificación Operativa (solo aplica si no es servicio puro) */}
              {!esSinControlStockForm && (
                <div className="input-group" style={{ marginTop: '15px' }}>
                  <label>Clasificación Operativa (Trazabilidad) <span>*</span></label>
                  <select name="tipo_control" value={formulario.tipo_control} onChange={manejarCambio}>
                    <option value="ESTANDAR">📦 Estándar (Sin requisitos especiales)</option>
                    <option value="SERIALIZADO">🛵 Serializado (Motos, Tecnología, Maquinaria, Repuestos)</option>
                    <option value="LOTE_PERECEDERO">🥛 Lote Perecedero (Lácteos, Alimentos, Refrigerados)</option>
                    <option value="GRANEL">🌾 Granel / Presentación (Arroz, Granos, Azúcar)</option>
                  </select>
                </div>
              )}

              {/* Ficha Técnica Dinámica - Serializado */}
              {!esSinControlStockForm && formulario.tipo_control === 'SERIALIZADO' && (
                <div className="ficha-tecnica-box" style={{ backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', padding: '15px', borderRadius: '8px', marginTop: '15px' }}>
                  <h4 style={{ color: '#475569', fontSize: '13px', marginBottom: '15px' }}>
                    🛵 Ficha Técnica: Producto Serializado / Vehículo / Maquinaria
                  </h4>

                  <div className="input-row">
                    <div className="input-group">
                      <label>Marca <span>*</span></label>
                      <input type="text" value={formulario.ficha_tecnica?.marca || ''} onChange={(e) => handleFichaTecnicaChange('marca', e.target.value)} placeholder="Ej. Auteco, Caterpillar, Sony" />
                    </div>
                    <div className="input-group">
                      <label>Modelo / Referencia</label>
                      <input type="text" value={formulario.ficha_tecnica?.modelo || ''} onChange={(e) => handleFichaTecnicaChange('modelo', e.target.value)} placeholder="Ej. E-City 2026 / PC200" />
                    </div>
                  </div>

                  <div className="input-row">
                    <div className="input-group">
                      <label>Número de Serie / Placa / Chasis</label>
                      <input type="text" name="numero_serie" value={formulario.numero_serie} onChange={manejarCambio} placeholder="Ej. SERIE-847294 o PLACA-X" />
                    </div>
                    <div className="input-group">
                      <label>Tipo de motorización</label>
                      <select value={formulario.ficha_tecnica?.tipo_motorizacion || ''} onChange={(e) => handleFichaTecnicaChange('tipo_motorizacion', e.target.value)}>
                        <option value="">Seleccionar...</option>
                        <option value="Eléctrico">Eléctrico</option>
                        <option value="Combustión">Combustión</option>
                        <option value="Híbrido">Híbrido</option>
                        <option value="No aplica">No aplica</option>
                      </select>
                    </div>
                  </div>

                  <div className="input-row">
                    <div className="input-group">
                      <label>Potencia (Watts / HP)</label>
                      <input type="text" value={formulario.ficha_tecnica?.potencia || ''} onChange={(e) => handleFichaTecnicaChange('potencia', e.target.value)} placeholder="Ej. 3000" />
                    </div>
                    <div className="input-group">
                      <label>Compatibilidad (separar por comas)</label>
                      <input type="text" value={Array.isArray(formulario.ficha_tecnica?.compatibilidad) ? formulario.ficha_tecnica.compatibilidad.join(', ') : (formulario.ficha_tecnica?.compatibilidad || '')} onChange={(e) => handleFichaTecnicaChange('compatibilidad', e.target.value.split(',').map(s => s.trim()))} placeholder="Ej. CAT 320D, Komatsu PC200" />
                    </div>
                  </div>
                </div>
              )}

              {/* Ficha Técnica Dinámica - Lote Perecedero */}
              {!esSinControlStockForm && formulario.tipo_control === 'LOTE_PERECEDERO' && (
                <div className="ficha-tecnica-box" style={{ backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', padding: '15px', borderRadius: '8px', marginTop: '15px' }}>
                  <h4 style={{ color: '#475569', fontSize: '13px', marginBottom: '15px' }}>🥛 Ficha Técnica: Alimento / Lácteo Perecedero</h4>
                  <div className="input-row">
                    <div className="input-group">
                      <label>Temperatura de conservación</label>
                      <input type="text" value={formulario.ficha_tecnica?.temperatura || ''} onChange={(e) => handleFichaTecnicaChange('temperatura', e.target.value)} placeholder="Ej. 2C-6C" />
                    </div>
                    <div className="input-group">
                      <label>Contenido Neto</label>
                      <input type="text" value={formulario.ficha_tecnica?.contenido_neto || ''} onChange={(e) => handleFichaTecnicaChange('contenido_neto', e.target.value)} placeholder="Ej. 900 g, 1 L, 250 ml" />
                    </div>
                  </div>
                  <div className="input-row">
                    <div className="input-group">
                      <label>Sabor / Variedad</label>
                      <input type="text" value={formulario.ficha_tecnica?.sabor || ''} onChange={(e) => handleFichaTecnicaChange('sabor', e.target.value)} placeholder="Ej. Fresa, Melocotón, Natural" />
                    </div>
                  </div>
                </div>
              )}

              {/* Ficha Técnica Dinámica - Granel */}
              {!esSinControlStockForm && formulario.tipo_control === 'GRANEL' && (
                <div className="ficha-tecnica-box" style={{ backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', padding: '15px', borderRadius: '8px', marginTop: '15px' }}>
                  <h4 style={{ color: '#475569', fontSize: '13px', marginBottom: '15px' }}>🌾 Ficha Técnica: Producto a Granel / Granos</h4>
                  <div className="input-row">
                    <div className="input-group">
                      <label>Tipo de grano</label>
                      <input type="text" value={formulario.ficha_tecnica?.tipo_grano || ''} onChange={(e) => handleFichaTecnicaChange('tipo_grano', e.target.value)} placeholder="Ej. largo, redondo" />
                    </div>
                    <div className="input-group">
                      <label>Presentación comercial / Peso</label>
                      <input type="text" value={formulario.ficha_tecnica?.presentacion || ''} onChange={(e) => handleFichaTecnicaChange('presentacion', e.target.value)} placeholder="Ej. 1_libra, 500g" />
                    </div>
                  </div>
                </div>
              )}

            </div>

            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setModalAbierto(false)}>Cancelar</button>
              <button className="btn-primary" onClick={guardarProducto}>
                {idProductoEditando ? 'Actualizar cambios' : 'Guardar ítem'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Inventario;