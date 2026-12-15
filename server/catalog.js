export const GIFTS = [
  { id: 'rose', name: 'Neon Rose', emoji: '🌹', cost: 10, accent: '#f43f5e' },
  { id: 'popcorn', name: 'Cinema Popcorn', emoji: '🍿', cost: 15, accent: '#fbbf24' },
  { id: 'fire', name: 'Vibe Fire', emoji: '🔥', cost: 25, accent: '#f97316' },
  { id: 'crown', name: 'VIP Crown', emoji: '👑', cost: 75, accent: '#eab308' },
  { id: 'diamond', name: 'Cosmic Gem', emoji: '💎', cost: 150, accent: '#38bdf8' },
  { id: 'rocket', name: 'Super Boost', emoji: '🚀', cost: 300, accent: '#a855f7' },
];

export const COIN_PACKS = [
  { id: 'starter', name: 'Starter Pack', coins: 120, priceInr: 49, priceUsd: 0.99, badge: 'Try It' },
  { id: 'popular', name: 'Vibe Pack', coins: 550, priceInr: 149, priceUsd: 2.99, badge: 'Most Popular' },
  { id: 'creator', name: 'Creator Stash', coins: 1500, priceInr: 349, priceUsd: 5.99, badge: 'Best Value' },
  { id: 'whale', name: 'Legend Vault', coins: 4000, priceInr: 799, priceUsd: 12.99, badge: '+33% Bonus' },
];

export const PRO_PLAN = {
  id: 'pro_monthly',
  name: 'VibeMatch Pro',
  priceInr: 199,
  priceUsd: 3.99,
  monthlyBonusCoins: 250,
  perks: [
    'Zero ads between skips',
    'Unlimited Gender VIP filter',
    'Priority matching boost on every search',
    'Unlimited Cinema Watch Party & Vibe Sync',
    '250 bonus coins every month + Pro Neon badge',
  ],
};

export const ECONOMY_COSTS = {
  BOOST_QUEUE: 20,
  VIP_FILTER_SESSION: 15,
  AI_VOICE_UNLOCK: 15,
  DAILY_REWARD_COINS: 35,
  AD_REWARD_COINS: 25,
  WELCOME_COINS: 100,
  REFERRAL_REWARD_REFERRER: 75,
  REFERRAL_REWARD_NEW_USER: 50,
};

export const AI_PERSONAS = [
  {
    id: 'ai_riya',
    name: 'Riya',
    gender: 'female',
    label: 'AI Girl',
    avatar: '🌸',
    entryCoins: 0,
    isFree: true,
    tag: 'Chill, Music & Vibes',
    badge: 'FREE CHAT',
    voiceGender: 'female',
    voicePitch: 1.12,
    voiceRate: 1.0,
    defaultTopic: 'chill',
    bio: 'Friendly college vibe — talk in Hinglish or English about songs, movies, jokes & late-night thoughts.',
    greeting:
      'Heyy! 🌸 Main Riya hoon (AI Companion). Batao aaj mood kaisa hai — chill talks, music vibe, ya koi fun topic start karein?',
  },
  {
    id: 'ai_aarav',
    name: 'Aarav',
    gender: 'male',
    label: 'AI Boy • Study',
    avatar: '🎓',
    entryCoins: 0,
    isFree: true,
    tag: 'Padhai, Coding & Exams',
    badge: 'FREE STUDY AI',
    voiceGender: 'male',
    voicePitch: 0.94,
    voiceRate: 1.0,
    defaultTopic: 'study',
    bio: 'Your 24/7 Study & Tech Mentor — ask Maths, Physics, Coding, DSA, or JEE/College exam tips for free!',
    greeting:
      'Namaste! 🎓 Main Aarav hoon (Study & Coding AI). Maths, Science, Coding/DSA ya exam prep me jo bhi doubt hai puchho!',
  },
  {
    id: 'ai_ananya',
    name: 'Ananya',
    gender: 'female',
    label: 'AI Girl • Study',
    avatar: '📚',
    entryCoins: 0,
    isFree: true,
    tag: 'English & Interview Prep',
    badge: 'FREE STUDY AI',
    voiceGender: 'female',
    voicePitch: 1.08,
    voiceRate: 0.97,
    defaultTopic: 'english',
    bio: 'Practice spoken English, grammar, HR interviews & study discipline cleanly without any judgement.',
    greeting:
      'Hi there! 📚 I am Ananya (AI English & Career Coach). Want to practice English speaking, mock interview Q&As, or study motivation?',
  },
  {
    id: 'ai_sofia',
    name: 'Sofia',
    gender: 'female',
    label: 'AI Girl • VIP',
    avatar: '✈️',
    entryCoins: 20,
    isFree: false,
    tag: 'Global Travel & Languages',
    badge: '20 🪙 • PRO FREE',
    voiceGender: 'female',
    voicePitch: 1.15,
    voiceRate: 1.0,
    defaultTopic: 'chill',
    bio: 'World traveler AI — practice Spanish/French phrases, hear travel stories & enjoy upbeat chats.',
    greeting:
      'Hola friend! ✈️ Sofia here! Tell me your dream country or let us practice fun global phrases together.',
  },
  {
    id: 'ai_kabir',
    name: 'Kabir',
    gender: 'male',
    label: 'AI Boy • VIP',
    avatar: '🏋️',
    entryCoins: 20,
    isFree: false,
    tag: 'Fitness, Confidence & Banter',
    badge: '20 🪙 • PRO FREE',
    voiceGender: 'male',
    voicePitch: 0.88,
    voiceRate: 1.02,
    defaultTopic: 'chill',
    bio: 'High-energy fitness, mindset, daily routine & playful roast banter buddy.',
    greeting:
      'Yo! 🏋️ Kabir here. Gym/fitness tips chahiye, confidence boost, ya thoda friendly roast banter? Shuru karte hain!',
  },
  {
    id: 'ai_dev',
    name: 'Dev',
    gender: 'male',
    label: 'AI Boy • VIP',
    avatar: '🌙',
    entryCoins: 20,
    isFree: false,
    tag: 'Shayari & Late Night Talks',
    badge: '20 🪙 • PRO FREE',
    voiceGender: 'male',
    voicePitch: 0.9,
    voiceRate: 0.94,
    defaultTopic: 'shayari',
    bio: 'Calm midnight listener for Hindi/Urdu shayari, heartfelt talks, and peaceful lo-fi vibes.',
    greeting:
      'Sukoon bhari shaam 🌙 Main Dev hoon. Shayari sunni ho ya dil ki koi baat share karni ho, main yahi hoon.',
  },
];

