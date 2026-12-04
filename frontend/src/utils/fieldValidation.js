export function validateMetadata(fields, values, { enforceRequired = false } = {}) {
  const errors = {};
  fields.forEach((field) => {
    const raw = values[field.fieldKey];
    const empty = raw === undefined || raw === null || String(raw).trim() === '';
    if (enforceRequired && field.isRequired && empty) {
      errors[field.fieldKey] = `${field.name} is required`;
      return;
    }
    if (empty) return;
    if (field.fieldType === 'NUMBER' && !Number.isFinite(Number(String(raw).replace(/,/g, '')))) {
      errors[field.fieldKey] = 'Enter a valid number';
    }
    if (field.fieldType === 'DATE' && !/^\d{4}-\d{2}-\d{2}$/.test(String(raw))) {
      errors[field.fieldKey] = 'Enter a valid date';
    }
    if (field.fieldType === 'DROPDOWN' && !(field.options || []).includes(String(raw))) {
      errors[field.fieldKey] = 'Choose one of the configured options';
    }
  });
  return errors;
}
