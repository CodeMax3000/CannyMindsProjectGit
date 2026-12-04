import { HttpError } from './asyncHandler.js';

const MONTHS = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

function expandYear(year) {
  return year < 100 ? year + (year >= 70 ? 1900 : 2000) : year;
}

export function normalizeDate(input) {
  if (input === null || input === undefined || String(input).trim() === '') return null;
  const raw = String(input).trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return toIso(...raw.split('-').map(Number));
  }

  const yearFirst = raw.match(/^(\d{4})[/. -](\d{1,2})[/. -](\d{1,2})$/);
  if (yearFirst) {
    return toIso(Number(yearFirst[1]), Number(yearFirst[2]), Number(yearFirst[3]));
  }

  const dayFirst = raw.match(/^(\d{1,2})[/. -](\d{1,2})[/. -](\d{2,4})$/);
  if (dayFirst) {
    const first = Number(dayFirst[1]);
    const second = Number(dayFirst[2]);
    const year = expandYear(Number(dayFirst[3]));
    if (second > 12 && first <= 12) {
      return toIso(year, first, second);
    }
    return toIso(year, second, first);
  }

  const dayMonthName = raw.match(/^(\d{1,2})(?:st|nd|rd|th)?[/. -]+([A-Za-z]{3,9}),?[/. -]+(\d{2,4})$/);
  if (dayMonthName) {
    const month = MONTHS[dayMonthName[2].toLowerCase()];
    if (month) {
      return toIso(expandYear(Number(dayMonthName[3])), month, Number(dayMonthName[1]));
    }
  }

  const monthNameDay = raw.match(/^([A-Za-z]{3,9})[/. -]+(\d{1,2})(?:st|nd|rd|th)?,?[/. -]+(\d{2,4})$/);
  if (monthNameDay) {
    const month = MONTHS[monthNameDay[1].toLowerCase()];
    if (month) {
      return toIso(expandYear(Number(monthNameDay[3])), month, Number(monthNameDay[2]));
    }
  }

  return null;
}

function toIso(year, month, day) {
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function formatNumber(value) {
  if (value === null || value === undefined || value === '') return '';
  const number = Number(value);
  if (!Number.isFinite(number)) return String(value);
  return String(number);
}

export function formatFieldValue(fieldType, raw) {
  if (raw === null || raw === undefined || String(raw).trim() === '') {
    return { valueText: null, valueNumber: null, valueDate: null };
  }

  if (fieldType === 'NUMBER') {
    const number = Number(String(raw).replace(/,/g, '').trim());
    if (!Number.isFinite(number)) {
      throw new HttpError(400, 'Enter a valid number');
    }
    return { valueText: formatNumber(number), valueNumber: number, valueDate: null };
  }

  if (fieldType === 'DATE') {
    const iso = normalizeDate(raw);
    if (!iso) throw new HttpError(400, 'Enter a valid date');
    return { valueText: iso, valueNumber: null, valueDate: iso };
  }

  return { valueText: String(raw).trim(), valueNumber: null, valueDate: null };
}

export function displayValue(fieldType, row) {
  if (!row) return '';
  if (fieldType === 'NUMBER') return formatNumber(row.value_number ?? row.valueNumber);
  if (fieldType === 'DATE') {
    const value = row.value_date ?? row.valueDate;
    if (!value) return '';
    if (value instanceof Date) return value.toISOString().slice(0, 10);
    return String(value).slice(0, 10);
  }
  return row.value_text ?? row.valueText ?? '';
}

export function hasStoredValue(row) {
  if (!row) return false;
  return [row.value_text, row.value_number, row.value_date, row.valueText, row.valueNumber, row.valueDate]
    .some((value) => value !== null && value !== undefined && String(value) !== '');
}
