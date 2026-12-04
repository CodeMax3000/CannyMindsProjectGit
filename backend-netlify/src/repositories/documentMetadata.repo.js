function mapValue(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    documentId: Number(row.document_id),
    metadataFieldId: Number(row.metadata_field_id),
    valueText: row.value_text,
    valueNumber: row.value_number,
    valueDate: row.value_date,
    source: row.source,
    updatedAt: row.updated_at,
  };
}

export async function listByDocument(documentId, db) {
  const result = await db.query(
    `SELECT mf.id,
            mf.name,
            mf.field_key,
            mf.field_type,
            mf.is_required,
            mf.options,
            mf.sort_order,
            v.value_text,
            v.value_number,
            v.value_date,
            v.source
     FROM metadata_fields mf
     LEFT JOIN document_metadata_values v
       ON v.metadata_field_id = mf.id AND v.document_id = $1
     WHERE mf.document_type_id = (
       SELECT document_type_id FROM documents WHERE id = $1
     )
     ORDER BY mf.sort_order ASC, mf.id ASC`,
    [documentId],
  );
  return result.rows;
}

export async function listStoredByDocument(documentId, db) {
  const result = await db.query(
    `SELECT * FROM document_metadata_values WHERE document_id = $1`,
    [documentId],
  );
  return result.rows.map(mapValue);
}

export async function upsert(value, db) {
  const result = await db.query(
    `INSERT INTO document_metadata_values
      (document_id, metadata_field_id, value_text, value_number, value_date, source)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (document_id, metadata_field_id)
     DO UPDATE SET
       value_text = EXCLUDED.value_text,
       value_number = EXCLUDED.value_number,
       value_date = EXCLUDED.value_date,
       source = EXCLUDED.source,
       updated_at = NOW()
     RETURNING *`,
    [
      value.documentId,
      value.metadataFieldId,
      value.valueText,
      value.valueNumber,
      value.valueDate,
      value.source,
    ],
  );
  return mapValue(result.rows[0]);
}
