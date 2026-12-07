// src/components/Landing.jsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
import ThemeToggleButton from './ThemeToggleButton';
import logoBizly from '../assets/logo-bizly.png';
import '../styles_components/Landing.css';

const PASOS = [
  {
    numero: '01',
    titulo: 'Crea tu espacio de trabajo',
    descripcion:
      'Regístrate en segundos, define el nombre de tu empresa y accede de inmediato a tu propio entorno de operación.',
  },
  {
    numero: '02',
    titulo: 'Configura tu negocio y catálogo',
    descripcion:
      'Registra productos físicos con control de inventario, servicios sin stock o ítems personalizados con tus propias categorías y unidades.',
  },
  {
    numero: '03',
    titulo: 'Controla ventas, devoluciones y reportes en tiempo real',
    descripcion:
      'Factura desde caja, recibe alertas automáticas de stock bajo y exporta informes claros de ventas y devoluciones cuando lo necesites.',
  },
];

const RUBROS = [
  {
    id: 'minorista',
    titulo: 'Comercio minorista',
    detalle: 'Tiendas, minimercados y abarrotes con rotación diaria y control de mínimos.',
    etiqueta: 'Control de stock',
  },
  {
    id: 'ferreterias',
    titulo: 'Ferreterías',
    detalle: 'Herramientas, repuestos y materiales organizados por código, unidad y proveedor.',
    etiqueta: 'Catálogo técnico',
  },
  {
    id: 'boutiques',
    titulo: 'Boutiques',
    detalle: 'Ropa, calzado y accesorios con historial de clientes y gestión ágil de cambios.',
    etiqueta: 'Clientes y cambios',
  },
  {
    id: 'servicios',
    titulo: 'Servicios profesionales',
    detalle: 'Soporte técnico, asesorías, estética o talleres sin bloqueos por inventario físico.',
    etiqueta: 'Stock N/A',
  },
  {
    id: 'personalizados',
    titulo: 'Negocios personalizados',
    detalle: 'Define tu propia categoría de negocio, etiquetas de ítems y unidades a tu medida.',
    etiqueta: '100% adaptable',
  },
];

const PREGUNTAS_FAQ = [
  {
    id: 'faq-catalogo',
    pregunta: '¿Puedo gestionar tanto productos físicos como servicios en Bizly?',
    respuesta:
      'Sí. Al crear cada ítem en el módulo de Inventario puedes elegir entre Producto, Servicio o Personalizado. Los servicios se marcan automáticamente sin control de stock físico (N/A) para que puedas venderlos sin bloqueos ni alertas falsas de inventario bajo.',
  },
  {
    id: 'faq-roles',
    pregunta: '¿Cómo funciona el control de roles para mi equipo?',
    respuesta:
      'Bizly separa los permisos entre Administrador y Vendedor. Los vendedores acceden directamente a Ventas, Clientes, Devoluciones y Mi Cuenta, mientras que el administrador controla además el Dashboard, Inventario, Reportes, Auditoría y Configuración.',
  },
  {
    id: 'faq-devoluciones',
    pregunta: '¿Cómo se manejan las devoluciones y sus informes?',
    respuesta:
      'Cada devolución queda vinculada a su factura original, actualiza el stock (o registra la baja si el producto está dañado) y se consolida en el Informe de Devoluciones dentro de Reportes, con filtros por fecha y motivo, exportación a CSV e impresión limpia.',
  },
  {
    id: 'faq-multitenant',
    pregunta: '¿Los datos de mi negocio permanecen aislados y seguros (acceso multitenant)?',
    respuesta:
      'Sí. Cada cuenta opera con autenticación JWT, personalización independiente de marca y tipo de negocio, y control de acceso validado directamente en el servidor para mantener la información de tu operación protegida.',
  },
];

