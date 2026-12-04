function mapDocument(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    documentTypeId: Number(row.document_type_id),
    originalFilename: row.original_filename,
    storagePath: row.storage_path,
    mimeType: row.mime_type,
    fileSizeBytes: Number(row.file_size_bytes),
    ocrStatus: row.ocr_status,
    ocrError: row.ocr_error,
    uploadedAt: row.uploaded_at,
    processedAt: row.processed_at,
    updatedAt: row.updated_at,
    documentTypeName: row.document_type_name,
    documentTypeSlug: row.document_type_slug,
    documentTypeDescription: row.document_type_description,
  };
}

const documentSelect = `
  SELECT d.*,
         dt.name AS document_type_name,
         dt.slug AS document_type_slug,
         dt.description AS document_type_description
  FROM documents d
  JOIN document_types dt ON dt.id = d.document_type_id
`;

export async function create(document, db) {
  const result = await db.query(
    `INSERT INTO documents
      (document_type_id, original_filename, storage_path, mime_type, file_size_bytes, ocr_status)
     VALUES ($1, $2, $3, $4, $5, 'QUEUED')
     RETURNING *`,
    [
      document.documentTypeId,
      document.originalFilename,
      document.storagePath,
      document.mimeType,
      document.fileSizeBytes,
    ],
  );
  return mapDocument(result.rows[0]);
}

export async function findById(id, db) {
  const result = await db.query(`${documentSelect} WHERE d.id = $1`, [id]);
  return mapDocument(result.rows[0]);
}

export async function updateOcrStatus(id, { status, error = null, processed = false }, db) {
  const result = await db.query(
    `UPDATE documents
     SET ocr_status = $2,
         ocr_error = $3,
         processed_at = CASE WHEN $4::boolean THEN NOW() ELSE processed_at END,
         updated_at = NOW()
     WHERE id = $1 AND ocr_status <> 'COMPLETED'
     RETURNING *`,
    [id, status, error, processed],
  );
  return mapDocument(result.rows[0]);
}

const documentSummarySelect = `
  SELECT d.*,
         dt.name AS document_type_name,
         dt.slug AS document_type_slug,
         dt.description AS document_type_description,
         COALESCE(
           json_agg(
             json_build_object(
               'name', mf.name,
               'fieldKey', mf.field_key,
               'fieldType', mf.field_type,
               'value', CASE
                 WHEN mf.field_type = 'NUMBER' THEN v.value_number::text
                 WHEN mf.field_type = 'DATE' THEN v.value_date::text
                 ELSE v.value_text
               END
             )
             ORDER BY mf.sort_order
           ) FILTER (WHERE v.id IS NOT NULL),
           '[]'
         ) AS metadata
  FROM documents d
  JOIN document_types dt ON dt.id = d.document_type_id
  LEFT JOIN document_metadata_values v ON v.document_id = d.id
  LEFT JOIN metadata_fields mf ON mf.id = v.metadata_field_id
`;

function escapeLike(value) {
  return String(value).replace(/[\\%_]/g, '\\$&');
}

export async function resetOcrToQueued(id, db) {
  const result = await db.query(
    `UPDATE documents
     SET ocr_status = 'QUEUED',
         ocr_error = NULL,
         processed_at = NULL,
         updated_at = NOW()
     WHERE id = $1 AND ocr_status = 'FAILED'
     RETURNING *`,
    [id],
  );
  return mapDocument(result.rows[0]);
}

export async function listRecent(limit, db) {
  const result = await db.query(
    `${documentSummarySelect}
     GROUP BY d.id, dt.name, dt.slug, dt.description
     ORDER BY d.uploaded_at DESC
     LIMIT $1`,
    [limit],
  );
  return result.rows.map((row) => ({
    ...mapDocument(row),
    metadata: row.metadata,
  }));
}

export async function touch(id, db) {
  await db.query(`UPDATE documents SET updated_at = NOW() WHERE id = $1`, [id]);
}

export async function searchByMetadata(documentTypeId, filters, db) {
  const params = [documentTypeId];
  const clauses = ['d.document_type_id = $1'];

  filters.forEach((filter) => {
    const fieldParam = params.push(filter.metadataFieldId);
    let predicate;
    if (filter.fieldType === 'NUMBER') {
      const valueParam = params.push(filter.value);
      predicate = `v.value_number = $${valueParam}`;
    } else if (filter.fieldType === 'DATE') {
      const valueParam = params.push(filter.value);
      predicate = `v.value_date = $${valueParam}::date`;
    } else if (filter.fieldType === 'DROPDOWN') {
      const valueParam = params.push(filter.value);
      predicate = `LOWER(v.value_text) = LOWER($${valueParam})`;
    } else {
      const valueParam = params.push(`%${escapeLike(filter.value)}%`);
      predicate = `v.value_text ILIKE $${valueParam} ESCAPE '\\'`;
    }
    clauses.push(`EXISTS (
      SELECT 1 FROM document_metadata_values v
      WHERE v.document_id = d.id
        AND v.metadata_field_id = $${fieldParam}
        AND ${predicate}
    )`);
  });

  const result = await db.query(
    `${documentSummarySelect}
     WHERE ${clauses.join('\nAND ')}
     GROUP BY d.id, dt.name, dt.slug, dt.description
     ORDER BY d.uploaded_at DESC`,
    params,
  );

  return result.rows.map((row) => ({
    ...mapDocument(row),
    metadata: row.metadata,
  }));
}
