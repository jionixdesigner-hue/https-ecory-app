/** Signup rules shared by the form. The database enforces the same name/contact rule. */

const BN_DIGITS = /[০-৯]/g;
const toAscii = (value: string) => value.replace(BN_DIGITS, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));

/** Letters only: digits, spaces and punctuation do not count towards a name. */
export function nameLetters(raw: string): number {
  return raw.trim().replace(/[\s\p{P}\p{S}\p{N}]/gu, "").length;
}

/** A real name has at least two letters, is not one letter repeated, and fits 100 characters. */
export function isRealName(raw: string): boolean {
  const name = raw.trim();
  if (name.length > 100 || nameLetters(name) < 2) return false;
  const letters = name.replace(/[\s\p{P}\p{S}\p{N}]/gu, "");
  return !/^(.)\1+$/u.test(letters);
}

/** Bangladeshi mobile: 013–019 operators, 11 digits. */
export function isBdMobile(raw: string): boolean {
  return /^01[3-9]\d{8}$/.test(toAscii(raw).replace(/[\s()+-]/g, "").replace(/^88(?=01)/, ""));
}

/** An email with a real-looking domain (name@domain.tld, tld of 2+ letters). */
export function isRealEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[A-Za-z]{2,}$/.test(raw.trim());
}

/** An address needs a few letters, not only numbers or symbols. */
export function isRealAddress(raw: string): boolean {
  const value = raw.trim();
  return value.length >= 5 && nameLetters(value) >= 3;
}
