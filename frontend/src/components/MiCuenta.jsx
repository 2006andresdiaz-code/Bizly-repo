// src/components/MiCuenta.jsx
import { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import UserHeaderChip from './UserHeaderChip';
import PasswordStrengthMeter, { evaluarPassword } from './PasswordStrengthMeter';
import { API_URL } from '../config/api';
import '../styles_components/Dashboard.css';
import '../styles_components/MiCuenta.css';

function obtenerIniciales(nombre, apellido) {
  const n = String(nombre || '').trim();
  const a = String(apellido || '').trim();
  if (n && a) return `${n[0]}${a[0]}`.toUpperCase();
  if (n) {
    const partes = n.split(/\s+/).filter(Boolean);
    if (partes.length >= 2) return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
    return n.slice(0, 2).toUpperCase();
  }
  return 'US';
}

function MiCuenta() {
  const { usuario } = useContext(AuthContext) || {};

  // Estados para el modal de cambio de contraseña
  const [modalPasswordAbierto, setModalPasswordAbierto] = useState(false);
  const [passActual, setPassActual] = useState('');
  const [passNueva, setPassNueva] = useState('');
  const [passConfirmar, setPassConfirmar] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [errorModal, setErrorModal] = useState('');
  const [bannerCuenta, setBannerCuenta] = useState(null);

  const obtenerNombreRol = (rol) => {
    if (String(rol) === '1') return 'Administrador';
    if (String(rol) === '2' || String(rol) === '3') return 'Vendedor';
    return 'Administrador';
  };

  const esAdmin = String(usuario?.rol || usuario?.id_rol) === '1';
  const nombreCompleto = `${usuario?.nombre || ''} ${usuario?.apellido || ''}`.trim() || 'Usuario';
  const iniciales = obtenerIniciales(usuario?.nombre, usuario?.apellido);
  const rolTexto = obtenerNombreRol(usuario?.rol || usuario?.id_rol);

  const evalPass = evaluarPassword(passNueva);
  const noCoincide = Boolean(passConfirmar) && passNueva !== passConfirmar;
  const puedeGuardarPass =
    Boolean(passActual.trim()) &&
    evalPass.esValida &&
    Boolean(passConfirmar) &&
    passNueva === passConfirmar &&
    !guardando;

  const abrirModalPassword = () => {
    setErrorModal('');
    setPassActual('');
    setPassNueva('');
    setPassConfirmar('');
    setModalPasswordAbierto(true);
  };

  const handleCambiarPassword = async (e) => {
    e.preventDefault();
    setErrorModal('');

    if (!evalPass.esValida) {
      setErrorModal('La nueva contraseña aún no cumple todos los requisitos de seguridad.');
      return;
    }

    if (passNueva !== passConfirmar) {
      setErrorModal('Las contraseñas nuevas no coinciden.');
      return;
    }

    setGuardando(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/api/auth/cambiar-password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          password_actual: passActual,
          password_nueva: passNueva,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorModal(data.error || 'No se pudo actualizar la contraseña.');
        return;
      }

      setModalPasswordAbierto(false);
      setPassActual('');
      setPassNueva('');
      setPassConfirmar('');
      setBannerCuenta({
        tipo: 'ok',
        texto: data.mensaje || '¡Contraseña actualizada correctamente!',
      });
    } catch (err) {
      console.error('Error al cambiar contraseña:', err);
      setErrorModal('No se pudo conectar con el servidor. Intenta de nuevo.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="admin-container">
      <main className="main-content">
        <div className="bizly-account-container">
          <header className="top-header">
            <div>
              <div className="breadcrumbs">Bizly / Mi cuenta</div>
              <h1>Mi cuenta</h1>
              <p className="subtitle">Información personal y seguridad de sesión</p>
            </div>
            <div className="header-actions">
              <UserHeaderChip />
            </div>
          </header>

          {bannerCuenta && (
            <div
              className={`bizly-account-banner is-${bannerCuenta.tipo}`}
              role="status"
            >
              <span>{bannerCuenta.tipo === 'ok' ? '✓' : '⚠'}</span>
              <span>{bannerCuenta.texto}</span>
              <button
                type="button"
                className="bizly-account-banner-close"
                onClick={() => setBannerCuenta(null)}
                aria-label="Cerrar aviso"
              >
                ×
              </button>
            </div>
          )}

          <div className="account-grid">
            {/* Tarjeta de Perfil */}
            <div className="account-card">
              <div className="card-header-title">PERFIL</div>

              <div className="bizly-account-profile-head">
                <div className="bizly-account-avatar" aria-hidden="true">
                  {iniciales}
                </div>
                <div className="bizly-account-profile-meta">
                  <div className="bizly-account-profile-name">{nombreCompleto}</div>
                  <span className="bizly-account-role-badge">{rolTexto}</span>
                </div>
              </div>

              <div className="info-group">
                <span className="info-label">NOMBRE</span>
                <span className="info-value bizly-account-capitalize">{nombreCompleto}</span>
              </div>

              <div className="info-group">
                <span className="info-label">CORREO</span>
                <span className="info-value">{usuario?.email || '—'}</span>
              </div>

              <div className="info-group">
                <span className="info-label">ROL</span>
                <div className="info-value">
                  <span className="bizly-account-role-badge">{rolTexto}</span>
                </div>
              </div>
            </div>

            {/* Tarjeta de Seguridad */}
            <div className="account-card">
              <div className="card-header-title">SEGURIDAD</div>
              <p className="security-text">
                Gestiona el acceso a tu cuenta. Puedes actualizar tu contraseña de acceso o revocar sesiones activas en otros equipos si sospechas de actividad inusual.
              </p>

              <div className="bizly-account-security-actions">
                <button
                  type="button"
                  className="btn-security"
                  onClick={abrirModalPassword}
                >
                  <span className="btn-icon" aria-hidden="true">🔒</span> Cambiar contraseña
                </button>

                <button
                  type="button"
                  className="btn-outline"
                  onClick={() =>
                    setBannerCuenta({
                      tipo: 'ok',
                      texto: 'Las sesiones en otros dispositivos expirarán automáticamente al renovar tu contraseña.',
                    })
                  }
                >
                  <span className="btn-icon" aria-hidden="true">💻</span> Cerrar sesión en otros dispositivos
                </button>
              </div>
            </div>
          </div>

          {/* Tarjeta de Zona de Riesgo (Solo visible para Administradores) */}
          {esAdmin && (
            <div className="risk-zone-card">
              <div className="risk-header">Zona de riesgo</div>
              <div className="risk-body">
                <p>
                  Eliminar la cuenta la desactiva, anonimiza el correo y cierra todas las sesiones. Los registros contables y de auditoría necesarios para conservar la integridad del negocio no se eliminan.
                </p>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() =>
                    setBannerCuenta({
                      tipo: 'error',
                      texto: 'Por seguridad contable, solicita la baja definitiva al soporte de base de datos.',
                    })
                  }
                >
                  Eliminar mi cuenta
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* --- VENTANA MODAL PARA CAMBIO DE CONTRASEÑA --- */}
      {modalPasswordAbierto && (
        <div className="modal-overlay" onClick={() => setModalPasswordAbierto(false)}>
          <div
            className="modal-content bizly-account-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>🔒 Cambiar contraseña</h2>
              <button
                type="button"
                className="close-btn"
                onClick={() => setModalPasswordAbierto(false)}
              >
                ✕
              </button>
            </div>

            <form className="modal-body" onSubmit={handleCambiarPassword}>
              {errorModal && (
                <div className="bizly-account-banner is-error" role="alert">
                  <span>⚠</span>
                  <span>{errorModal}</span>
                </div>
              )}

              <div className="input-group">
                <label htmlFor="mc-pass-actual">
                  Contraseña actual <span>*</span>
                </label>
                <input
                  id="mc-pass-actual"
                  type="password"
                  placeholder="Ingresa tu contraseña actual"
                  value={passActual}
                  onChange={(e) => {
                    setPassActual(e.target.value);
                    setErrorModal('');
                  }}
                  maxLength={64}
                  required
                />
              </div>

              <div className="input-group">
                <label htmlFor="mc-pass-nueva">
                  Nueva contraseña <span>*</span>
                </label>
                <input
                  id="mc-pass-nueva"
                  type="password"
                  placeholder="8–64 caracteres con mayúscula, número y símbolo"
                  value={passNueva}
                  onChange={(e) => {
                    setPassNueva(e.target.value);
                    setErrorModal('');
                  }}
                  maxLength={64}
                  required
                />
                <PasswordStrengthMeter password={passNueva} />
              </div>

              <div className="input-group">
                <label htmlFor="mc-pass-confirm">
                  Confirmar nueva contraseña <span>*</span>
                </label>
                <input
                  id="mc-pass-confirm"
                  type="password"
                  placeholder="Repite tu nueva contraseña"
                  value={passConfirmar}
                  onChange={(e) => {
                    setPassConfirmar(e.target.value);
                    setErrorModal('');
                  }}
                  maxLength={64}
                  required
                />
                {noCoincide && (
                  <div className="bizly-pw-mismatch" role="alert">
                    <span>⚠</span>
                    <span>Las contraseñas nuevas no coinciden.</span>
                  </div>
                )}
              </div>

              <div className="modal-footer" style={{ borderTop: 'none', padding: '12px 0 0' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setModalPasswordAbierto(false)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-security"
                  disabled={!puedeGuardarPass}
                >
                  {guardando ? 'Actualizando...' : 'Guardar contraseña'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default MiCuenta;