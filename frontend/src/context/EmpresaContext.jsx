// src/context/EmpresaContext.jsx
import { createContext, useState } from 'react';

export const EmpresaContext = createContext();

export const EmpresaProvider = ({ children }) => {
  const [nombreEmpresa, setNombreEmpresa] = useState(() => {
    return localStorage.getItem('nombreEmpresa') || 'Mi Negocio';
  });

  const [logoEmpresa, setLogoEmpresa] = useState(() => {
    return localStorage.getItem('logoEmpresa') || '';
  });

  const actualizarNombreEmpresa = (nuevoNombre) => {
    const limpio = String(nuevoNombre || '').trim() || 'Mi Negocio';
    setNombreEmpresa(limpio);
    localStorage.setItem('nombreEmpresa', limpio);
  };

  const actualizarLogoEmpresa = (nuevoLogo) => {
    const valor = nuevoLogo ? String(nuevoLogo) : '';
    setLogoEmpresa(valor);
    if (valor) {
      localStorage.setItem('logoEmpresa', valor);
    } else {
      localStorage.removeItem('logoEmpresa');
    }
  };

  return (
    <EmpresaContext.Provider
      value={{
        nombreEmpresa,
        actualizarNombreEmpresa,
        logoEmpresa,
        actualizarLogoEmpresa,
      }}
    >
      {children}
    </EmpresaContext.Provider>
  );
};