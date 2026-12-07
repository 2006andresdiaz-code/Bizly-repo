// src/components/PasswordStrengthMeter.jsx
import '../styles_components/PasswordStrengthMeter.css';

export const NIT_REGEX = /^[0-9]{6,12}(-[0-9])?$/;
export const PASSWORD_SPECIAL_REGEX = /[!@#$%^&*._-]/;

export function filtrarNitInput(valor) {
  const limpio = String(valor || '').replace(/[^0-9-]/g, '');
  let tieneGuion = false;
  let resultado = '';
  for (const ch of limpio) {
    if (ch === '-') {
      if (!tieneGuion && resultado.length > 0) {
        tieneGuion = true;
        resultado += ch;
      }
    } else {
      resultado += ch;
    }
  }
  return resultado.slice(0, 15);
}

export function filtrarSoloDigitos(valor, maxLen = 15) {
  return String(valor || '').replace(/[^0-9]/g, '').slice(0, maxLen);
}

export function evaluarPassword(password = '') {
  const texto = String(password || '');
  const checks = {
    longitud: texto.length >= 8 && texto.length <= 64,
    mayuscula: /[A-Z]/.test(texto),
    minuscula: /[a-z]/.test(texto),
    numero: /[0-9]/.test(texto),
    simbolo: PASSWORD_SPECIAL_REGEX.test(texto),
  };

  const cumplidos = Object.values(checks).filter(Boolean).length;
  const esValida = cumplidos === 5;

  let nivel = 'debil';
  let etiqueta = 'Débil';
  if (cumplidos === 5) {
    nivel = 'fuerte';
    etiqueta = 'Fuerte';
  } else if (cumplidos >= 3) {
    nivel = 'media';
    etiqueta = 'Media';
  }

  return { checks, cumplidos, esValida, nivel, etiqueta };
}

function PasswordStrengthMeter({ password, compact = false }) {
  const { checks, cumplidos, nivel, etiqueta } = evaluarPassword(password);
  const porcentaje = password ? Math.max(14, (cumplidos / 5) * 100) : 0;

  const items = [
    { key: 'longitud', label: '8–64 caracteres', ok: checks.longitud },
    { key: 'mayuscula', label: '1 mayúscula', ok: checks.mayuscula },
    { key: 'minuscula', label: '1 minúscula', ok: checks.minuscula },
    { key: 'numero', label: '1 número', ok: checks.numero },
    { key: 'simbolo', label: '1 símbolo (!@#$%^&*._-)', ok: checks.simbolo },
  ];

  return (
    <div className={`bizly-pw-meter ${compact ? 'is-compact' : ''}`} aria-live="polite">
      <div className="bizly-pw-bar-row">
        <div className="bizly-pw-track">
          <div
            className={`bizly-pw-fill is-${nivel}`}
            style={{ width: `${porcentaje}%` }}
          />
        </div>
        <span className={`bizly-pw-label is-${password ? nivel : 'empty'}`}>
          {password ? etiqueta : 'Seguridad'}
        </span>
      </div>

      <ul className="bizly-pw-checklist">
        {items.map((item) => (
          <li key={item.key} className={`bizly-pw-check ${item.ok ? 'is-ok' : ''}`}>
            <span className="bizly-pw-check-icon" aria-hidden="true">
              {item.ok ? '✓' : '○'}
            </span>
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default PasswordStrengthMeter;
