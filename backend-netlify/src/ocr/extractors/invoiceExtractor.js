import { extractInvoiceNumber } from './invoiceNumber.extractor.js';
import { extractInvoiceDate } from './invoiceDate.extractor.js';
import { extractVendorName } from './vendorName.extractor.js';
import { extractGstNumber } from './gstNumber.extractor.js';
import { extractTotalAmount } from './totalAmount.extractor.js';
import { extractPoNumber } from './poNumber.extractor.js';

export const extractorsByKey = {
  invoice_number: extractInvoiceNumber,
  invoice_no: extractInvoiceNumber,
  inv_number: extractInvoiceNumber,
  invoice_date: extractInvoiceDate,
  inv_date: extractInvoiceDate,
  bill_date: extractInvoiceDate,
  vendor_name: extractVendorName,
  supplier_name: extractVendorName,
  gst_number: extractGstNumber,
  gstin: extractGstNumber,
  gst_no: extractGstNumber,
  total_amount: extractTotalAmount,
  grand_total: extractTotalAmount,
  invoice_total: extractTotalAmount,
  purchase_order_number: extractPoNumber,
  po_number: extractPoNumber,
  po_no: extractPoNumber,
};

export function extractInvoiceFields(text, fields) {
  const found = [];
  for (const field of fields) {
    const extract = extractorsByKey[field.fieldKey];
    if (!extract) continue;
    const value = extract(text || '');
    if (value === null || value === undefined || value === '') continue;
    found.push({ field, value });
  }
  return found;
}
