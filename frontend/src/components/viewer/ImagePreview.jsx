import { resolveFileUrl } from '../../api/client.js';

export function ImagePreview({ fileUrl, title }) {
  return <img className="preview-image" src={resolveFileUrl(fileUrl)} alt={title} />;
}