export const ICEBREAKERS = [
  {
    type: 'would_you_rather',
    prompt: 'Would you rather have free flights for life OR free food at any restaurant forever?',
  },
  {
    type: 'question',
    prompt: 'What is one unpopular opinion you actually defend 100%?',
  },
  {
    type: 'two_truths',
    prompt: 'Play 2 Truths & 1 Lie — send 3 quick facts about yourself and let your stranger guess!',
  },
  {
    type: 'question',
    prompt: 'If you woke up tomorrow with ₹1 Crore / $100K, what is the very first silly thing you would buy?',
  },
  {
    type: 'would_you_rather',
    prompt: 'Would you rather lose your phone for a week OR only eat spicy food for a month?',
  },
  {
    type: 'question',
    prompt: 'Late night chai/coffee talks or 3 AM gaming/music vibes — which side are you on?',
  },
  {
    type: 'question',
    prompt: 'Rate your week from 1 to 10 and drop the funniest moment so far!',
  },
];

export const VIBE_STATIONS = [
  {
    id: 'lofi-study',
    title: 'Late Night Study & Lo-Fi Beats',
    mood: 'Focus / Chill',
    sourceType: 'youtube',
    youtubeId: 'jfKfPfyJRdk',
    bpm: 75,
  },
  {
    id: 'synth-chill',
    title: 'Neon Synthwave Midnight Drive',
    mood: 'Electronic',
    sourceType: 'youtube',
    youtubeId: '4xDzrJKXOOY',
    bpm: 92,
  },
  {
    id: 'desi-lofi',
    title: 'Bollywood Lo-Fi & Rain Ambience',
    mood: 'Desi Chill',
    sourceType: 'lofi',
    youtubeId: '',
    bpm: 70,
  },
  {
    id: 'ambient-piano',
    title: 'Deep Focus Ambient Synth (Offline Ready)',
    mood: 'Study Mode',
    sourceType: 'lofi',
    youtubeId: '',
    bpm: 64,
  },
];

export const ROOM_CATEGORIES = [
  { id: 'all', label: 'All Groups' },
  { id: 'study', label: 'Study & Exams' },
  { id: 'tech', label: 'Tech & Coding' },
  { id: 'career', label: 'Career & Startups' },
  { id: 'music', label: 'Music & Movies' },
  { id: 'gaming', label: 'Gaming' },
  { id: 'chill', label: 'Chill & Chai' },
  { id: 'vip', label: 'VIP Exclusive' },
];

export const DEFAULT_AVATARS = ['⚡', '🦊', '🎧', '🌙', '🔥', '🦄', '👾', '🌊', '🎭', '🪐'];

export const REGIONS = [
  'Global',
  'India',
  'United States',
  'United Kingdom',
  'Canada',
  'Germany',
  'France',
  'Japan',
  'South Korea',
  'Brazil',
  'UAE',
  'Singapore',
  'Australia',
  'Russia',
  'Indonesia',
];

export const LANGUAGES = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'hi', label: 'Hindi / Hinglish', native: 'हिन्दी' },
  { code: 'es', label: 'Spanish', native: 'Español' },
  { code: 'fr', label: 'French', native: 'Français' },
  { code: 'de', label: 'German', native: 'Deutsch' },
  { code: 'ja', label: 'Japanese', native: '日本語' },
  { code: 'ko', label: 'Korean', native: '한국어' },
  { code: 'pt', label: 'Portuguese', native: 'Português' },
  { code: 'ar', label: 'Arabic', native: 'العربية' },
  { code: 'ru', label: 'Russian', native: 'Русский' },
  { code: 'tr', label: 'Turkish', native: 'Türkçe' },
  { code: 'id', label: 'Indonesian', native: 'Bahasa Indonesia' },
  { code: 'zh-CN', label: 'Chinese', native: '中文' },
];
