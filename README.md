# ECM Document Management Module

A full-stack document management module built with **React**, **Node.js / Express**, **PostgreSQL**, **Redis / BullMQ**, **Tesseract.js**, and **local file storage**. Users can dynamically configure document types and metadata fields, upload PDF or image documents, process them asynchronously via a background OCR worker, search documents by extracted or manual metadata values, and review/edit metadata side-by-side with the document preview.

## Directory Structure

```text
CannyMindsProject/
├── docker-compose.yml        # PostgreSQL 16 + Redis 7 services
├── .env.example              # Reference environment variables
├── README.md
├── samples/                  # Sample invoice files for testing & demo
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── storage/uploads/      # Local file storage for uploaded documents
│   ├── test/                 # Node test suite for extractors & formatters
│   └── src/
│       ├── app.js            # Express app & API routing
│       ├── server.js         # HTTP API server entrypoint
│       ├── worker.js         # BullMQ OCR worker entrypoint
│       ├── config/           # env, PostgreSQL pool, Redis, local storage
│       ├── db/               # schema.sql, seed.sql, migrate.js, seed.js
│       ├── routes/           # REST endpoints (/api/document-types, /metadata-fields, /documents, /search)
│       ├── controllers/      # Request parsing & HTTP responses
│       ├── services/         # Business logic & OCR orchestration
│       ├── repositories/     # Parameterized PostgreSQL queries
│       ├── queues/           # BullMQ queue & worker definitions
│       ├── ocr/              # PDF/image pipeline, Tesseract runner, invoice field extractors
│       ├── storage/          # Local filesystem path safety & cleanup
│       ├── middleware/       # Multer upload, Zod validation, error handling
│       ├── validators/       # Zod schemas
│       └── utils/            # Date/number formatters, key normalizer, asyncHandler
└── frontend/
    ├── package.json
    ├── vite.config.js        # Vite dev server with /api proxy to backend
    ├── .env.example
    └── src/
        ├── api/              # Fetch API client & resource modules
        ├── hooks/            # React state & OCR status polling hooks
        ├── layouts/          # Navigation shell
        ├── pages/            # MetadataConfig, UploadDocument, SearchDocuments, DocumentViewer
        ├── components/       # Modular UI components by domain
        ├── utils/            # Dynamic field renderer, validation, formatters
        └── styles/global.css
```

## Database Schema

Defined in `backend/src/db/schema.sql`:

- **`document_types`**: Configurable document categories (e.g. `Invoice`).
- **`metadata_fields`**: Dynamic field definitions per document type (`TEXT`, `NUMBER`, `DATE`, `DROPDOWN`), `is_required`, `options` (JSONB), and `sort_order`.
- **`documents`**: Uploaded file metadata, `storage_path`, `mime_type`, `ocr_status` (`QUEUED`, `PROCESSING`, `COMPLETED`, `FAILED`), `ocr_error`, and timestamps.
- **`document_metadata_values`**: Stores **individual values per field** (`value_text`, `value_number`, `value_date`) and `source` (`MANUAL`, `OCR`, `USER_EDITED`), with typed partial indexes for fast metadata search. Raw OCR text is never stored as a metadata value.

`backend/src/db/seed.sql` seeds the default **Invoice** template with:
- `Invoice Number` (`TEXT`, required)
- `Invoice Date` (`DATE`, required)
- `Vendor Name` (`TEXT`, required)
- `GST Number` (`TEXT`, optional)
- `Total Amount` (`NUMBER`, required)
- `Purchase Order Number` (`TEXT`, optional)

## Prerequisites

- **Node.js** >= 18
- **PostgreSQL** 16 (or Docker)
- **Redis** 7 (or Docker)

## Setup & Run Instructions

### 1. Start PostgreSQL and Redis

Using Docker Compose:

```bash
docker compose up -d
```

(Or ensure local PostgreSQL and Redis instances are running and update `backend/.env` accordingly.)

### 2. Configure Backend Environment

```bash
cp backend/.env.example backend/.env
```

Default values in `backend/.env.example`:
- `PORT=4000`
- `DATABASE_URL=postgres://postgres:postgres@localhost:5432/ecm_documents`
- `REDIS_URL=redis://127.0.0.1:6379`
- `MAX_UPLOAD_MB=20`
- `CORS_ORIGIN=http://localhost:5173`

### 3. Install Dependencies, Migrate, and Seed

```bash
cd backend
npm install
npm run migrate
npm run seed
```

### 4. Start the Backend API and Background OCR Worker

Run the API server and worker in separate terminals:

```bash
# Terminal 1 — API server
cd backend
npm run dev

# Terminal 2 — BullMQ OCR worker
cd backend
npm run worker:dev
```

### 5. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. (Vite proxies `/api/*` requests to `http://localhost:4000` by default; set `frontend/.env` `VITE_API_BASE_URL` only if hosting the API on a different origin.)

### 6. Run Tests

```bash
cd backend
npm test
```

## API Overview

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Database connectivity check |
| `GET` | `/api/document-types` | List document types |
| `POST` | `/api/document-types` | Create document type |
| `PUT` | `/api/document-types/:id` | Update document type |
| `DELETE` | `/api/document-types/:id` | Delete document type (blocked if documents exist) |
| `GET` | `/api/document-types/:documentTypeId/fields` | List metadata fields for a document type |
| `POST` | `/api/document-types/:documentTypeId/fields` | Create metadata field (`TEXT`, `NUMBER`, `DATE`, `DROPDOWN`) |
| `PUT` | `/api/metadata-fields/:id` | Update metadata field |
| `DELETE` | `/api/metadata-fields/:id` | Delete metadata field |
| `GET` | `/api/documents` | List recent documents with metadata |
| `POST` | `/api/documents` | Upload PDF/image (`multipart/form-data`), save optional metadata, queue BullMQ OCR job |
| `GET` | `/api/documents/:id` | Get document details, OCR status, and dynamic metadata fields |
| `GET` | `/api/documents/:id/file` | Stream stored PDF or image inline |
| `PUT` | `/api/documents/:id/metadata` | Validate and save edited metadata values (`USER_EDITED`) |
| `POST` | `/api/documents/:id/retry-ocr` | Re-queue a `FAILED` OCR job |
| `POST` | `/api/search` | Search documents by one or more typed metadata filters |

## End-to-End Workflow

1. **Metadata** (`/`): Inspect or customize the seeded **Invoice** template or add new document types and fields (`Text`, `Number`, `Date`, `Dropdown`).
2. **Upload** (`/upload`): Select **Invoice**, upload `samples/sample-invoice.pdf` (or any PDF/image invoice), optionally pre-fill fields, and submit. The API saves the file and immediately returns with status `QUEUED`.
3. **Background OCR**: The BullMQ worker updates status to `PROCESSING`, extracts text (via `pdf-parse` for digital PDFs or `pdf-to-img` + `tesseract.js` for scanned PDFs/images), maps identified invoice fields to `document_metadata_values`, and sets status to `COMPLETED` (never overwriting `MANUAL` or `USER_EDITED` values, and never inventing missing values).
4. **Search** (`/search`): Filter by saved metadata values (e.g. Invoice Number `INV-1001`, Vendor Name `ABC Technologies`, GST Number `33ABCDE1234F1Z5`, Total Amount `25000`) and click a result.
5. **Viewer & Edit** (`/documents/:id`): Preview the PDF/image alongside the dynamically rendered metadata panel, correct any value, and click **Save metadata**.
