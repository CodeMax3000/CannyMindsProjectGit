export function DynamicFieldInput({ field, value, onChange, disabled }) {
  const common = {
    id: `field-${field.fieldKey}`,
    value: value ?? '',
    disabled,
    onChange: (event) => onChange(event.target.value),
  };

  if (field.fieldType === 'DATE') return <input type="date" {...common} />;
  if (field.fieldType === 'NUMBER') return <input type="number" step="0.01" {...common} />;
  if (field.fieldType === 'DROPDOWN') {
    return (
      <select {...common}>
        <option value="">Select</option>
        {(field.options || []).map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    );
  }
  return <input type="text" {...common} />;
}
