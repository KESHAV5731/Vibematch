const BLOCKED_SUBSTRINGS = [
  'fuck',
  'fuk',
  'bitch',
  'whore',
  'slut',
  'pussy',
  'dickhead',
  'cocksuck',
  'asshole',
  'bastard',
  'cunt',
  'nigger',
  'nigga',
  'pornhub',
  'xvideos',
  'xnxx',
  'onlyfans',
  'nudes',
  'sendnude',
  'chutiya',
  'madarchod',
  'bhenchod',
  'behenchod',
  'bhosdike',
  'bhosdi',
  'randi',
  'harami',
  'gaand',
  'lauda',
  'lund',
  'kamina',
  'sexchat',
  'horny',
  'blowjob',
  'handjob',
];

const BLOCKED_EXACT_WORDS = new Set([
  'sex',
  'porn',
  'nude',
  'dick',
  'cock',
  'boobs',
  'tits',
  'rape',
  'chut',
  'gand',
  'loda',
  'kutta',
  'mc',
  'bc',
  'bsdk',
  'admin',
  'moderator',
  'system',
  'official',
  'support',
]);

function normalizeForCheck(str) {
  return str
    .toLowerCase()
    .replace(/@/g, 'a')
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/\$/g, 's')
    .replace(/7/g, 't');
}

export function validateDisplayName(rawName) {
  const cleanName = String(rawName || '')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleanName.length < 2 || cleanName.length > 24) {
    return { ok: false, error: 'Name must be between 2 and 24 characters.' };
  }

  const lettersOnly = cleanName.match(/[a-zA-Z\u0900-\u097F]/g) || [];
  if (lettersOnly.length < 2) {
    return { ok: false, error: 'Please enter a genuine name with at least 2 letters.' };
  }

  if (/(https?:\/\/|www\.|\.com\b|\.in\b|\.net\b|\.org\b|\.xyz\b)/i.test(cleanName)) {
    return { ok: false, error: 'Links and website URLs are not allowed in names.' };
  }

  const normalized = normalizeForCheck(cleanName);
  const compact = normalized.replace(/[^a-z\u0900-\u097F]/g, '');
  const tokens = normalized.split(/[^a-z\u0900-\u097F]+/).filter(Boolean);

  for (const word of BLOCKED_SUBSTRINGS) {
    if (compact.includes(word)) {
      return {
        ok: false,
        error: 'Please choose a genuine, respectful name (no abusive or explicit words).',
      };
    }
  }

  for (const tok of tokens) {
    if (BLOCKED_EXACT_WORDS.has(tok)) {
      return {
        ok: false,
        error: 'Please choose a genuine, respectful name (no abusive, explicit, or reserved words).',
      };
    }
  }

  return { ok: true, cleanName };
}
