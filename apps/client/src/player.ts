/** Player names are for display only. There is no password or online account yet. */
export const NAME_LENGTH = 16;
export const cleanName = (raw: string): string =>
  [...raw.replace(/\s+/g, ' ').replace(/[\p{Cc}\p{Cf}]/gu, '').trim()].slice(0, NAME_LENGTH).join('').trim();
