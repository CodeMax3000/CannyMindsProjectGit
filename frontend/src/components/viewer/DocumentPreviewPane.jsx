import { PdfPreview } from './PdfPreview.jsx';
import { ImagePreview } from './ImagePreview.jsx';

export function DocumentPreviewPane({ document }) {
  if (!document) return null;
  const isPdf = document.mimeType === 'application/pdf';
  return (
    <section className="preview-pane">
      {isPdf ? (
        <PdfPreview fileUrl={document.fileUrl} title={document.originalFilename} />
      ) : (
        <ImagePreview fileUrl={document.fileUrl} title={document.originalFilename} />
      )}
    </section>
  );
}
