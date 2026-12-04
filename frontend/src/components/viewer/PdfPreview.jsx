import { resolveFileUrl } from '../../api/client.js';

export function PdfPreview({ fileUrl, title }) {
  return <iframe className="preview-frame" title={title} src={resolveFileUrl(fileUrl)} />;
}
