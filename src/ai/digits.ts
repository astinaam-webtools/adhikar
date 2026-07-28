const BANGLA_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

/** Map Bengali digits ০-৯ → ASCII 0-9. */
export function mapBanglaDigits(text: string): string {
  return text.replace(/[০-৯]/g, (d) => BANGLA_DIGITS[d] ?? d);
}

/** Insert spaces between letters and digits (e.g. ধারা৫৪ → ধারা ৫৪). */
export function splitLettersAndDigits(text: string): string {
  return text
    .replace(/([\p{L}\p{M}])(\d)/gu, '$1 $2')
    .replace(/(\d)([\p{L}\p{M}])/gu, '$1 $2');
}
