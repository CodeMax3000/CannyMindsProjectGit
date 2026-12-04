import { useEffect, useState } from 'react';
import { useDocumentTypes } from '../hooks/useDocumentTypes.js';
import { useMetadataFields } from '../hooks/useMetadataFields.js';
import { DocumentTypeSelector } from '../components/metadata-config/DocumentTypeSelector.jsx';
import { MetadataFieldList } from '../components/metadata-config/MetadataFieldList.jsx';
import { MetadataFieldFormModal } from '../components/metadata-config/MetadataFieldFormModal.jsx';
import { ConfirmDialog } from '../components/common/ConfirmDialog.jsx';
import { LoadingSpinner } from '../components/common/LoadingSpinner.jsx';

export function MetadataConfigPage() {
  const { types, loading, error, createType, updateType, removeType } = useDocumentTypes();
  const [documentTypeId, setDocumentTypeId] = useState('');
  const [typeName, setTypeName] = useState('');
  const [typeDescription, setTypeDescription] = useState('');
  const [typeError, setTypeError] = useState('');
  const [editingType, setEditingType] = useState(false);
  const [editTypeName, setEditTypeName] = useState('');
  const [editTypeDescription, setEditTypeDescription] = useState('');
  const [editTypeError, setEditTypeError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const fieldsApi = useMetadataFields(documentTypeId);

  const selectedType = types.find((type) => String(type.id) === String(documentTypeId)) || null;

  useEffect(() => {
    if (!documentTypeId && types.length > 0) {
      const invoice = types.find((type) => type.slug === 'invoice') || types[0];
      setDocumentTypeId(String(invoice.id));
    }
  }, [types, documentTypeId]);

  useEffect(() => {
    setEditingType(false);
    setEditTypeError('');
  }, [documentTypeId]);

  const submitType = async (event) => {
    event.preventDefault();
    setTypeError('');
    try {
      const created = await createType({ name: typeName, description: typeDescription });
      setDocumentTypeId(String(created.id));
      setTypeName('');
      setTypeDescription('');
    } catch (err) {
      setTypeError(err.message);
    }
  };

  const submitEditType = async (event) => {
    event.preventDefault();
    setEditTypeError('');
    try {
      await updateType(Number(documentTypeId), { name: editTypeName, description: editTypeDescription });
      setEditingType(false);
    } catch (err) {
      setEditTypeError(err.message);
    }
  };

  return (
    <section className="stack page-wide">
      <header className="page-head">
        <div>
          <p className="eyebrow">Configuration</p>
          <h1>Metadata fields</h1>
        </div>
      </header>
      <p className="lede">
        Fields are stored per document type and rendered by the upload form, search form, and document viewer. The Invoice template is seeded with invoice number, date, vendor, GST number, total amount, and purchase order number.
      </p>
      {error && <p className="form-error">{error}</p>}
      {loading ? <LoadingSpinner label="Loading document types" /> : (
        <div className="split">
          <article className="card stack">
            <h2>Document type</h2>
            <DocumentTypeSelector types={types} value={documentTypeId} onChange={setDocumentTypeId} />
            {selectedType && !editingType && (
              <div className="row-actions">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setEditTypeName(selectedType.name);
                    setEditTypeDescription(selectedType.description || '');
                    setEditTypeError('');
                    setEditingType(true);
                  }}
                >
                  Edit type
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setDeleteError('');
                    setPendingDelete({ kind: 'type', id: Number(documentTypeId), name: selectedType.name });
                  }}
                >
                  Delete type
                </button>
              </div>
            )}
            {selectedType && editingType && (
              <form className="stack" onSubmit={submitEditType}>
                <h3>Edit document type</h3>
                <label className="field">
                  <span>Name</span>
                  <input value={editTypeName} onChange={(event) => setEditTypeName(event.target.value)} required />
                </label>
                <label className="field">
                  <span>Description</span>
                  <textarea value={editTypeDescription} onChange={(event) => setEditTypeDescription(event.target.value)} rows={2} />
                </label>
                {editTypeError && <p className="form-error">{editTypeError}</p>}
                <div className="row-actions">
                  <button type="button" className="btn btn-ghost" onClick={() => setEditingType(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Save type</button>
                </div>
              </form>
            )}
            <form className="stack" onSubmit={submitType}>
              <h3>New document type</h3>
              <label className="field">
                <span>Name</span>
                <input value={typeName} onChange={(event) => setTypeName(event.target.value)} required />
              </label>
              <label className="field">
                <span>Description</span>
                <textarea value={typeDescription} onChange={(event) => setTypeDescription(event.target.value)} rows={3} />
              </label>
              {typeError && <p className="form-error">{typeError}</p>}
              <button type="submit" className="btn btn-primary">Create document type</button>
            </form>
          </article>
          <article className="card stack">
            <div className="section-head">
              <h2>Fields</h2>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!documentTypeId}
                onClick={() => {
                  setEditing(null);
                  setModalOpen(true);
                }}
              >
                Add field
              </button>
            </div>
            {fieldsApi.loading ? <LoadingSpinner label="Loading fields" /> : (
              <MetadataFieldList
                fields={fieldsApi.fields}
                onEdit={(field) => {
                  setEditing(field);
                  setModalOpen(true);
                }}
                onDelete={(field) => {
                  setDeleteError('');
                  setPendingDelete({ kind: 'field', id: field.id, name: field.name });
                }}
              />
            )}
            {fieldsApi.error && <p className="form-error">{fieldsApi.error}</p>}
          </article>
        </div>
      )}
      <MetadataFieldFormModal
        open={modalOpen}
        field={editing}
        onClose={() => setModalOpen(false)}
        onSubmit={(payload) => (editing ? fieldsApi.updateField(editing.id, payload) : fieldsApi.createField(payload))}
      />
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        busy={deleting}
        error={deleteError}
        title={pendingDelete?.kind === 'type' ? 'Delete document type' : 'Delete field'}
        message={pendingDelete?.kind === 'type'
          ? `Remove "${pendingDelete?.name || 'this document type'}" and its field definitions? Types that already have documents cannot be deleted.`
          : `Delete "${pendingDelete?.name || 'this field'}" and its saved values?`}
        onCancel={() => {
          setDeleteError('');
          setPendingDelete(null);
        }}
        onConfirm={async () => {
          setDeleting(true);
          setDeleteError('');
          try {
            if (pendingDelete.kind === 'type') {
              await removeType(pendingDelete.id);
              setDocumentTypeId('');
            } else {
              await fieldsApi.removeField(pendingDelete.id);
            }
            setPendingDelete(null);
          } catch (err) {
            setDeleteError(err.message);
          } finally {
            setDeleting(false);
          }
        }}
      />
    </section>
  );
}
