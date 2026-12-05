import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'ecoreporte.db';
const DATABASE_VERSION = 2;
const CREATE_REPORTES = `
  CREATE TABLE IF NOT EXISTS reportes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    titulo TEXT NOT NULL,
    categoria TEXT NOT NULL CHECK (categoria IN ('basura', 'areas_verdes', 'agua', 'otro')),
    barrio TEXT NOT NULL,
    resuelto INTEGER NOT NULL DEFAULT 0 CHECK (resuelto IN (0, 1)),
    creado_en TEXT NOT NULL DEFAULT (datetime('now'))
  );
`;

type TableInfo = {
  cid: number;
  name: string;
  type: string;
  notnull: number;
  dflt_value: string | null;
  pk: number;
};
type TableDefinition = { sql: string | null };
type DatabaseVersion = { user_version: number };

function categoryConstraintIsCurrent(sql: string | null): boolean {
  if (!sql) return true;
  const definition = sql.toLowerCase().replaceAll('"', "'");
  const hasCategoryCheck = /check\s*\([^)]*categoria/.test(definition);
  if (!hasCategoryCheck) return true;
  return ['basura', 'areas_verdes', 'agua', 'otro'].every((value) =>
    definition.includes(`'${value}'`),
  );
}

function categoryToIdExpression(column: string): string {
  const value = `lower(trim(COALESCE(${column}, 'otro')))`;
  return `CASE
    WHEN ${value} = 'basura' THEN 'basura'
    WHEN ${value} IN ('areas verdes', 'areas_verdes') OR trim(COALESCE(${column}, '')) = 'Áreas verdes' THEN 'areas_verdes'
    WHEN ${value} = 'agua' THEN 'agua'
    WHEN ${value} IN ('otro', 'other') THEN 'otro'
    ELSE 'otro'
  END`;
}

async function rebuildWithCurrentCategoryCheck(
  db: SQLiteDatabase,
  columns: Set<string>,
): Promise<void> {
  const tableName = 'reportes__ecoreporte_backup';
  const existingBackup = await db.getFirstAsync<{ name: string }>(
    'SELECT name FROM sqlite_master WHERE type = ? AND name = ?', 'table', tableName,
  );
  if (existingBackup) {
    throw new Error(`Existe la tabla de migración ${tableName}; se conserva para evitar pérdida de datos`);
  }

  const id = columns.has('id') ? 'id' : 'rowid';
  const title = columns.has('titulo') ? 'titulo' : columns.has('descripcion') ? 'descripcion' : "''";
  const category = columns.has('categoria') ? categoryToIdExpression('categoria') : "'otro'";
  const neighborhood = columns.has('barrio') ? "COALESCE(barrio, '')" : "''";
  const resolvedColumn = columns.has('resuelto') ? 'resuelto' : columns.has('completado') ? 'completado' : null;
  const resolved = resolvedColumn
    ? `CASE WHEN lower(CAST(COALESCE(${resolvedColumn}, 0) AS TEXT)) IN ('1', 'true', 'si', 'sí') THEN 1 ELSE 0 END`
    : '0';
  const dateColumn = columns.has('creado_en') ? 'creado_en' : columns.has('created_at') ? 'created_at' : null;
  const createdAt = dateColumn
    ? `COALESCE(NULLIF(${dateColumn}, ''), datetime('now'))`
    : "datetime('now')";

  await db.execAsync(`ALTER TABLE reportes RENAME TO ${tableName};`);
  await db.execAsync(CREATE_REPORTES);
  await db.execAsync(`
    INSERT INTO reportes (id, titulo, categoria, barrio, resuelto, creado_en)
    SELECT ${id}, COALESCE(${title}, ''), ${category}, ${neighborhood}, ${resolved}, ${createdAt}
    FROM ${tableName};
    DROP TABLE ${tableName};
  `);
}

/**
 * Applies additive repairs on every open, not only when user_version is zero.
 * This also repairs databases written by earlier app versions whose version
 * marker was advanced even though their table definition differed.
 */
export async function initializeDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.withTransactionAsync(async () => {
    await db.execAsync(CREATE_REPORTES);

    let tableInfo = await db.getAllAsync<TableInfo>('PRAGMA table_info(reportes);');
    let columns = new Set(tableInfo.map((column) => column.name));
    const definition = await db.getFirstAsync<TableDefinition>(
      'SELECT sql FROM sqlite_master WHERE type = ? AND name = ?', 'table', 'reportes',
    );

    const incompatibleCategoryCheck = !categoryConstraintIsCurrent(definition?.sql ?? null);
    if (incompatibleCategoryCheck) {
      await rebuildWithCurrentCategoryCheck(db, columns);
      tableInfo = await db.getAllAsync<TableInfo>('PRAGMA table_info(reportes);');
      columns = new Set(tableInfo.map((column) => column.name));
    }

    const additiveColumns: Array<[string, string]> = [
      ['id', 'INTEGER'],
      ['titulo', "TEXT NOT NULL DEFAULT ''"],
      ['categoria', "TEXT NOT NULL DEFAULT 'otro'"],
      ['barrio', "TEXT NOT NULL DEFAULT ''"],
      ['resuelto', 'INTEGER NOT NULL DEFAULT 0'],
      ['creado_en', "TEXT NOT NULL DEFAULT ''"],
    ];
    for (const [name, declaration] of additiveColumns) {
      if (!columns.has(name)) {
        await db.execAsync(`ALTER TABLE reportes ADD COLUMN ${name} ${declaration};`);
        columns.add(name);
      }
    }

    await db.execAsync(`
      UPDATE reportes SET id = rowid WHERE id IS NULL;
      UPDATE reportes SET categoria = ${categoryToIdExpression('categoria')}
        WHERE lower(trim(categoria)) IN ('áreas verdes', 'areas verdes');
      UPDATE reportes SET creado_en = datetime('now') WHERE creado_en IS NULL OR creado_en = '';
      CREATE UNIQUE INDEX IF NOT EXISTS idx_reportes_id ON reportes (id);
      CREATE INDEX IF NOT EXISTS idx_reportes_estado_fecha
        ON reportes (resuelto, creado_en DESC, id DESC);
    `);

    const { user_version: version } = await db.getFirstAsync<DatabaseVersion>('PRAGMA user_version;')
      ?? { user_version: 0 };
    if (version < DATABASE_VERSION) {
      await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION};`);
    }
  });
}
