export function MetadataFieldList({ fields, onEdit, onDelete }) {
  if (fields.length === 0) {
    return <p className="muted">No metadata fields yet. Add the first field for this document type.</p>;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Field</th>
            <th>Key</th>
            <th>Type</th>
            <th>Required</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {fields.map((field) => (
            <tr key={field.id}>
              <td>{field.name}</td>
              <td><code>{field.fieldKey}</code></td>
              <td>{field.fieldType}</td>
              <td>{field.isRequired ? 'Yes' : 'No'}</td>
              <td className="row-actions">
                <button type="button" className="btn btn-ghost" onClick={() => onEdit(field)}>Edit</button>
                <button type="button" className="btn btn-ghost" onClick={() => onDelete(field)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
