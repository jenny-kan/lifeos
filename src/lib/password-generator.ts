// Pure, dependency-free password generation utilities.
// Uses the Web Crypto API, so it is safe on the client and the server.
//
// Design rule honored throughout the app: generation is ALWAYS user-triggered
// and clearly indicated. Nothing here silently replaces existing input.

export interface PasswordOptions {
  length: number;
  lowercase: boolean;
  uppercase: boolean;
  digits: boolean;
  symbols: boolean;
  avoidAmbiguous: boolean;
}

export const DEFAULT_PASSWORD_OPTIONS: PasswordOptions = {
  length: 16,
  lowercase: true,
  uppercase: true,
  digits: true,
  symbols: true,
  avoidAmbiguous: false,
};

const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz';
const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGITS = '0123456789';
const SYMBOLS = '!@#$%^&*()-_=+[]{}<>?,.;:';
const AMBIGUOUS = new Set([...'Il1O0o|']);

function activePools(options: PasswordOptions): string[] {
  const filter = (chars: string) =>
    options.avoidAmbiguous ? [...chars].filter((c) => !AMBIGUOUS.has(c)).join('') : chars;
  const pools: string[] = [];
  if (options.lowercase) pools.push(filter(LOWERCASE));
  if (options.uppercase) pools.push(filter(UPPERCASE));
  if (options.digits) pools.push(filter(DIGITS));
  if (options.symbols) pools.push(filter(SYMBOLS));
  return pools.filter((pool) => pool.length > 0);
}

function randomIndex(max: number): number {
  if (max <= 1) return 0;
  const buf = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / max) * max;
  let value = 0;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);
  return value % max;
}

export function generatePassword(options: PasswordOptions): string {
  const length = Math.round(Math.max(4, Math.min(128, options.length)));
  const pools = activePools(options);
  if (pools.length === 0) return '';
  const all = pools.join('');
  // Guarantee at least one character from every selected set.
  const chars: string[] = pools.map((pool) => pool[randomIndex(pool.length)]);
  while (chars.length < length) chars.push(all[randomIndex(all.length)]);
  // Fisher-Yates shuffle with secure randomness.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.slice(0, length).join('');
}

export function passwordPoolSize(options: PasswordOptions): number {
  return activePools(options).join('').length;
}

export function passwordEntropyBits(options: PasswordOptions): number {
  const size = passwordPoolSize(options);
  if (size <= 1) return 0;
  return Math.round(options.length * Math.log2(size));
}

export interface PasswordStrength {
  bits: number;
  label: 'Very weak' | 'Weak' | 'Fair' | 'Strong' | 'Excellent';
  score: 0 | 1 | 2 | 3 | 4;
  crackTime: string;
}

export function assessPassword(password: string): PasswordStrength {
  const length = password.length;
  let pool = 0;
  if (/[a-z]/.test(password)) pool += 26;
  if (/[A-Z]/.test(password)) pool += 26;
  if (/[0-9]/.test(password)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(password)) pool += 33;
  const bits = pool > 1 ? Math.round(length * Math.log2(pool)) : 0;
  let label: PasswordStrength['label'] = 'Very weak';
  let score: PasswordStrength['score'] = 0;
  if (bits >= 100) {
    label = 'Excellent';
    score = 4;
  } else if (bits >= 75) {
    label = 'Strong';
    score = 3;
  } else if (bits >= 50) {
    label = 'Fair';
    score = 2;
  } else if (bits >= 30) {
    label = 'Weak';
    score = 1;
  }
  return { bits, label, score, crackTime: crackTimeText(bits) };
}

// Rough offline attack estimate: 10 billion guesses per second.
function crackTimeText(bits: number): string {
  if (bits <= 0) return 'instantly';
  const seconds = Math.pow(2, bits - 1) / 1e10;
  if (seconds < 1) return 'instantly';
  if (seconds < 60) return 'seconds';
  if (seconds < 3600) return 'minutes';
  if (seconds < 86400) return 'hours';
  if (seconds < 31557600) return 'days';
  const years = seconds / 31557600;
  if (years < 1000) return 'years';
  if (years < 1e6) return 'centuries';
  return 'millennia';
}
