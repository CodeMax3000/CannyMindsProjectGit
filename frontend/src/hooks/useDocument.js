import { useCallback, useEffect, useState } from 'react';
import { getDocument, retryDocumentOcr, updateDocumentMetadata } from '../api/documents.api.js';

export function useDocument(documentId) {
  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    if (!documentId) return;
    setError('');
    try {
      setDocument(await getDocument(documentId));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    setLoading(true);
    reload();
  }, [reload]);

  const saveMetadata = async (values) => {
    const updated = await updateDocumentMetadata(documentId, values);
    setDocument(updated);
    return updated;
  };

  const retryOcr = async () => {
    const updated = await retryDocumentOcr(documentId);
    setDocument(updated);
    return updated;
  };

  return { document, loading, error, reload, saveMetadata, retryOcr };
}
