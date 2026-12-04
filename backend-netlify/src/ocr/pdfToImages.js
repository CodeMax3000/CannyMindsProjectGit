import { readFile } from 'fs/promises';
import { createRequire } from 'module';
import path from 'path';

const localRequire = import.meta.url
  ? createRequire(import.meta.url)
  : createRequire(path.join(process.cwd(), 'package.json'));

async function extractWithPdfJs(buffer) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const document = await pdfjs.getDocument({
    data: new Uint8Array(buffer),
    verbosity: 0,
  }).promise;

  const pages = [];
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    let lastY = null;
    let text = '';
    for (const item of content.items) {
      const y = item.transform?.[5];
      if (lastY !== null && y !== lastY) {
        text += '\n';
      } else if (text && !text.endsWith('\n') && !text.endsWith(' ')) {
        text += ' ';
      }
      text += item.str;
      lastY = y ?? lastY;
    }
    pages.push(text);
  }
  return pages.join('\n\n');
}

export async function extractEmbeddedPdfText(filePath) {
  const buffer = await readFile(filePath);
  try {
    const pdfParse = localRequire('pdf-parse/lib/pdf-parse.js');
    const result = await pdfParse(buffer);
    if (result?.text?.trim()) return result.text;
  } catch {
    // Fall back to pdfjs-dist when legacy pdf-parse rejects modern or minimal XRef tables.
  }
  return extractWithPdfJs(buffer);
}

export async function pdfToImageBuffers(filePath) {
  const { pdf } = await import('pdf-to-img');
  const document = await pdf(filePath, { scale: 2 });
  const images = [];
  for await (const page of document) {
    images.push(Buffer.from(page));
  }
  return images;
}
