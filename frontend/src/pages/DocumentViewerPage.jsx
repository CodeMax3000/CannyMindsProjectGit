import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useDocument } from '../hooks/useDocument.js';
import { useOcrStatusPolling } from '../hooks/useOcrStatusPolling.js';
import { DocumentPreviewPane } from '../components/viewer/DocumentPreviewPane.jsx';
import { MetadataSidePanel } from '../components/viewer/MetadataSidePanel.jsx';
import { LoadingSpinner } from '../components/common/LoadingSpinner.jsx';
import { validateMetadata } from '../utils/fieldValidation.js';
import { formatBytes, formatDateTime } from '../utils/formatters.js';

export function DocumentViewerPage() {
  const { id } = useParams();
  const { document, loading, error, reload, saveMetadata, retryOcr } = useDocument(id);
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [message, setMessage] = useState('');
  const [dirty, setDirty] = useState(false);

  const refresh = useCallback(() => {
    reload();
  }, [reload]);

  useOcrStatusPolling(document?.id, document?.ocrStatus, refresh);

  useEffect(() => {
    setDirty(false);
    setErrors({});
    setMessage('');
  }, [id]);

  useEffect(() => {
    if (!document || dirty) return;
    const next = {};
    document.fields.forEach((field) => {
      next[field.fieldKey] = field.value ?? '';
    });
    setValues(next);
  }, [document, dirty]);

  const save = async () => {
    const nextErrors = validateMetadata(document.fields, values, { enforceRequired: true });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setSaving(true);
    setMessage('');
    try {
      await saveMetadata(values);
      setDirty(false);
      setMessage('Metadata saved.');
    } catch (err) {
      setMessage('');
      setErrors({ form: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleRetryOcr = async () => {
    setRetrying(true);
    setErrors({});
    setMessage('');
    try {
      await retryOcr();
      setMessage('OCR re-queued.');
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setRetrying(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading document" />;
  if (error) return <p className="form-error">{error}</p>;
  if (!document) return null;

  return (
    <section className="viewer-page">
      <header className="page-head viewer-head">
        <div>
          <p className="eyebrow">Document {document.id}</p>
          <h1>{document.originalFilename}</h1>
          <p className="muted">{formatBytes(document.fileSizeBytes)} · Uploaded {formatDateTime(document.uploadedAt)}</p>
        </div>
      </header>
      <div className="viewer-grid">
        <DocumentPreviewPane document={document} />
        <MetadataSidePanel
          document={document}
          values={values}
          errors={errors}
          saving={saving}
          retrying={retrying}
          message={message}
          formError={errors.form}
          onChange={(key, value) => {
            setDirty(true);
            setMessage('');
            setValues((current) => ({ ...current, [key]: value }));
          }}
          onSave={save}
          onRetryOcr={handleRetryOcr}
        />
      </div>
    </section>
  );
}
