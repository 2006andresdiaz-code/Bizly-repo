// src/components/UserHeaderChip.jsx
import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import '../styles_components/UserHeaderChip.css';

function obtenerInicialesUsuario(usuario) {
  const nombre = String(usuario?.nombre || '').trim();
  const apellido = String(usuario?.apellido || '').trim();
  if (nombre && apellido) {
    return `${nombre[0]}${apellido[0]}`.toUpperCase();
  }
  if (nombre) {
    const partes = nombre.split(/\s+/).filter(Boolean);
    if (partes.length >= 2) {
      return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
    }
    return nombre.slice(0, 2).toUpperCase();
  }
  return 'US';
}

function UserHeaderChip({ fallbackName = 'Mi cuenta' }) {
  const { usuario } = useContext(AuthContext) || {};
  const nombreCompleto = `${usuario?.nombre || ''} ${usuario?.apellido || ''}`.trim() || fallbackName;
  const iniciales = obtenerInicialesUsuario(usuario);

  return (
    <Link
      to="/mi-cuenta"
      className="bizly-user-chip"
      title={`Ir a Mi cuenta (${nombreCompleto})`}
      aria-label={`Mi cuenta: ${nombreCompleto}`}
    >
      <span className="bizly-user-chip-avatar" aria-hidden="true">
        {iniciales}
      </span>
      <span className="bizly-user-chip-name">{nombreCompleto}</span>
    </Link>
  );
}

export default UserHeaderChip;
