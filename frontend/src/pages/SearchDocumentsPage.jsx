import { useEffect, useState } from 'react';
import { useDocumentTypes } from '../hooks/useDocumentTypes.js';
import { useMetadataFields } from '../hooks/useMetadataFields.js';
import { useMetadataSearch } from '../hooks/useMetadataSearch.js';
import { DocumentTypeSelector } from '../components/metadata-config/DocumentTypeSelector.jsx';
import { MetadataSearchForm } from '../components/search/MetadataSearchForm.jsx';
import { SearchResultsList } from '../components/search/SearchResultsList.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { LoadingSpinner } from '../components/common/LoadingSpinner.jsx';

export function SearchDocumentsPage() {
  const { types, loading, error } = useDocumentTypes();
  const [documentTypeId, setDocumentTypeId] = useState('');
  const { fields } = useMetadataFields(documentTypeId);
  const [filters, setFilters] = useState([{ fieldKey: '', value: '' }]);
  const [formError, setFormError] = useState('');
  const { results, loading: searching, error: searchError, searched, search } = useMetadataSearch();

  useEffect(() => {
    if (!documentTypeId && types.length > 0) {
      const invoice = types.find((type) => type.slug === 'invoice') || types[0];
      setDocumentTypeId(String(invoice.id));
    }
  }, [types, documentTypeId]);

  useEffect(() => {
    setFilters([{ fieldKey: fields[0]?.fieldKey || '', value: '' }]);
    setFormError('');
  }, [documentTypeId, fields]);

  const submit = (event) => {
    event.preventDefault();
    const active = filters
      .filter((filter) => filter.fieldKey && String(filter.value).trim() !== '')
      .map((filter) => ({ fieldKey: filter.fieldKey, value: filter.value }));
    if (!documentTypeId || active.length === 0) {
      setFormError('Choose a document type and enter at least one metadata value.');
      return;
    }
    setFormError('');
    search({ documentTypeId: Number(documentTypeId), filters: active });
  };

  return (
    <section className="stack page-narrow">
      <header className="page-head">
        <div>
          <p className="eyebrow">Retrieval</p>
          <h1>Search by metadata</h1>
        </div>
      </header>
      <p className="lede">
        Search uses the values stored against each metadata field. Try invoice number INV-1001, vendor ABC Technologies, GST 33ABCDE1234F1Z5, or total 25000 after the sample invoice is processed.
      </p>
      {error && <p className="form-error">{error}</p>}
      {loading ? <LoadingSpinner /> : (
        <div className="card stack">
          <DocumentTypeSelector types={types} value={documentTypeId} onChange={setDocumentTypeId} />
          <MetadataSearchForm fields={fields} filters={filters} onChange={setFilters} onSubmit={submit} loading={searching} />
        </div>
      )}
      {(formError || searchError) && <p className="form-error">{formError || searchError}</p>}
      {searching && <LoadingSpinner label="Searching" />}
      {!searching && searched && results.length === 0 && !searchError && (
        <EmptyState title="No matching documents" message="No saved metadata values matched every filter." />
      )}
      {results.length > 0 && <SearchResultsList results={results} />}
    </section>
  );
}
