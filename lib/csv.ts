// Neutralize spreadsheet formula injection (CSV Injection / CWE-1236)
export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  const trimmedStart = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${trimmedStart.replace(/"/g, '""')}"`;
}
