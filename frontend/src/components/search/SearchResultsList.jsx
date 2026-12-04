import { useNavigate } from 'react-router-dom';
import { StatusBadge } from '../common/StatusBadge.jsx';
import { formatDateTime } from '../../utils/formatters.js';

export function SearchResultsList({ results }) {
  const navigate = useNavigate();
  return (
    <div className="results">
      {results.map((result) => (
        <button
          type="button"
          className="result-card"
          key={result.id}
          onClick={() => navigate(`/documents/${result.id}`)}
        >
          <div className="result-head">
            <strong>{result.originalFilename}</strong>
            <StatusBadge status={result.ocrStatus} />
          </div>
          <p className="muted">{formatDateTime(result.uploadedAt)}</p>
          {result.ocrStatus === 'FAILED' && result.ocrError && (
            <p className="form-error">{result.ocrError}</p>
          )}
          <ul>
            {result.metadata.filter((item) => item.value).map((item) => (
              <li key={item.fieldKey}>
                <span>{item.name}</span>
                <strong>{item.value}</strong>
              </li>
            ))}
          </ul>
        </button>
      ))}
    </div>
  );
}
