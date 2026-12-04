import { useState } from 'react';
import { searchDocuments } from '../api/search.api.js';

export function useMetadataSearch() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);

  const search = async (payload) => {
    setLoading(true);
    setError('');
    setSearched(true);
    try {
      setResults(await searchDocuments(payload));
    } catch (err) {
      setResults([]);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return { results, loading, error, searched, search };
}
