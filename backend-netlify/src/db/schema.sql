-- Document Types (e.g., Invoice)
CREATE TABLE IF NOT EXISTS document_types (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Configurable Metadata Fields per Document Type
-- Supported types: TEXT, NUMBER, DATE, DROPDOWN
CREATE TABLE IF NOT EXISTS metadata_fields (
  id BIGSERIAL PRIMARY KEY,
  document_type_id BIGINT NOT NULL REFERENCES document_types(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  field_key TEXT NOT NULL,
  field_type TEXT NOT NULL CHECK (field_type IN ('TEXT', 'NUMBER', 'DATE', 'DROPDOWN')),
  is_required BOOLEAN NOT NULL DEFAULT FALSE,
  options JSONB, -- e.g. ["Option A", "Option B"] for DROPDOWN fields
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (document_type_id, field_key)
);

-- Uploaded Documents & Background OCR Lifecycle
-- OCR status values: QUEUED, PROCESSING, COMPLETED, FAILED
CREATE TABLE IF NOT EXISTS documents (
  id BIGSERIAL PRIMARY KEY,
  document_type_id BIGINT NOT NULL REFERENCES document_types(id) ON DELETE RESTRICT,
  original_filename TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes >= 0),
  ocr_status TEXT NOT NULL DEFAULT 'QUEUED'
    CHECK (ocr_status IN ('QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED')),
  ocr_error TEXT,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Individual Metadata Values per Document & Field
-- Never stores full raw OCR text here; stores mapped field values only.
CREATE TABLE IF NOT EXISTS document_metadata_values (
  id BIGSERIAL PRIMARY KEY,
  document_id BIGINT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  metadata_field_id BIGINT NOT NULL REFERENCES metadata_fields(id) ON DELETE CASCADE,
  value_text TEXT,
  value_number NUMERIC(18, 4),
  value_date DATE,
  source TEXT NOT NULL DEFAULT 'MANUAL' CHECK (source IN ('MANUAL', 'OCR', 'USER_EDITED')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (document_id, metadata_field_id)
);

-- Optional binary backup for serverless / ephemeral local storage
CREATE TABLE IF NOT EXISTS document_files (
  document_id BIGINT PRIMARY KEY REFERENCES documents(id) ON DELETE CASCADE,
  content BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast lookups and multi-field metadata search
CREATE INDEX IF NOT EXISTS idx_metadata_fields_doc_type
  ON metadata_fields(document_type_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_documents_doc_type_status
  ON documents(document_type_id, ocr_status);

CREATE INDEX IF NOT EXISTS idx_doc_meta_values_field_text
  ON document_metadata_values(metadata_field_id, LOWER(value_text))
  WHERE value_text IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_doc_meta_values_field_number
  ON document_metadata_values(metadata_field_id, value_number)
  WHERE value_number IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_doc_meta_values_field_date
  ON document_metadata_values(metadata_field_id, value_date)
  WHERE value_date IS NOT NULL;