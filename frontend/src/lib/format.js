const currency = import.meta.env.VITE_CURRENCY || "USD";
const formatter = new Intl.NumberFormat(undefined, { style: "currency", currency });

// The API sends money as strings like "150.00"; this turns them into "$150.00".
export const formatMoney = (value) => formatter.format(Number(value));