// Helpers shared by the step-form pages (leads, properties, deals, visits).

/** Converts a number-input value to `number | undefined` (empty/invalid -> undefined). */
export function toOptionalNumber(value: unknown): number | undefined {
  if (value === '' || value === null || value === undefined) return undefined
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : undefined
}

/** ISO 8601 -> value for `<input type="datetime-local">` (local time). */
export function toLocalInput(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** `<input type="datetime-local">` value -> ISO 8601 with offset. */
export function fromLocalInput(local: string): string {
  return new Date(local).toISOString()
}

/** Keeps only digits (CEP, phone). */
export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '')
}
