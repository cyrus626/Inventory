const currency = import.meta.env.VITE_CURRENCY || "USD";
const moneyFormatter = new Intl.NumberFormat(undefined, { style: "currency", currency });
const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

// The API sends money as strings like "150.00"; this turns them into "$150.00".
export const formatMoney = (value) => moneyFormatter.format(Number(value));

// The API sends times in UTC but without a "Z" ("2026-12-23T10:15:00"). A browser would read
// that as local time and show the wrong hour, so we add the "Z" ourselves.
export function parseApiDate(value) {
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(value);
  return new Date(hasZone ? value : `${value}Z`);
}

export const formatDateTime = (value) => dateTimeFormatter.format(parseApiDate(value));

// For the date filters: the start and end of a calendar day in YOUR timezone,
// converted to the UTC times the API compares against.
export const startOfDayUtc = (day) => new Date(`${day}T00:00:00`).toISOString().slice(0, 19);
export const endOfDayUtc = (day) => new Date(`${day}T23:59:59`).toISOString().slice(0, 19);