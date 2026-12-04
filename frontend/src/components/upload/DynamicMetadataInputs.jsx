import { DynamicFieldInput } from '../../utils/dynamicFieldRenderer.jsx';

export function DynamicMetadataInputs({ fields, values, errors = {}, onChange }) {
  if (fields.length === 0) {
    return <p className="muted">This document type has no metadata fields.</p>;
  }

  return (
    <div className="stack">
      {fields.map((field) => (
        <label className="field" key={field.id}>
          <span>
            {field.name}
            {field.isRequired ? ' *' : ''}
          </span>
          <DynamicFieldInput
            field={field}
            value={values[field.fieldKey] || ''}
            onChange={(value) => onChange(field.fieldKey, value)}
          />
          {errors[field.fieldKey] && <small className="form-error">{errors[field.fieldKey]}</small>}
        </label>
      ))}
    </div>
  );
}
