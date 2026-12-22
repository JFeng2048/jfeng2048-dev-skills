export function formatters(locale: string, timeZone: string, currency: string) {
  return {
    number: new Intl.NumberFormat(locale).format,
    date: new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone }).format,
    currency: new Intl.NumberFormat(locale, { style: 'currency', currency }).format,
  }
}
