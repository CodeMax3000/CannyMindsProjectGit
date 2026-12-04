import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'path';
import { fileURLToPath } from 'url';
import { runOcrPipeline } from '../src/ocr/ocrPipeline.js';
import { cleanOcrText } from '../src/ocr/textCleaner.js';
import { extractInvoiceFields } from '../src/ocr/extractors/invoiceExtractor.js';
import { extractDocumentFields } from '../src/ocr/extractors/documentExtractor.js';
import { extractInvoiceNumber } from '../src/ocr/extractors/invoiceNumber.extractor.js';
import { extractInvoiceDate } from '../src/ocr/extractors/invoiceDate.extractor.js';
import { extractVendorName } from '../src/ocr/extractors/vendorName.extractor.js';
import { extractGstNumber } from '../src/ocr/extractors/gstNumber.extractor.js';
import { extractTotalAmount } from '../src/ocr/extractors/totalAmount.extractor.js';
import { extractPoNumber } from '../src/ocr/extractors/poNumber.extractor.js';
import { normalizeDate, formatFieldValue, displayValue } from '../src/utils/fieldValueFormatter.js';
import { toFieldKey } from '../src/utils/fieldKeyNormalizer.js';

test('normalizeDate parses ISO, DD/MM/YYYY, DD-MMM-YYYY, and MMM DD YYYY', () => {
  assert.equal(normalizeDate('2026-12-03'), '2026-12-03');
  assert.equal(normalizeDate('03/12/2026'), '2026-12-03');
  assert.equal(normalizeDate('03-Dec-2026'), '2026-12-03');
  assert.equal(normalizeDate('Dec 3, 2026'), '2026-12-03');
  assert.equal(normalizeDate('12/25/2026'), '2026-12-25');
  assert.equal(normalizeDate('invalid-date'), null);
});

test('formatFieldValue and displayValue handle NUMBER, DATE, and TEXT cleanly', () => {
  assert.deepEqual(formatFieldValue('NUMBER', '25,000.50'), {
    valueText: '25000.5',
    valueNumber: 25000.5,
    valueDate: null,
  });
  assert.deepEqual(formatFieldValue('DATE', '03-12-2026'), {
    valueText: '2026-12-03',
    valueNumber: null,
    valueDate: '2026-12-03',
  });
  assert.equal(displayValue('NUMBER', { value_number: '25000.0000' }), '25000');
  assert.equal(displayValue('DATE', { value_date: '2026-12-03' }), '2026-12-03');
});

test('toFieldKey normalizes field names into snake_case keys', () => {
  assert.equal(toFieldKey('Invoice Number'), 'invoice_number');
  assert.equal(toFieldKey('Purchase Order #'), 'purchase_order');
});

test('invoice extractors extract all sample invoice fields accurately', () => {
  const rawText = cleanOcrText(`
    TAX INVOICE
    Vendor Name: ABC Technologies
    Invoice Number: INV-1001
    Invoice Date: 03-Dec-2026
    GST Number: 33ABCDE1234F1Z5
    Purchase Order Number: PO-2026-045
    Subtotal: 21,186.44
    Grand Total: INR 25,000.00
  `);

  assert.equal(extractInvoiceNumber(rawText), 'INV-1001');
  assert.equal(extractInvoiceDate(rawText), '2026-12-03');
  assert.equal(extractVendorName(rawText), 'ABC Technologies');
  assert.equal(extractGstNumber(rawText), '33ABCDE1234F1Z5');
  assert.equal(extractPoNumber(rawText), 'PO-2026-045');
  assert.equal(extractTotalAmount(rawText), 25000);

  const fields = [
    { id: 1, fieldKey: 'invoice_number', fieldType: 'TEXT' },
    { id: 2, fieldKey: 'invoice_date', fieldType: 'DATE' },
    { id: 3, fieldKey: 'vendor_name', fieldType: 'TEXT' },
    { id: 4, fieldKey: 'gst_number', fieldType: 'TEXT' },
    { id: 5, fieldKey: 'total_amount', fieldType: 'NUMBER' },
    { id: 6, fieldKey: 'purchase_order_number', fieldType: 'TEXT' },
  ];
  const mapped = extractInvoiceFields(rawText, fields);
  assert.equal(mapped.length, 6);
  assert.deepEqual(
    mapped.map((item) => [item.field.fieldKey, item.value]),
    [
      ['invoice_number', 'INV-1001'],
      ['invoice_date', '2026-12-03'],
      ['vendor_name', 'ABC Technologies'],
      ['gst_number', '33ABCDE1234F1Z5'],
      ['total_amount', 25000],
      ['purchase_order_number', 'PO-2026-045'],
    ],
  );
});

