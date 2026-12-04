export function DocumentTypeSelector({ types, value, onChange, disabled }) {
  return (
    <label className="field">
      <span>Document type</span>
      <select value={value || ''} disabled={disabled} onChange={(event) => onChange(event.target.value)}>
        <option value="">Select a document type</option>
        {types.map((type) => (
          <option key={type.id} value={type.id}>{type.name}</option>
        ))}
      </select>
    </label>
  );
}
