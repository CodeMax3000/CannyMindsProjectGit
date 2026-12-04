import { extractEmbeddedPdfText, pdfToImageBuffers } from './pdfToImages.js';
import { recognizeImage } from './tesseractRunner.js';

function meaningfulText(text) {
  return String(text || '').replace(/\s/g, '').length >= 20;
}

export async function runOcrPipeline({ filePath, mimeType }) {
  if (mimeType !== 'application/pdf') {
    return recognizeImage(filePath);
  }

  let embedded = '';
  try {
    embedded = await extractEmbeddedPdfText(filePath);
  } catch (error) {
    embedded = '';
    console.error('PDF text extraction failed:', error.message);
  }

  if (meaningfulText(embedded)) return embedded;

  let images = [];
  try {
    images = await pdfToImageBuffers(filePath);
  } catch (error) {
    if (embedded.trim()) return embedded;
    throw new Error(`Could not read this PDF for OCR: ${error.message}`);
  }

  if (images.length === 0) {
    if (embedded.trim()) return embedded;
    throw new Error('The PDF has no pages to read');
  }

  const pages = [];
  for (const image of images) {
    pages.push(await recognizeImage(image));
  }
  return [embedded, ...pages].filter((part) => part && part.trim()).join('\n');
}
