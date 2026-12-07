// src/components/ThemeToggleButton.jsx
import { useContext } from 'react';
import { ThemeContext } from '../context/ThemeContext';

function ThemeToggleButton({ className = '', showTooltip = false, tooltipClassName = '' }) {
  const { isDark, toggleTheme } = useContext(ThemeContext);
  const label = isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';

  return (
    <>
      <button
        type="button"
        onClick={toggleTheme}
        className={`bizly-theme-toggle ${className}`.trim()}
        aria-label={label}
        title={label}
      >
        {isDark ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2" />
            <path d="M12 20v2" />
            <path d="m4.93 4.93 1.41 1.41" />
            <path d="m17.66 17.66 1.41 1.41" />
            <path d="M2 12h2" />
            <path d="M20 12h2" />
            <path d="m6.34 17.66-1.41 1.41" />
            <path d="m19.07 4.93-1.41 1.41" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
          </svg>
        )}
      </button>
      {showTooltip && (
        <span className={tooltipClassName} role="tooltip">
          {isDark ? 'Modo claro' : 'Modo oscuro'}
        </span>
      )}
    </>
  );
}

export default ThemeToggleButton;
