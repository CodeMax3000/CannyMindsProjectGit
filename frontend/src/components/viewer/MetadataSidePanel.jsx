import { EditableFieldRow } from './EditableFieldRow.jsx';
import { StatusBadge } from '../common/StatusBadge.jsx';

export function MetadataSidePanel({
  document,
  values,
  errors,
  saving,
  retrying,
  message,
  formError,
  onChange,
  onSave,
  onRetryOcr,
}) {
  return (
    <aside className="side-panel">
      <div className="side-panel-head">
        <div>
          <p className="eyebrow">{document.documentType?.name}</p>
          <h2>Metadata</h2>
        </div>
        <StatusBadge status={document.ocrStatus} />
      </div>
      {document.ocrError && <p className="form-error">{document.ocrError}</p>}
      {document.ocrStatus === 'FAILED' && onRetryOcr && (
        <button type="button" className="btn btn-ghost" disabled={retrying} onClick={onRetryOcr}>
          {retrying ? 'Re-queueing…' : 'Retry OCR'}
        </button>
      )}
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          onSave();
        }}
      >
        {document.fields.map((field) => (
          <EditableFieldRow
            key={field.id}
            field={field}
            value={values[field.fieldKey] ?? ''}
            error={errors[field.fieldKey]}
            onChange={(value) => onChange(field.fieldKey, value)}
          />
        ))}
        {formError && <p className="form-error">{formError}</p>}
        {message && <p className="form-success">{message}</p>}
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save metadata'}
        </button>
      </form>
    </aside>
  );
}
