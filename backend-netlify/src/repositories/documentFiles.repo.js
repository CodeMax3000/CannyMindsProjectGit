let tableReadyPromise = null;

async function ensureTable(db) {
  if (!tableReadyPromise) {
    tableReadyPromise = db
      .query(
        `CREATE TABLE IF NOT EXISTS document_files (
          document_id BIGINT PRIMARY KEY REFERENCES documents(id) ON DELETE CASCADE,
          content BYTEA NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )`,
      )
      .catch((error) => {
        tableReadyPromise = null;
        throw error;
      });
  }
  await tableReadyPromise;
}

export async function save(documentId, content, db) {
  await ensureTable(db);
  await db.query(
    `INSERT INTO document_files (document_id, content)
     VALUES ($1, $2)
     ON CONFLICT (document_id)
     DO UPDATE SET content = EXCLUDED.content`,
    [documentId, content],
  );
}

export async function findByDocumentId(documentId, db) {
  await ensureTable(db);
  const result = await db.query(
    `SELECT content FROM document_files WHERE document_id = $1`,
    [documentId],
  );
  return result.rows[0]?.content || null;
}
