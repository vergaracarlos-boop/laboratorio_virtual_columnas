/**
 * Serialización y descarga de mediciones de laboratorio en formato CSV (RFC 4180)
 * con BOM UTF-8 para compatibilidad directa con Excel y LibreOffice Calc en español.
 */

export const UTF8_BOM = '\uFEFF';

export function escapeCsvCell(value, delimiter = ',') {
  const text = value === null || value === undefined ? '' : String(value);
  const mustQuote =
    text.includes(delimiter) ||
    text.includes('"') ||
    text.includes('\n') ||
    text.includes('\r');
  if (!mustQuote) {
    return text;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

export function serializeToCsv(columns, rows, { delimiter = ',', includeBom = true } = {}) {
  const validDelimiter = delimiter === ';' ? ';' : ',';
  const headerLine = columns.map((col) => escapeCsvCell(col.label, validDelimiter)).join(validDelimiter);

  const dataLines = rows.map((row) =>
    columns.map((col) => escapeCsvCell(row[col.key], validDelimiter)).join(validDelimiter),
  );

  const body = [headerLine, ...dataLines].join('\r\n') + '\r\n';
  return includeBom ? `${UTF8_BOM}${body}` : body;
}

export function downloadCsvFile(filename, csvContent) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