test('extractors do not invent values when fields are missing', () => {
  const sparse = cleanOcrText('Receipt for office supplies\nSome random text without labels');
  assert.equal(extractInvoiceNumber(sparse), null);
  assert.equal(extractInvoiceDate(sparse), null);
  assert.equal(extractVendorName(sparse), null);
  assert.equal(extractGstNumber(sparse), null);
  assert.equal(extractTotalAmount(sparse), null);
  assert.equal(extractPoNumber(sparse), null);
});

test('extractTotalAmount supports Indian numbering and GST OCR confusion repair', () => {
  assert.equal(extractTotalAmount('Total Amount: Rs. 1,25,000.50'), 125000.5);
  assert.equal(extractGstNumber('GSTIN: 33ABCDE1234F1Z5'), '33ABCDE1234F1Z5');
  assert.equal(extractGstNumber('GST No: 33ABCD01234F1Z5'), '33ABCDO1234F1Z5');
  assert.equal(extractGstNumber('GST No: SSABCDEI234F1Z5'), '55ABCDE1234F1Z5');
  assert.equal(extractGstNumber('GST No: 33ABCDE1234F175'), '33ABCDE1234F1Z5');
});

test('runOcrPipeline extracts all fields from samples/sample-invoice.pdf', async () => {
  const samplePdf = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../../samples/sample-invoice.pdf',
  );
  const raw = await runOcrPipeline({ filePath: samplePdf, mimeType: 'application/pdf' });
  const text = cleanOcrText(raw);
  const fields = [
    { id: 1, fieldKey: 'invoice_number', fieldType: 'TEXT' },
    { id: 2, fieldKey: 'invoice_date', fieldType: 'DATE' },
    { id: 3, fieldKey: 'vendor_name', fieldType: 'TEXT' },
    { id: 4, fieldKey: 'gst_number', fieldType: 'TEXT' },
    { id: 5, fieldKey: 'total_amount', fieldType: 'NUMBER' },
    { id: 6, fieldKey: 'purchase_order_number', fieldType: 'TEXT' },
  ];
  const extracted = extractInvoiceFields(text, fields);
  assert.deepEqual(
    extracted.map((item) => [item.field.fieldKey, item.value]),
    [
      ['invoice_number', 'INV-1001'],
      ['invoice_date', '2026-12-03'],
      ['vendor_name', 'ABC Technologies'],
      ['gst_number', '33ABCDE1234F1Z5'],
      ['total_amount', 25000],
      ['purchase_order_number', 'PO-2026-045'],
    ],
  );
});

test('extractDocumentFields extracts custom fields for newly created document types', () => {
  const rawText = cleanOcrText(`
    MEMORANDUM
    Date: 04/12/2026
    Author: Priya Sharma
    Department: engineering
    Amount: Rs. 1,500.75
  `);

  const fields = [
    { id: 10, name: 'Date', fieldKey: 'date', fieldType: 'DATE' },
    { id: 11, name: 'Author', fieldKey: 'author', fieldType: 'TEXT' },
    { id: 12, name: 'Department', fieldKey: 'department', fieldType: 'DROPDOWN', options: ['HR', 'Engineering', 'Finance'] },
    { id: 13, name: 'Amount', fieldKey: 'amount', fieldType: 'NUMBER' },
    { id: 14, name: 'Reviewer', fieldKey: 'reviewer', fieldType: 'TEXT' },
  ];

  const extracted = extractDocumentFields(rawText, fields);
  assert.deepEqual(
    extracted.map((item) => [item.field.fieldKey, item.value]),
    [
      ['date', '2026-12-04'],
      ['author', 'Priya Sharma'],
      ['department', 'Engineering'],
      ['amount', 1500.75],
    ],
  );
});

test('extractDocumentFields handles inline multi-label lines without bleeding into adjacent fields', () => {
  const rawText = cleanOcrText('Date: 2026-12-04 Author: John Doe');
  const fields = [
    { id: 1, name: 'Date', fieldKey: 'date', fieldType: 'DATE' },
    { id: 2, name: 'Author', fieldKey: 'author', fieldType: 'TEXT' },
  ];
  const extracted = extractDocumentFields(rawText, fields);
  assert.deepEqual(
    extracted.map((item) => [item.field.fieldKey, item.value]),
    [
      ['date', '2026-12-04'],
      ['author', 'John Doe'],
    ],
  );
});
