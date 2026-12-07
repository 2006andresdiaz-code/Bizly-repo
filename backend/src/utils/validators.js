// src/utils/validators.js
// Validadores compartidos de NIT/RUT (Colombia), contraseñas seguras y teléfono.

const NIT_REGEX = /^[0-9]{6,12}(-[0-9])?$/;
const PASSWORD_SPECIAL_REGEX = /[!@#$%^&*._-]/;

/**
 * Valida NIT / RUT colombiano (opcional).
 * Si viene vacío/null retorna válido con valor null.
 */
function validarNit(rawNit) {
  if (rawNit === undefined || rawNit === null) {
    return { valid: true, value: null };
  }
  const limpio = String(rawNit).trim();
  if (!limpio) {
    return { valid: true, value: null };
  }
  if (limpio.length > 15 || !NIT_REGEX.test(limpio)) {
    return {
      valid: false,
      error:
        'El NIT / RUT no es válido. Usa entre 6 y 12 dígitos y dígito de verificación opcional con guion (ej. 900123456-7).',
    };
  }
  return { valid: true, value: limpio };
}

/**
 * Política de contraseñas:
 * - Entre 8 y 64 caracteres
 * - Al menos 1 mayúscula (A-Z)
 * - Al menos 1 minúscula (a-z)
 * - Al menos 1 número (0-9)
 * - Al menos 1 carácter especial (!@#$%^&*._-)
 */
function validarPassword(rawPassword) {
  const password = typeof rawPassword === 'string' ? rawPassword : String(rawPassword ?? '');

  if (password.length < 8 || password.length > 64) {
    return {
      valid: false,
      error: 'La contraseña debe tener entre 8 y 64 caracteres.',
    };
  }
  if (!/[A-Z]/.test(password)) {
    return {
      valid: false,
      error: 'La contraseña debe incluir al menos 1 letra mayúscula.',
    };
  }
  if (!/[a-z]/.test(password)) {
    return {
      valid: false,
      error: 'La contraseña debe incluir al menos 1 letra minúscula.',
    };
  }
  if (!/[0-9]/.test(password)) {
    return {
      valid: false,
      error: 'La contraseña debe incluir al menos 1 número.',
    };
  }
  if (!PASSWORD_SPECIAL_REGEX.test(password)) {
    return {
      valid: false,
      error: 'La contraseña debe incluir al menos 1 carácter especial (!@#$%^&*._-).',
    };
  }

  return { valid: true };
}

function validarTelefono(rawTelefono) {
  if (rawTelefono === undefined || rawTelefono === null) {
    return { valid: true, value: null };
  }
  const limpio = String(rawTelefono).trim();
  if (!limpio) {
    return { valid: true, value: null };
  }
  if (!/^[0-9]{1,15}$/.test(limpio)) {
    return {
      valid: false,
      error: 'El teléfono debe contener solo números (máximo 15 dígitos).',
    };
  }
  return { valid: true, value: limpio };
}

module.exports = {
  NIT_REGEX,
  PASSWORD_SPECIAL_REGEX,
  validarNit,
  validarPassword,
  validarTelefono,
};