function Landing() {
  const [faqAbierta, setFaqAbierta] = useState('faq-catalogo');

  const alternarFaq = (id) => {
    setFaqAbierta((prev) => (prev === id ? null : id));
  };

  return (
    <div className="bizly-landing-page">
      {/* A) NAVBAR FIJA */}
      <header className="bizly-landing-header">
        <div className="bizly-landing-inner">
          <nav className="bizly-landing-nav" aria-label="Navegación principal">
            <a href="#inicio" className="bizly-landing-brand">
              <img src={logoBizly} alt="Bizly Logo" className="bizly-landing-brand-logo" />
              <span>Bizly</span>
            </a>

            <div className="bizly-landing-nav-links">
              <a href="#como-funciona" className="bizly-landing-nav-link">Cómo funciona</a>
              <a href="#negocios" className="bizly-landing-nav-link">Negocios</a>
              <a href="#preguntas" className="bizly-landing-nav-link">Preguntas</a>
            </div>

            <div className="bizly-landing-nav-actions">
              <ThemeToggleButton />
              <Link to="/login" className="bizly-landing-btn bizly-landing-btn-ghost">
                Iniciar sesión
              </Link>
              <Link to="/registro" className="bizly-landing-btn bizly-landing-btn-emerald">
                Crear cuenta
              </Link>
            </div>
          </nav>
        </div>
      </header>

      <main>
        {/* B) HERO SECTION */}
        <section id="inicio" className="bizly-landing-hero">
          <div className="bizly-landing-inner">
            <div className="bizly-landing-hero-grid">
              <div className="bizly-landing-hero-content">
                <div className="bizly-landing-badge">
                  <span className="bizly-landing-badge-dot" aria-hidden="true" />
                  Todo lo que tu negocio necesita para crecer con orden
                </div>

                <h1 className="bizly-landing-hero-title">
                  Vende más rápido y controla tu negocio{' '}
                  <span className="bizly-landing-hero-highlight">sin complicaciones</span>
                </h1>

                <p className="bizly-landing-hero-subtitle">
                  Reúne tu punto de venta, catálogo de productos y servicios, clientes,
                  devoluciones y reportes claros en un panel limpio que tu equipo domina desde el primer día.
                </p>

                <div className="bizly-landing-hero-ctas">
                  <Link
                    to="/registro"
                    className="bizly-landing-btn bizly-landing-btn-lg bizly-landing-btn-emerald"
                  >
                    Crear cuenta →
                  </Link>
                  <Link
                    to="/login"
                    className="bizly-landing-btn bizly-landing-btn-lg bizly-landing-btn-secondary"
                  >
                    Iniciar sesión
                  </Link>
                </div>

                <div className="bizly-landing-trust-row">
                  <span className="bizly-landing-trust-item">
                    <span className="bizly-landing-trust-check" aria-hidden="true">✓</span>
                    Productos y servicios
                  </span>
                  <span className="bizly-landing-trust-item">
                    <span className="bizly-landing-trust-check" aria-hidden="true">✓</span>
                    Alertas de stock automáticas
                  </span>
                  <span className="bizly-landing-trust-item">
                    <span className="bizly-landing-trust-check" aria-hidden="true">✓</span>
                    Reportes listos para exportar
                  </span>
                </div>
              </div>

              {/* PREVIEW VISUAL LIMPIO DEL PANEL */}
              <div className="bizly-landing-hero-visual" aria-label="Vista previa del panel de Bizly">
                <div className="bizly-landing-mockup">
                  <div className="bizly-landing-mockup-bar">
                    <div className="bizly-landing-mockup-dots" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </div>
                    <span className="bizly-landing-mockup-url">bizly / centro-de-comando</span>
                    <span style={{ width: '36px' }} aria-hidden="true" />
                  </div>

                  <div className="bizly-landing-mockup-body">
                    <div className="bizly-landing-mockup-rail" aria-hidden="true">
                      <span className="bizly-landing-mockup-rail-dot bizly-landing-mockup-rail-dot-active" />
                      <span className="bizly-landing-mockup-rail-dot" />
                      <span className="bizly-landing-mockup-rail-dot" />
                      <span className="bizly-landing-mockup-rail-dot" />
                      <span className="bizly-landing-mockup-rail-dot" />
                    </div>

                    <div className="bizly-landing-mockup-main">
                      <div className="bizly-landing-mockup-hero">
                        <div>
                          <span>RESUMEN DEL DÍA</span>
                          <strong>$ 4.850.000</strong>
                        </div>
                        <span className="bizly-landing-mockup-pill">● Operación activa</span>
                      </div>

                      <div className="bizly-landing-mockup-kpis">
                        <div className="bizly-landing-mockup-kpi">
                          <span>Ventas hoy</span>
                          <strong>38 facturas</strong>
                        </div>
                        <div className="bizly-landing-mockup-kpi">
                          <span>Inventario</span>
                          <strong>96% óptimo</strong>
                        </div>
                        <div className="bizly-landing-mockup-kpi">
                          <span>Devoluciones</span>
                          <strong>2%</strong>
                        </div>
                      </div>

                      <div className="bizly-landing-mockup-chart">
                        <p className="bizly-landing-mockup-chart-title">
                          Balance operativo en tiempo real
                        </p>
                        <div className="bizly-landing-mockup-bar-row">
                          <div>
                            <span>Ventas netas</span>
                            <span>98%</span>
                          </div>
                          <div className="bizly-landing-mockup-track">
                            <div className="bizly-landing-mockup-fill bizly-landing-mockup-fill-1" />
                          </div>
                        </div>
                        <div className="bizly-landing-mockup-bar-row">
                          <div>
                            <span>Salud del inventario</span>
                            <span>96%</span>
                          </div>
                          <div className="bizly-landing-mockup-track">
                            <div className="bizly-landing-mockup-fill bizly-landing-mockup-fill-2" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bizly-landing-mockup-toast">
                  <span className="bizly-landing-mockup-toast-icon" aria-hidden="true">✓</span>
                  Venta registrada · Stock y reportes al día
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* C) CÓMO FUNCIONA (3 PASOS) */}
        <section id="como-funciona" className="bizly-landing-section bizly-landing-section-alt">
          <div className="bizly-landing-inner">
            <div className="bizly-landing-section-head">
              <span className="bizly-landing-section-tag">Cómo funciona</span>
              <h2 className="bizly-landing-section-title">
                Empieza a operar en tres pasos simples
              </h2>
              <p className="bizly-landing-section-desc">
                Sin instalaciones complejas ni curvas largas de aprendizaje para tu equipo.
              </p>
            </div>

            <div className="bizly-landing-steps-grid">
              {PASOS.map((paso) => (
                <article key={paso.numero} className="bizly-landing-step-card">
                  <span className="bizly-landing-step-num">{paso.numero}</span>
                  <h3 className="bizly-landing-step-title">{paso.titulo}</h3>
                  <p className="bizly-landing-step-desc">{paso.descripcion}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* D) HECHO PARA DISTINTOS TIPOS DE NEGOCIO */}
        <section id="negocios" className="bizly-landing-section">
          <div className="bizly-landing-inner">
            <div className="bizly-landing-section-head">
              <span className="bizly-landing-section-tag">Negocios compatibles</span>
              <h2 className="bizly-landing-section-title">
                Hecho para distintos tipos de negocio
              </h2>
              <p className="bizly-landing-section-desc">
                Elige tu rubro o crea uno personalizado para adaptar el catálogo a tu forma de vender.
              </p>
            </div>

            <div className="bizly-landing-biz-grid">
              {RUBROS.map((rubro) => (
                <article key={rubro.id} className="bizly-landing-biz-card">
                  <span className="bizly-landing-biz-chip">{rubro.etiqueta}</span>
                  <h3 className="bizly-landing-biz-title">{rubro.titulo}</h3>
                  <p className="bizly-landing-biz-desc">{rubro.detalle}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* E) PREGUNTAS FRECUENTES (FAQ) */}
        <section id="preguntas" className="bizly-landing-section bizly-landing-section-alt">
          <div className="bizly-landing-inner">
            <div className="bizly-landing-section-head">
              <span className="bizly-landing-section-tag">Preguntas frecuentes</span>
              <h2 className="bizly-landing-section-title">
                Resolvemos tus dudas antes de empezar
              </h2>
              <p className="bizly-landing-section-desc">
                Conoce cómo Bizly se adapta a tu catálogo, equipo y reportes diarios.
              </p>
            </div>

            <div className="bizly-landing-faq-list">
              {PREGUNTAS_FAQ.map((item) => {
                const abierta = faqAbierta === item.id;
                return (
                  <div
                    key={item.id}
                    className={`bizly-landing-faq-item ${abierta ? 'bizly-landing-faq-open' : ''}`}
                  >
                    <button
                      type="button"
                      className="bizly-landing-faq-trigger"
                      aria-expanded={abierta}
                      onClick={() => alternarFaq(item.id)}
                    >
                      <span>{item.pregunta}</span>
                      <span className="bizly-landing-faq-icon" aria-hidden="true">
                        {abierta ? '−' : '+'}
                      </span>
                    </button>
                    <div className="bizly-landing-faq-answer-wrap">
                      <p className="bizly-landing-faq-answer">{item.respuesta}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* F) CTA FINAL */}
        <section className="bizly-landing-cta-section">
          <div className="bizly-landing-inner">
            <div className="bizly-landing-cta-banner">
              <div className="bizly-landing-cta-copy">
                <h2>Lleva el control de tu negocio al siguiente nivel</h2>
                <p>
                  Crea tu cuenta hoy y organiza tus ventas, inventario y reportes desde un solo panel.
                </p>
              </div>
              <div className="bizly-landing-cta-actions">
                <Link
                  to="/registro"
                  className="bizly-landing-btn bizly-landing-btn-lg bizly-landing-btn-emerald"
                >
                  Crear cuenta ahora →
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER MINIMALISTA */}
      <footer className="bizly-landing-footer">
        <div className="bizly-landing-inner">
          <div className="bizly-landing-footer-inner">
            <a href="#inicio" className="bizly-landing-footer-brand">
              <img src={logoBizly} alt="Bizly Logo" className="bizly-landing-brand-logo" />
              <span>Bizly</span>
            </a>

            <div className="bizly-landing-footer-links">
              <Link to="/login" className="bizly-landing-footer-link">Iniciar sesión</Link>
              <Link to="/registro" className="bizly-landing-footer-link">Crear cuenta</Link>
              <Link to="/recuperar-password" className="bizly-landing-footer-link">
                Recuperar contraseña
              </Link>
            </div>

            <span className="bizly-landing-footer-copy">
              © {new Date().getFullYear()} Bizly · Gestión comercial moderna
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Landing;
