/**
 * Symbol shown before an amount of the given ISO 4217 currency.
 */
export const currencySymbol = (currency: string): string => (currency === 'PEN' ? 'S/' : currency);
