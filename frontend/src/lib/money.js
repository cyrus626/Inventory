// Money is added up in whole cents, so 0.1 + 0.2 can never go wrong on screen.
export const toCents = (value) => Math.round(Number(value) * 100);
export const isMoney = (value) => /^\d+(\.\d{1,2})?$/.test(value.trim());