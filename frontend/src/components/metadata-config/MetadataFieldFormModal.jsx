import { useEffect, useState } from 'react';
import { DropdownOptionsEditor } from './DropdownOptionsEditor.jsx';

const EMPTY = {
  name: '',
  fieldType: 'TEXT',
  isRequired: false,
  options: [''],
  sortOrder: '',
};

export function MetadataFieldFormModal({ open, field, onClose, onSubmit }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm(field ? {
      name: field.name,
      fieldType: field.fieldType,
      isRequired: field.isRequired,
      options: field.options?.length ? field.options : [''],
      sortOrder: field.sortOrder ?? '',
    } : EMPTY);
  }, [open, field]);

  if (!open) return null;

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSubmit({
        name: form.name.trim(),
        fieldType: form.fieldType,
        isRequired: form.isRequired,
        options: form.fieldType === 'DROPDOWN' ? form.options.map((option) => option.trim()).filter(Boolean) : null,
        ...(form.sortOrder === '' ? {} : { sortOrder: Number(form.sortOrder) }),
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal" onClick={(event) => event.stopPropagation()} onSubmit={submit}>
        <h2>{field ? 'Edit metadata field' : 'Add metadata field'}</h2>
        <label className="field">
          <span>Name</span>
          <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
        </label>
        <label className="field">
          <span>Type</span>
          <select value={form.fieldType} onChange={(event) => setForm({ ...form, fieldType: event.target.value })}>
            <option value="TEXT">Text</option>
            <option value="NUMBER">Number</option>
            <option value="DATE">Date</option>
            <option value="DROPDOWN">Dropdown</option>
          </select>
        </label>
        {form.fieldType === 'DROPDOWN' && (
          <DropdownOptionsEditor options={form.options} onChange={(options) => setForm({ ...form, options })} />
        )}
        <label className="checkbox">
          <input
            type="checkbox"
            checked={form.isRequired}
            onChange={(event) => setForm({ ...form, isRequired: event.target.checked })}
          />
          Required
        </label>
        <label className="field">
          <span>Sort order</span>
          <input
            type="number"
            min="0"
            value={form.sortOrder}
            placeholder="Assigned automatically when blank"
            onChange={(event) => setForm({ ...form, sortOrder: event.target.value })}
          />
        </label>
        {error && <p className="form-error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save field'}</button>
        </div>
      </form>
    </div>
  );
}
