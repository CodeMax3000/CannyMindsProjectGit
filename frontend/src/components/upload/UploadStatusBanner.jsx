import { Link } from 'react-router-dom';
import { StatusBadge } from '../common/StatusBadge.jsx';

export function UploadStatusBanner({ document }) {
  if (!document) return null;
  return (
    <div className="banner">
      <div>
        <StatusBadge status={document.ocrStatus} />
        <strong>{document.originalFilename}</strong>
        <p>
          {document.ocrStatus === 'FAILED'
            ? document.ocrError || 'OCR failed.'
            : 'The file is saved. OCR continues in the background, and this page updates when it finishes.'}
        </p>
      </div>
      <Link className="btn btn-primary" to={`/documents/${document.id}`}>Open document</Link>
    </div>
  );
}
