/** Paleta base recuperada de la configuración original del proyecto. */
export const colores = {
  primario: '#208AEF',
  fondo: '#ffffff',
  superficie: '#F0F0F3',
  superficieSeleccionada: '#E0E1E6',
  texto: '#000000',
  textoSecundario: '#60646C',
  error: '#C62828',
  exito: '#2E7D32',
  blanco: '#ffffff',
} as const;

export const categorias = [
  { id: 'basura', nombre: 'Basura', icono: '🗑️' },
  { id: 'areas_verdes', nombre: 'Áreas verdes', icono: '🌿' },
  { id: 'agua', nombre: 'Agua', icono: '💧' },
  { id: 'otro', nombre: 'Otro', icono: '📍' },
] as const;

export type CategoriaReporte = (typeof categorias)[number]['id'];
