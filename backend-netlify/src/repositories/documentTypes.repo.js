function mapDocumentType(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    name: row.name,
    slug: row.slug,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapDocumentTypeRow(row) {
  return mapDocumentType(row);
}

export async function list(db) {
  const result = await db.query(
    `SELECT * FROM document_types ORDER BY name ASC`,
  );
  return result.rows.map(mapDocumentType);
}

export async function findById(id, db) {
  const result = await db.query(`SELECT * FROM document_types WHERE id = $1`, [id]);
  return mapDocumentType(result.rows[0]);
}

export async function create({ name, slug, description }, db) {
  const result = await db.query(
    `INSERT INTO document_types (name, slug, description)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [name, slug, description || null],
  );
  return mapDocumentType(result.rows[0]);
}

export async function update(id, { name, slug, description }, db) {
  const result = await db.query(
    `UPDATE document_types
     SET name = $2, slug = $3, description = $4, updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id, name, slug, description || null],
  );
  return mapDocumentType(result.rows[0]);
}

export async function remove(id, db) {
  const result = await db.query(`DELETE FROM document_types WHERE id = $1 RETURNING id`, [id]);
  return result.rowCount > 0;
}
