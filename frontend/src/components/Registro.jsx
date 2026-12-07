// src/components/Registro.jsx
import { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EmpresaContext } from '../context/EmpresaContext';
import ThemeToggleButton from './ThemeToggleButton';
import PasswordStrengthMeter, {
  evaluarPassword,
  filtrarNitInput,
  NIT_REGEX,
} from './PasswordStrengthMeter';
import logoBizly from '../assets/logo-bizly.png';
import { API_URL } from '../config/api';
import '../styles_components/Login.css';

const obtenerInicialesPreview = (texto) => {
  const limpio = String(texto || '').trim();
  if (!limpio) return 'MN';
  const palabras = limpio.split(/[\s_-]+/).filter(Boolean);
  if (palabras.length >= 2) {
    return `${palabras[0][0]}${palabras[1][0]}`.toUpperCase();
  }
  return limpio.slice(0, 2).toUpperCase();
};

function Registro() {
  const { actualizarNombreEmpresa, actualizarLogoEmpresa } = useContext(EmpresaContext) || {};

  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [nombreNegocio, setNombreNegocio] = useState('');
  const [nit, setNit] = useState('');
  const [logoPreview, setLogoPreview] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [mostrarConfirm, setMostrarConfirm] = useState(false);
  const [tipoNegocio, setTipoNegocio] = useState('general');
  const [tipoNegocioPersonalizado, setTipoNegocioPersonalizado] = useState('');
  const [aceptaTerminos, setAceptaTerminos] = useState(false);

  const [cargando, setCargando] = useState(false);
  const [errorMensaje, setErrorMensaje] = useState('');
  const [exitoMensaje, setExitoMensaje] = useState('');

  const navigate = useNavigate();

  const limpiarMensajes = () => {
    if (errorMensaje) setErrorMensaje('');
    if (exitoMensaje) setExitoMensaje('');
  };

  const evalPass = evaluarPassword(password);
  const nitLimpio = nit.trim();
  const nitValido = !nitLimpio || NIT_REGEX.test(nitLimpio);
  const correoValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim());
  const confirmNoCoincide = Boolean(confirmPassword) && password !== confirmPassword;
  const tipoCustomValido = tipoNegocio !== 'personalizado' || Boolean(tipoNegocioPersonalizado.trim());

  const formularioValido =
    Boolean(nombre.trim()) &&
    Boolean(nombreNegocio.trim()) &&
    correoValido &&
    nitValido &&
    evalPass.esValida &&
    Boolean(confirmPassword) &&
    password === confirmPassword &&
    tipoCustomValido &&
    aceptaTerminos;

  const manejarLogoChange = (e) => {
    limpiarMensajes();
    const archivo = e.target.files?.[0];
    if (!archivo) return;

    if (!archivo.type.startsWith('image/')) {
      setErrorMensaje('Por favor selecciona un archivo de imagen válido (PNG, JPG o WEBP).');
      return;
    }

    if (archivo.size > 2 * 1024 * 1024) {
      setErrorMensaje('El logo no debe superar los 2 MB.');
      return;
    }

    const lector = new FileReader();
    lector.onload = () => {
      if (typeof lector.result === 'string') {
        setLogoPreview(lector.result);
      }
    };
    lector.readAsDataURL(archivo);
  };

  const registrarUsuario = async (e) => {
    e.preventDefault();
    setErrorMensaje('');
    setExitoMensaje('');

    if (!nombre.trim() || !nombreNegocio.trim() || !correo.trim() || !password) {
      setErrorMensaje('Por favor completa todos los campos obligatorios.');
      return;
    }

    if (!nitValido) {
      setErrorMensaje('El NIT / RUT debe tener entre 6 y 12 dígitos y dígito de verificación opcional con guion (ej. 900123456-7).');
      return;
    }

    if (!evalPass.esValida) {
      setErrorMensaje('La contraseña debe cumplir todos los requisitos de seguridad indicados.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMensaje('Las contraseñas no coinciden. Verifícalas e intenta nuevamente.');
      return;
    }

    if (tipoNegocio === 'personalizado' && !tipoNegocioPersonalizado.trim()) {
      setErrorMensaje('Por favor escribe tu tipo de negocio personalizado.');
      return;
    }

    if (!aceptaTerminos) {
      setErrorMensaje('Debes aceptar los términos de uso y la política de privacidad para continuar.');
      return;
    }

    setCargando(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/registro`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nombre: nombre.trim(),
          apellido: apellido.trim(),
          nombre_negocio: nombreNegocio.trim(),
          nit: nitLimpio,
          email: correo.trim(),
          password: password,
          tipo_negocio: tipoNegocio,
          tipo_negocio_personalizado:
            tipoNegocio === 'personalizado' ? tipoNegocioPersonalizado.trim() : '',
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        if (actualizarNombreEmpresa) {
          actualizarNombreEmpresa(nombreNegocio.trim());
        } else {
          localStorage.setItem('nombreEmpresa', nombreNegocio.trim());
        }

        if (actualizarLogoEmpresa) {
          actualizarLogoEmpresa(logoPreview || '');
        } else if (logoPreview) {
          localStorage.setItem('logoEmpresa', logoPreview);
        } else {
          localStorage.removeItem('logoEmpresa');
        }

        setExitoMensaje('¡Cuenta creada exitosamente! Redirigiendo al inicio de sesión...');
        window.setTimeout(() => {
          navigate('/login');
        }, 1200);
      } else {
        setErrorMensaje(
          data.error ||
            data.detalle ||
            'No se pudo completar el registro. Revisa los datos e intenta nuevamente.'
        );
      }
    } catch (error) {
      console.error('Error de conexión al registrar:', error);
      setErrorMensaje('No se pudo conectar con el servidor backend. Verifica que esté encendido.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="bizly-login-page">
      {/* COLUMNA IZQUIERDA (45%): PANEL DE MARCA IDÉNTICO AL LOGIN */}
      <aside className="bizly-login-brand-panel" aria-label="Registro en Bizly">
        <div className="bizly-login-brand-top">
          <Link to="/" className="bizly-login-logo-link">
            <img src={logoBizly} alt="Bizly Logo" className="bizly-login-logo-img" />
            <span className="bizly-login-logo-name">Bizly</span>
          </Link>
        </div>

        <div className="bizly-login-brand-center">
          <span className="bizly-login-brand-badge">
            ● Comienza en menos de 1 minuto
          </span>
          <h1 className="bizly-login-brand-title">
            Crea tu espacio de trabajo y organiza tu negocio
          </h1>
          <p className="bizly-login-brand-subtitle">
            Adapta Bizly a tu tipo de comercio o servicios y empieza a registrar ventas, stock y reportes hoy mismo.
          </p>

          <ul className="bizly-login-highlights">
            <li className="bizly-login-highlight-item">
              <div className="bizly-login-highlight-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2.8 3.5 7.4v9.2L12 21.2l8.5-4.6V7.4L12 2.8Z" />
                  <path d="M3.5 7.4 12 12l8.5-4.6M12 12v9.2" />
                </svg>
              </div>
              <div className="bizly-login-highlight-text">
                <strong>Productos y servicios</strong>
                <span>Gestiona inventario físico o servicios N/A sin bloqueos en caja.</span>
              </div>
            </li>

            <li className="bizly-login-highlight-item">
              <div className="bizly-login-highlight-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 20v-1.5a4 4 0 0 0-4-4H6.5a4 4 0 0 0-4 4V20" />
                  <circle cx="9.25" cy="7.5" r="3.5" />
                  <path d="M21.5 20v-1.5a3.5 3.5 0 0 0-2.6-3.4" />
                  <path d="M15.8 4.2a3.5 3.5 0 0 1 0 6.6" />
                </svg>
              </div>
              <div className="bizly-login-highlight-text">
                <strong>Negocio a tu medida</strong>
                <span>Elige un rubro predefinido o crea tu propia categoría personalizada.</span>
              </div>
            </li>

            <li className="bizly-login-highlight-item">
              <div className="bizly-login-highlight-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 19.5h16" />
                  <rect x="6" y="11" width="3" height="8.5" rx="1" />
                  <rect x="10.5" y="7" width="3" height="12.5" rx="1" />
                  <rect x="15" y="4" width="3" height="15.5" rx="1" />
                </svg>
              </div>
              <div className="bizly-login-highlight-text">
                <strong>Control desde el día uno</strong>
                <span>Centro de Comando, informes de devoluciones y exportación CSV incluidos.</span>
              </div>
            </li>
          </ul>
        </div>

        <div className="bizly-login-brand-bottom">
          © {new Date().getFullYear()} Bizly · Gestión comercial inteligente
        </div>
      </aside>

      {/* COLUMNA DERECHA (55%): FORMULARIO LIMPIO */}
      <main className="bizly-login-form-panel">
        <div className="bizly-login-top-bar bizly-login-top-bar-wide">
          <Link to="/" className="bizly-login-back-link">
            ← Volver al inicio
          </Link>
          <ThemeToggleButton />
        </div>

        <div className="bizly-login-form-wrap bizly-login-form-wrap-wide">
          {/* Identidad Bizly en la parte superior de la tarjeta */}
          <div className="bizly-login-card-brand">
            <img src={logoBizly} alt="Bizly Logo" className="bizly-login-card-brand-img" />
            <span className="bizly-login-card-brand-name">Bizly</span>
          </div>

          <div className="bizly-login-form-header">
            <h2 className="bizly-login-form-title">Crear cuenta</h2>
            <p className="bizly-login-form-subtitle">
              Registra tu negocio con cuenta de Administrador para empezar a operar en Bizly.
            </p>
          </div>

          {errorMensaje && (
            <div className="bizly-login-error-banner" role="alert">
              <svg
                className="bizly-login-error-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>{errorMensaje}</span>
            </div>
          )}

          {exitoMensaje && (
            <div className="bizly-login-success-banner" role="status">
              <svg
                className="bizly-login-success-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <polyline points="9 12 11.2 14.2 15.5 9.8" />
              </svg>
              <span>{exitoMensaje}</span>
            </div>
          )}

          <form onSubmit={registrarUsuario} className="bizly-login-form bizly-login-form-compact" noValidate>
            {/* Fila 1: Nombre | Apellido */}
            <div className="bizly-login-row">
              <div className="bizly-login-field">
                <label htmlFor="reg-nombre" className="bizly-login-label">
                  Nombre *
                </label>
                <input
                  id="reg-nombre"
                  type="text"
                  className="bizly-login-input"
                  placeholder="Juan"
                  value={nombre}
                  maxLength={50}
                  onChange={(e) => {
                    setNombre(e.target.value);
                    limpiarMensajes();
                  }}
                  required
                />
              </div>

              <div className="bizly-login-field">
                <label htmlFor="reg-apellido" className="bizly-login-label">
                  Apellido
                </label>
                <input
                  id="reg-apellido"
                  type="text"
                  className="bizly-login-input"
                  placeholder="Pérez"
                  value={apellido}
                  maxLength={50}
                  onChange={(e) => {
                    setApellido(e.target.value);
                    limpiarMensajes();
                  }}
                />
              </div>
            </div>

            {/* Fila 2: Nombre del negocio | NIT / RUT */}
            <div className="bizly-login-row">
              <div className="bizly-login-field">
                <label htmlFor="reg-nombre-negocio" className="bizly-login-label">
                  Nombre del negocio *
                </label>
                <input
                  id="reg-nombre-negocio"
                  type="text"
                  className="bizly-login-input"
                  placeholder="Ej. Café Central, TechStore..."
                  value={nombreNegocio}
                  maxLength={80}
                  onChange={(e) => {
                    setNombreNegocio(e.target.value);
                    limpiarMensajes();
                  }}
                  required
                />
              </div>

              <div className="bizly-login-field">
                <label htmlFor="reg-nit" className="bizly-login-label">
                  NIT / RUT (opcional)
                </label>
                <input
                  id="reg-nit"
                  type="text"
                  inputMode="numeric"
                  className="bizly-login-input"
                  placeholder="Ej. 900123456-7"
                  value={nit}
                  maxLength={15}
                  onChange={(e) => {
                    setNit(filtrarNitInput(e.target.value));
                    limpiarMensajes();
                  }}
                />
                {!nitValido && (
                  <div className="bizly-pw-mismatch" role="alert">
                    <span>⚠</span>
                    <span>Usa 6–12 dígitos y DV opcional (ej. 900123456-7).</span>
                  </div>
                )}
              </div>
            </div>

            {/* Fila 3: Correo electrónico | Tipo de negocio */}
            <div className="bizly-login-row">
              <div className="bizly-login-field">
                <label htmlFor="reg-correo" className="bizly-login-label">
                  Correo electrónico *
                </label>
                <input
                  id="reg-correo"
                  type="email"
                  className="bizly-login-input"
                  placeholder="tu@correo.com"
                  value={correo}
                  maxLength={100}
                  onChange={(e) => {
                    setCorreo(e.target.value);
                    limpiarMensajes();
                  }}
                  autoComplete="email"
                  required
                />
              </div>

              <div className="bizly-login-field">
                <label htmlFor="reg-tipo-negocio" className="bizly-login-label">
                  Tipo de negocio *
                </label>
                <select
                  id="reg-tipo-negocio"
                  value={tipoNegocio}
                  onChange={(e) => {
                    setTipoNegocio(e.target.value);
                    limpiarMensajes();
                  }}
                  className="bizly-login-input"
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
              <div className="bizly-login-field">
                <label htmlFor="reg-tipo-custom" className="bizly-login-label">
                  Especifica tu tipo de negocio *
                </label>
                <input
                  id="reg-tipo-custom"
                  type="text"
                  className="bizly-login-input"
                  placeholder="Ej. Clínica Veterinaria, Peluquería, Consultoría..."
                  value={tipoNegocioPersonalizado}
                  onChange={(e) => {
                    setTipoNegocioPersonalizado(e.target.value);
                    limpiarMensajes();
                  }}
                  maxLength={100}
                  required
                />
              </div>
            )}

            {/* Fila 4: Contraseña | Confirmar contraseña */}
            <div className="bizly-login-row">
              <div className="bizly-login-field">
                <label htmlFor="reg-password" className="bizly-login-label">
                  Contraseña *
                </label>
                <div className="bizly-login-input-wrap">
                  <input
                    id="reg-password"
                    type={mostrarPassword ? 'text' : 'password'}
                    className="bizly-login-input bizly-login-input-password"
                    placeholder="8–64 caracteres seguros"
                    value={password}
                    maxLength={64}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      limpiarMensajes();
                    }}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="bizly-login-eye-btn"
                    onClick={() => setMostrarPassword((prev) => !prev)}
                    aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {mostrarPassword ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <div className="bizly-login-field">
                <label htmlFor="reg-confirm" className="bizly-login-label">
                  Confirmar contraseña *
                </label>
                <div className="bizly-login-input-wrap">
                  <input
                    id="reg-confirm"
                    type={mostrarConfirm ? 'text' : 'password'}
                    className="bizly-login-input bizly-login-input-password"
                    placeholder="Repite tu contraseña"
                    value={confirmPassword}
                    maxLength={64}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      limpiarMensajes();
                    }}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="bizly-login-eye-btn"
                    onClick={() => setMostrarConfirm((prev) => !prev)}
                    aria-label={mostrarConfirm ? 'Ocultar confirmación' : 'Mostrar confirmación'}
                  >
                    {mostrarConfirm ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
                {confirmNoCoincide && (
                  <div className="bizly-pw-mismatch" role="alert">
                    <span>⚠</span>
                    <span>Las contraseñas no coinciden.</span>
                  </div>
                )}
              </div>
            </div>

            {/* Fila 5 (ancho completo): Medidor compacto de contraseña */}
            <PasswordStrengthMeter password={password} compact />

            {/* Fila 6 (ancho completo): Logo del negocio horizontal compacto */}
            <div className="bizly-login-field">
              <div className="bizly-login-logo-uploader bizly-login-logo-uploader-compact">
                <div className="bizly-login-logo-preview" aria-hidden="true">
                  {logoPreview ? (
                    <img src={logoPreview} alt="Vista previa del logo" />
                  ) : (
                    <span>{obtenerInicialesPreview(nombreNegocio)}</span>
                  )}
                </div>
                <div className="bizly-login-logo-upload-info">
                  <div className="bizly-login-logo-upload-actions">
                    <span className="bizly-login-label" style={{ marginBottom: 0 }}>
                      Logo del negocio (opcional)
                    </span>
                    <label htmlFor="reg-logo-negocio" className="bizly-login-file-btn">
                      {logoPreview ? 'Cambiar logo' : 'Subir logo'}
                    </label>
                    <input
                      id="reg-logo-negocio"
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="bizly-login-file-input"
                      onChange={manejarLogoChange}
                    />
                    {logoPreview && (
                      <button
                        type="button"
                        className="bizly-login-file-remove"
                        onClick={() => setLogoPreview('')}
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                  <span className="bizly-login-logo-hint">
                    {logoPreview
                      ? 'Logo cargado correctamente.'
                      : 'Si no subes uno, generamos un monograma automático con tus iniciales.'}
                  </span>
                </div>
              </div>
            </div>

            {/* Fila 7: Términos + Botón Crear cuenta */}
            <label htmlFor="reg-terminos" className="bizly-login-checkbox-row">
              <input
                type="checkbox"
                id="reg-terminos"
                checked={aceptaTerminos}
                onChange={(e) => {
                  setAceptaTerminos(e.target.checked);
                  limpiarMensajes();
                }}
              />
              <span>
                Acepto los <a href="#terminos" onClick={(e) => e.preventDefault()}>términos de uso</a> y la{' '}
                <a href="#privacidad" onClick={(e) => e.preventDefault()}>política de privacidad</a>.
              </span>
            </label>

            <button
              type="submit"
              className="bizly-login-submit"
              disabled={cargando || !formularioValido}
            >
              {cargando ? (
                <>
                  <span className="bizly-login-spinner" aria-hidden="true" />
                  Creando cuenta...
                </>
              ) : (
                'Crear cuenta'
              )}
            </button>
          </form>

          <div className="bizly-login-footer">
            ¿Ya tienes cuenta?
            <Link to="/login" className="bizly-login-register-link">
              Iniciar sesión
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Registro;