import AsyncStorage from '@react-native-async-storage/async-storage';

const PERFIL_KEY = 'ecoreporte.perfil.v1';

export type Perfil = { nombre: string; correo: string; barrio: string };

export function validarPerfil(perfil: Perfil): Partial<Record<keyof Perfil, string>> {
  const errores: Partial<Record<keyof Perfil, string>> = {};
  if (perfil.nombre.trim().length < 3) errores.nombre = 'El nombre debe tener mínimo 3 caracteres';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(perfil.correo.trim())) {
    errores.correo = 'El correo tiene un formato no válido';
  }
  if (!perfil.barrio.trim()) errores.barrio = 'Ingresa tu barrio';
  return errores;
}

export async function leerPerfil(): Promise<Perfil | null> {
  const value = await AsyncStorage.getItem(PERFIL_KEY);
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed === 'object' && parsed !== null &&
      'nombre' in parsed && 'correo' in parsed && 'barrio' in parsed) {
      return parsed as Perfil;
    }
    return null;
  } catch {
    return null;
  }
}

export async function guardarPerfil(perfil: Perfil): Promise<void> {
  const errores = validarPerfil(perfil);
  if (Object.keys(errores).length) throw new Error(Object.values(errores)[0]);
  await AsyncStorage.setItem(PERFIL_KEY, JSON.stringify({
    nombre: perfil.nombre.trim(), correo: perfil.correo.trim(), barrio: perfil.barrio.trim(),
  }));
}

export async function eliminarPerfil(): Promise<void> {
  await AsyncStorage.removeItem(PERFIL_KEY);
}
