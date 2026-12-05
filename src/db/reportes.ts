import type { SQLiteDatabase } from 'expo-sqlite';
import type { CategoriaReporte } from '@/constants/colores';

export type Reporte = {
  id: number;
  titulo: string;
  categoria: CategoriaReporte;
  barrio: string;
  resuelto: boolean;
  creadoEn: string;
};

type ReporteRow = Omit<Reporte, 'resuelto' | 'creadoEn'> & {
  resuelto: number;
  creado_en: string;
};

const INSERT_REPORTE_SQL =
  'INSERT INTO reportes (titulo, categoria, barrio, creado_en) VALUES (?, ?, ?, ?)';

export function validarReporte(titulo: string, categoria: string, barrio: string): string | null {
  if (titulo.trim().length < 5) return 'El título debe tener al menos 5 caracteres';
  if (!['basura', 'areas_verdes', 'agua', 'otro'].includes(categoria)) return 'Elige una categoría';
  if (!barrio.trim()) return 'Ingresa tu barrio';
  return null;
}

function fromRow(row: ReporteRow): Reporte {
  return { ...row, resuelto: Boolean(row.resuelto), creadoEn: row.creado_en };
}

export async function listarReportes(db: SQLiteDatabase): Promise<Reporte[]> {
  const rows = await db.getAllAsync<ReporteRow>(
    'SELECT id, titulo, categoria, barrio, resuelto, creado_en FROM reportes ORDER BY resuelto ASC, creado_en DESC, id DESC',
  );
  return rows.map(fromRow);
}

export async function crearReporte(
  db: SQLiteDatabase,
  input: { titulo: string; categoria: CategoriaReporte; barrio: string },
): Promise<number> {
  const error = validarReporte(input.titulo, input.categoria, input.barrio);
  if (error) throw new Error(error);

  const params: [string, CategoriaReporte, string, string] = [
    input.titulo.trim(),
    input.categoria,
    input.barrio.trim(),
    new Date().toISOString(),
  ];
  // Keep the four positional bindings aligned with the four INSERT columns.
  // resuelto is intentionally omitted so SQLite applies its DEFAULT 0.
  const result = await db.runAsync(INSERT_REPORTE_SQL, ...params);
  return result.lastInsertRowId;
}

export async function cambiarEstadoReporte(
  db: SQLiteDatabase,
  id: number,
  resuelto: boolean,
): Promise<void> {
  await db.runAsync('UPDATE reportes SET resuelto = ? WHERE id = ?', resuelto ? 1 : 0, id);
}

export async function eliminarReporte(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM reportes WHERE id = ?', id);
}

export async function contarReportes(db: SQLiteDatabase): Promise<{ total: number; pendientes: number }> {
  const row = await db.getFirstAsync<{ total: number; pendientes: number }>(
    'SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN resuelto = ? THEN 1 ELSE 0 END), 0) AS pendientes FROM reportes',
    0,
  );
  return { total: Number(row?.total ?? 0), pendientes: Number(row?.pendientes ?? 0) };
}
