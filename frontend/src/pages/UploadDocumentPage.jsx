import { useCallback, useEffect, useState } from 'react';
import { useDocumentTypes } from '../hooks/useDocumentTypes.js';
import { useMetadataFields } from '../hooks/useMetadataFields.js';
import { useOcrStatusPolling } from '../hooks/useOcrStatusPolling.js';
import { DocumentTypeSelector } from '../components/metadata-config/DocumentTypeSelector.jsx';
import { FileDropzone } from '../components/upload/FileDropzone.jsx';
import { DynamicMetadataInputs } from '../components/upload/DynamicMetadataInputs.jsx';
import { UploadStatusBanner } from '../components/upload/UploadStatusBanner.jsx';
import { SearchResultsList } from '../components/search/SearchResultsList.jsx';
import { LoadingSpinner } from '../components/common/LoadingSpinner.jsx';
import { validateMetadata } from '../utils/fieldValidation.js';
import { uploadDocument, getDocument, listDocuments } from '../api/documents.api.js';

export function UploadDocumentPage() {
  const { types, loading, error } = useDocumentTypes();
  const [documentTypeId, setDocumentTypeId] = useState('');
  const { fields, loading: fieldsLoading } = useMetadataFields(documentTypeId);
  const [file, setFile] = useState(null);
  const [values, setValues] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [uploaded, setUploaded] = useState(null);
  const [recentDocs, setRecentDocs] = useState([]);

  const loadRecent = useCallback(async () => {
    try {
      setRecentDocs(await listDocuments(5));
    } catch {
      // Non-critical list; ignore transient fetch failure.
    }
  }, []);

  useEffect(() => {
    loadRecent();
  }, [loadRecent]);

  useEffect(() => {
    if (!documentTypeId && types.length > 0) {
      const invoice = types.find((type) => type.slug === 'invoice') || types[0];
      setDocumentTypeId(String(invoice.id));
    }
  }, [types, documentTypeId]);

  useEffect(() => {
    setValues({});
    setFieldErrors({});
  }, [documentTypeId]);

  const refreshUpload = useCallback(async () => {
    if (!uploaded?.id) return;
    const latest = await getDocument(uploaded.id);
    setUploaded(latest);
    if (latest.ocrStatus === 'COMPLETED' || latest.ocrStatus === 'FAILED') {
      loadRecent();
    }
  }, [uploaded?.id, loadRecent]);

  useOcrStatusPolling(uploaded?.id, uploaded?.ocrStatus, refreshUpload);

  const submit = async (event) => {
    event.preventDefault();
    if (!file) {
      setFormError('Choose a PDF or image to upload.');
      return;
    }
    const nextErrors = validateMetadata(fields, values, { enforceRequired: false });
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFormError('Fix the highlighted metadata values before uploading.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const metadata = Object.fromEntries(
        Object.entries(values).filter(([, value]) => String(value).trim() !== ''),
      );
      const formData = new FormData();
      formData.append('file', file);
      formData.append('documentTypeId', documentTypeId);
      formData.append('metadata', JSON.stringify(metadata));
      setUploaded(await uploadDocument(formData));
      setFile(null);
      setValues({});
      setFieldErrors({});
      loadRecent();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="stack page-narrow">
      <header className="page-head">
        <div>
          <p className="eyebrow">Ingestion</p>
          <h1>Upload a document</h1>
        </div>
      </header>
      <p className="lede">
        Choose a document type, optionally type metadata, and save the file. The API returns as soon as the OCR job is queued.
      </p>
      {error && <p className="form-error">{error}</p>}
      {loading ? <LoadingSpinner /> : (
        <form className="card stack" onSubmit={submit}>
          <DocumentTypeSelector types={types} value={documentTypeId} onChange={setDocumentTypeId} />
          <FileDropzone file={file} onFile={setFile} />
          <h2>Metadata</h2>
          <p className="muted">Leave a field blank to let OCR fill it when the value can be identified.</p>
          {fieldsLoading ? <LoadingSpinner label="Loading fields" /> : (
            <DynamicMetadataInputs
              fields={fields}
              values={values}
              errors={fieldErrors}
              onChange={(key, value) => {
                setValues((current) => ({ ...current, [key]: value }));
                setFieldErrors((current) => {
                  if (!current[key]) return current;
                  const next = { ...current };
                  delete next[key];
                  return next;
                });
              }}
            />
          )}
          {formError && <p className="form-error">{formError}</p>}
          <button className="btn btn-primary" type="submit" disabled={submitting || !documentTypeId}>
            {submitting ? 'Saving…' : 'Save and queue OCR'}
          </button>
        </form>
      )}
      <UploadStatusBanner document={uploaded} />
      {recentDocs.length > 0 && (
        <div className="stack">
          <h2>Recent documents</h2>
          <SearchResultsList results={recentDocs} />
        </div>
      )}
    </section>
  );
}
