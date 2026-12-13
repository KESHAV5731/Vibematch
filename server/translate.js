const PHRASE_MAP = {
  hello: {
    en: 'Hello!',
    hi: 'नमस्ते! (Namaste!)',
    es: '¡Hola!',
    fr: 'Bonjour !',
    de: 'Hallo!',
    ja: 'こんにちは！',
    ko: '안녕하세요!',
    pt: 'Olá!',
    ar: 'مرحباً!',
    ru: 'Привет!',
    tr: 'Merhaba!',
    id: 'Halo!',
    'zh-CN': '你好！',
  },
  hi: {
    en: 'Hi!',
    hi: 'हाय! (Hi!)',
    es: '¡Hola!',
    fr: 'Salut !',
    de: 'Hi!',
    ja: 'やあ！',
    ko: '안녕!',
    pt: 'Oi!',
    ar: 'أهلاً!',
    ru: 'Привет!',
    tr: 'Selam!',
    id: 'Hai!',
    'zh-CN': '嗨！',
  },
  'how are you': {
    en: 'How are you?',
    hi: 'आप कैसे हैं? (Kaise ho?)',
    es: '¿Cómo estás?',
    fr: 'Comment ça va ?',
    de: 'Wie geht es dir?',
    ja: 'お元気ですか？',
    ko: '잘 지내세요?',
    pt: 'Tudo bem?',
    ar: 'كيف حالك؟',
    ru: 'Как дела?',
    tr: 'Nasılsın?',
    id: 'Apa kabar?',
    'zh-CN': '你好吗？',
  },
  'kaise ho': {
    en: 'How are you?',
    hi: 'आप कैसे हैं?',
    es: '¿Cómo estás?',
    fr: 'Comment vas-tu ?',
    de: 'Wie geht es dir?',
    ja: 'お元気ですか？',
    ko: '잘 지내요?',
    pt: 'Como você está?',
    ar: 'كيف حالك؟',
  },
  'where are you from': {
    en: 'Where are you from?',
    hi: 'आप कहाँ से हैं?',
    es: '¿De dónde eres?',
    fr: 'D’où viens-tu ?',
    de: 'Woher kommst du?',
    ja: '出身はどこですか？',
    ko: '어디에서 오셨어요?',
    pt: 'De onde você é?',
    ar: 'من أين أنت؟',
  },
  'nice to meet you': {
    en: 'Nice to meet you!',
    hi: 'आपसे मिलकर अच्छा लगा!',
    es: '¡Mucho gusto!',
    fr: 'Ravi de te rencontrer !',
    de: 'Schön, dich kennenzulernen!',
    ja: 'はじめまして！',
    ko: '만나서 반가워요!',
    pt: 'Prazer em conhecer você!',
    ar: 'تشرفت بمعرفتك!',
  },
  hola: {
    en: 'Hello!',
    hi: 'नमस्ते!',
    fr: 'Bonjour !',
    de: 'Hallo!',
    ja: 'こんにちは！',
    ko: '안녕하세요!',
  },
  bonjour: {
    en: 'Hello!',
    hi: 'नमस्ते!',
    es: '¡Hola!',
    de: 'Hallo!',
    ja: 'こんにちは！',
    ko: '안녕하세요!',
  },
  namaste: {
    en: 'Hello / Greetings!',
    hi: 'नमस्ते!',
    es: '¡Hola!',
    fr: 'Bonjour !',
    de: 'Hallo!',
    ja: 'こんにちは！',
    ko: '안녕하세요!',
  },
};

const ALIAS_PHRASES = [
  ['how are u', 'how are you'],
  ['hru', 'how are you'],
  ['kya haal hai', 'how are you'],
  ['aap kaise ho', 'kaise ho'],
  ['hey', 'hi'],
  ['helo', 'hello'],
  ['konnichiwa', 'hello'],
  ['annyeong', 'hi'],
];

function lookupFallback(text, targetLang) {
  const normalized = String(text || '')
    .toLowerCase()
    .replace(/[?!.,]+/g, '')
    .trim();

  const canonical =
    ALIAS_PHRASES.find(([alias]) => alias === normalized)?.[1] || normalized;
  const entry = PHRASE_MAP[canonical];
  if (entry && entry[targetLang]) {
    return {
      translatedText: entry[targetLang],
      detectedLang: 'auto',
      provider: 'built-in',
      isFallback: false,
    };
  }
  return null;
}

export async function translateMessage(text, targetLang = 'en', sourceLang = 'auto') {
  const cleanText = String(text || '').trim().slice(0, 600);
  const target = String(targetLang || 'en').trim();
  if (!cleanText) {
    return { translatedText: '', detectedLang: sourceLang, provider: 'none' };
  }

  // Try live translation endpoint first (2.5s timeout so chat never stalls)
  try {
    const endpoint = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      sourceLang
    )}&tl=${encodeURIComponent(target)}&dt=t&q=${encodeURIComponent(cleanText)}`;

    const res = await fetch(endpoint, {
      signal: AbortSignal.timeout(2500),
      headers: { 'User-Agent': 'VibeMatch-Translator/1.0' },
    });

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.[0])) {
        const translatedText = data[0].map((seg) => seg?.[0] || '').join('').trim();
        if (translatedText) {
          return {
            translatedText,
            detectedLang: data[2] || sourceLang,
            provider: 'live',
            isFallback: false,
          };
        }
      }
    }
  } catch {
    // Offline/sandboxed or rate-limited: fall back gracefully
  }

  const localHit = lookupFallback(cleanText, target);
  if (localHit) return localHit;

  return {
    translatedText: cleanText,
    detectedLang: sourceLang,
    provider: 'passthrough',
    isFallback: true,
  };
}
