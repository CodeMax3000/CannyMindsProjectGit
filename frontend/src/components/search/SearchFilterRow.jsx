import { DynamicFieldInput } from '../../utils/dynamicFieldRenderer.jsx';

export function SearchFilterRow({ fields, filter, canRemove = true, onChange, onRemove }) {
  const selected = fields.find((field) => field.fieldKey === filter.fieldKey);
  return (
    <div className="filter-row">
      <select
        value={filter.fieldKey}
        onChange={(event) => onChange({ ...filter, fieldKey: event.target.value, value: '' })}
      >
        <option value="">Select a field</option>
        {fields.map((field) => (
          <option key={field.id} value={field.fieldKey}>{field.name}</option>
        ))}
      </select>
      {selected ? (
        <DynamicFieldInput
          field={selected}
          value={filter.value}
          onChange={(value) => onChange({ ...filter, value })}
        />
      ) : (
        <input value="" disabled placeholder="Choose a field first" />
      )}
      <button type="button" className="btn btn-ghost" disabled={!canRemove} onClick={onRemove}>Remove</button>
    </div>
  );
}
