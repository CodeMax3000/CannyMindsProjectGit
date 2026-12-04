import { SearchFilterRow } from './SearchFilterRow.jsx';

export function MetadataSearchForm({ fields, filters, onChange, onSubmit, loading }) {
  const update = (index, next) => {
    onChange(filters.map((filter, filterIndex) => (filterIndex === index ? next : filter)));
  };

  return (
    <form className="stack" onSubmit={onSubmit}>
      {filters.map((filter, index) => (
        <SearchFilterRow
          key={index}
          fields={fields}
          filter={filter}
          canRemove={filters.length > 1}
          onChange={(next) => update(index, next)}
          onRemove={() => onChange(filters.filter((_, filterIndex) => filterIndex !== index))}
        />
      ))}
      <div className="row-actions">
        <button type="button" className="btn btn-ghost" onClick={() => onChange([...filters, { fieldKey: '', value: '' }])}>
          Add filter
        </button>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Searching…' : 'Search'}
        </button>
      </div>
    </form>
  );
}
