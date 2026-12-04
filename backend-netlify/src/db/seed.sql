-- Seed the default "Invoice" document type
INSERT INTO document_types (name, slug, description)
VALUES ('Invoice', 'invoice', 'Standard invoice template with key billing and tax fields')
ON CONFLICT (slug) DO NOTHING;

-- Seed default metadata fields for "Invoice"
WITH inv AS (
  SELECT id FROM document_types WHERE slug = 'invoice'
)
INSERT INTO metadata_fields (
  document_type_id,
  name,
  field_key,
  field_type,
  is_required,
  options,
  sort_order
)
SELECT
  inv.id,
  f.name,
  f.field_key,
  f.field_type,
  f.is_required,
  f.options::jsonb,
  f.sort_order
FROM inv
CROSS JOIN (
  VALUES
    ('Invoice Number',        'invoice_number',        'TEXT',   TRUE,  NULL, 1),
    ('Invoice Date',          'invoice_date',          'DATE',   TRUE,  NULL, 2),
    ('Vendor Name',           'vendor_name',           'TEXT',   TRUE,  NULL, 3),
    ('GST Number',            'gst_number',            'TEXT',   FALSE, NULL, 4),
    ('Total Amount',          'total_amount',          'NUMBER', TRUE,  NULL, 5),
    ('Purchase Order Number', 'purchase_order_number', 'TEXT',   FALSE, NULL, 6)
) AS f(name, field_key, field_type, is_required, options, sort_order)
ON CONFLICT (document_type_id, field_key) DO NOTHING;