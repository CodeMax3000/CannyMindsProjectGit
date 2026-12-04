import { DynamicFieldInput } from '../../utils/dynamicFieldRenderer.jsx';
import { sourceLabel } from '../../utils/formatters.js';

export function EditableFieldRow({ field, value, error, onChange }) {
  const label = sourceLabel(field.source);
  return (
    <label className="field">
      <span className="field-label-row">
        <span>
          {field.name}
          {field.isRequired ? ' *' : ''}
        </span>
        {label && <em className="source-pill">{label}</em>}
      </span>
      <DynamicFieldInput field={field} value={value} onChange={onChange} />
      {error && <small className="form-error">{error}</small>}
    </label>
  );
}
