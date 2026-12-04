function mapField(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    documentTypeId: Number(row.document_type_id),
    name: row.name,
    fieldKey: row.field_key,
    fieldType: row.field_type,
    isRequired: row.is_required,
    options: row.options,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listByDocumentType(documentTypeId, db) {
  const result = await db.query(
    `SELECT * FROM metadata_fields
     WHERE document_type_id = $1
     ORDER BY sort_order ASC, id ASC`,
    [documentTypeId],
  );
  return result.rows.map(mapField);
}

export async function findById(id, db) {
  const result = await db.query(`SELECT * FROM metadata_fields WHERE id = $1`, [id]);
  return mapField(result.rows[0]);
}

export async function findByKey(documentTypeId, fieldKey, db) {
  const result = await db.query(
    `SELECT * FROM metadata_fields WHERE document_type_id = $1 AND field_key = $2`,
    [documentTypeId, fieldKey],
  );
  return mapField(result.rows[0]);
}

export async function create(field, db) {
  const result = await db.query(
    `INSERT INTO metadata_fields
      (document_type_id, name, field_key, field_type, is_required, options, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
     RETURNING *`,
    [
      field.documentTypeId,
      field.name,
      field.fieldKey,
      field.fieldType,
      field.isRequired,
      field.options ? JSON.stringify(field.options) : null,
      field.sortOrder,
    ],
  );
  return mapField(result.rows[0]);
}

export async function update(id, field, db) {
  const result = await db.query(
    `UPDATE metadata_fields
     SET name = $2,
         field_type = $3,
         is_required = $4,
         options = $5::jsonb,
         sort_order = $6,
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [
      id,
      field.name,
      field.fieldType,
      field.isRequired,
      field.options ? JSON.stringify(field.options) : null,
      field.sortOrder,
    ],
  );
  return mapField(result.rows[0]);
}

export async function remove(id, db) {
  const result = await db.query(`DELETE FROM metadata_fields WHERE id = $1 RETURNING id`, [id]);
  return result.rowCount > 0;
}
