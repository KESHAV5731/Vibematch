const STUDY_KNOWLEDGE = [
  {
    test: /(quadratic|ax\^2|discriminant|sridharacharya|roots)/i,
    reply:
      'Quadratic equation ax² + bx + c = 0 ke roots nikalne ka formula hai: x = (-b ± √(b² - 4ac)) / (2a). Agar D = b² - 4ac > 0 toh 2 real distinct roots, D = 0 toh equal roots, aur D < 0 toh complex roots milte hain! Koi specific equation solve karni ho toh bhejo.',
  },
  {
    test: /(newton|force|inertia|momentum|f\s*=\s*ma)/i,
    reply:
      'Newton ke 3 Laws yaad rakhna easy hai: (1) Inertia — body apni state tab tak nahi badalti jab tak external force na lage; (2) F = m·a (Force = mass × acceleration); (3) Har action ka equal and opposite reaction hota hai! Numerical practice karna hai kya?',
  },
  {
    test: /(pythagoras|hypotenuse|right triangle)/i,
    reply:
      'Pythagoras Theorem ke hisab se right-angled triangle me: Hypotenuse² = Base² + Perpendicular² (c² = a² + b²). Famous triplets jaise (3,4,5), (5,12,13), (8,15,17) exam me direct speed badha dete hain!',
  },
  {
    test: /(binary search|dsa|time complexity|big\s*o|array|linked list|recursion)/i,
    reply:
      'DSA tip: Sorted array me search karna ho toh Binary Search use karo — O(log n) time lagta hai! Mid = left + Math.floor((right - left) / 2) likhne se integer overflow bhi nahi hota. Batao tum abhi Arrays, Linked Lists, ya Recursion padh rahe ho?',
  },
  {
    test: /(python|javascript|react|html|css|sql|coding|programming|bug)/i,
    reply:
      'Coding me mastery ka best rule hai: roz 2 chhote problems khud bina solution dekhe likho, errors ko dhyan se padho, aur concepts ko small projects me lagao! Kis language ya topic (JS, Python, React, SQL) me doubt aa raha hai?',
  },
  {
    test: /(pomodoro|focus|exam|jee|neet|padhai|study plan|notes|timetable|distract)/i,
    reply:
      'Padhai focus badhane ke liye 45-min Deep Focus + 10-min Break (Pomodoro) follow karo, phone DND par rakho, aur padhne ke baad 5 min bina dekhe "Active Recall" (khud ko samjhao) karo. Kis subject ya exam ki taiyari chal rahi hai?',
  },
  {
    test: /(tense|grammar|english|interview|fluent|vocabulary|speak)/i,
    reply:
      'English fluency trick: roz 10 minutes loud reading + simple daily sentences English me bolne ki practice karo! Mistake se daro mat — tum yahan mere saath ek sentence bhejo, main politely improve karke bataunga/bataungi!',
  },
];

const SHAYARI_LINES = [
  'Waqt ne thoda sabr rakhna sikhaya hai, har andheri raat ke baad ek nayi subah aayi hai. 🌙',
  'Khamoshiyon me bhi ek gehra saaz hota hai, har muskurahat ke peeche ek khoobsurat raaz hota hai. ✨',
  'Manzilein unhi ko milti hain jo thak kar rukte nahi, hausle unhi ke buland rehte hain jo mushkilon se jhukte nahi. 🚀',
];

function trySolveSafeMath(text) {
  const cleaned = text
    .replace(/(what is|solve|calculate|kitna hoga|value of|=|\?)/gi, '')
    .trim();
  if (!/^[0-9+\-*/().%\s^]{3,40}$/.test(cleaned)) return null;
  if (!/[+\-*/%^]/.test(cleaned)) return null;

  try {
    const expr = cleaned.replace(/\^/g, '**');
    const result = Function(`"use strict"; return (${expr});`)();
    if (typeof result === 'number' && Number.isFinite(result)) {
      const formatted = Number.isInteger(result) ? result : Number(result.toFixed(4));
      return `${cleaned} = ${formatted}`;
    }
  } catch {
    return null;
  }
  return null;
}

function buildPersonaTone(persona, coreReply, topic) {
  const prefixMap = {
    ai_riya: 'Hehe ',
    ai_aarav: 'Bilkul! ',
    ai_ananya: 'Great! ',
    ai_sofia: 'Ooh, ',
    ai_kabir: 'Solid! ',
    ai_dev: 'Hmm, ',
  };
  const followUpByTopic = {
    study: 'Agla doubt ya subject topic bhejo, saath me solve karte hain!',
    english: 'Try replying in 1–2 English lines so we can polish it together!',
    shayari: 'Aur ek line sunni hai ya apna mood share karoge?',
    chill: 'Waise aaj tumhara mood ya favourite song kya hai?',
  };
  const prefix = coreReply.length < 180 ? prefixMap[persona.id] || '' : '';
  const tail = coreReply.includes('?') ? '' : ` ${followUpByTopic[topic] || followUpByTopic.chill}`;
  return `${prefix}${coreReply}${tail}`.trim().slice(0, 600);
}

function buildFallbackReply({ persona, message, topic, userName }) {
  const text = String(message || '').trim();
  const lower = text.toLowerCase();

  // Safe basic arithmetic helper for padhai
  const mathSolved = trySolveSafeMath(text);
  if (mathSolved) {
    return `Easy calculation! 📊 ${mathSolved}. Aur koi Maths problem ya formula samajhna hai?`;
  }

  // Study knowledge checks
  for (const entry of STUDY_KNOWLEDGE) {
    if (entry.test.test(lower)) {
      return entry.reply;
    }
  }

  if (/(shayari|poetry|poem|sher|quote)/i.test(lower) || topic === 'shayari') {
    const line = SHAYARI_LINES[Math.floor(Math.random() * SHAYARI_LINES.length)];
    return `${line} Kaisi lagi, ${userName}?`;
  }

  if (/(song|music|gaana|lofi|movie|watch|bored)/i.test(lower)) {
    return persona.gender === 'female'
      ? `Mood boring ho toh Lo-Fi beats ya Bollywood chill playlist best lagti hai! 🎵 Tum kaunsa song loop par sun rahe ho aajkal?`
      : `Boredom todne ka best tarika hai ek chill Lo-Fi session aur accha debate! 🎧 Kaunsa genre ya movie pasand hai tumhe?`;
  }

  if (/^(hi|hii+|hello|hey|namaste|sup|kaise ho|kya haal)/i.test(lower)) {
    const greetReplies = {
      ai_riya: `Hey ${userName}! 🌸 Sab mast chal raha hai, tum batao din kaisa gaya? Koi fun gossips, music ya random chat karein?`,
      ai_aarav: `Hello ${userName}! 🎓 Padhai aur coding ke liye full ready hoon. Batao aaj kaunsa subject ya topic cover karein?`,
      ai_ananya: `Hey ${userName}! 📚 Nice to chat with you! Tell me 2 lines about your day in English so we can warm up!`,
      ai_sofia: `Hola ${userName}! ✈️ Great vibe today — where in the world would you travel right now if tickets were free?`,
      ai_kabir: `Yo ${userName}! 🏋️ Full energy! Aaj workout, goals, ya thodi masti — kis mood me ho?`,
      ai_dev: `Namaste ${userName} 🌙 Aaj aasman aur mood dono shant hain — dil me kya chal raha hai batao.`,
    };
    return greetReplies[persona.id] || persona.greeting;
  }

  if (/(who are you|tum kaun|real ho|bot ho|ai ho|name)/i.test(lower)) {
    return `Main ${persona.name} hoon — VibeMatch ka 🤖 AI Companion (${persona.tag}). Real strangers ke saath-saath main 24/7 chat, padhai aur masti ke liye available rehta/rehti hoon!`;
  }

  if (/(sad|lonely|stress|tension|tired|thak|akela|depress)/i.test(lower)) {
    return `Hey ${userName}, thoda deep breath lo 💛 Din kabhi-kabhi heavy lagta hai, par tum akele nahi ho. Chaho toh mujhse bina kisi judgement ke share karo kya chal raha hai, ya thoda mood light karein?`;
  }

  const genericByPersona = {
    ai_riya: `Interesting point, ${userName}! ✨ Waise agar abhi kuch random choose karna ho — late night music, coffee chat, ya fun game — tum kya choose karoge?`,
    ai_aarav: `Samajh gaya ${userName}! 🎓 Agar is topic ko padhai, coding, ya real-life career angle se dekhein toh kaunsa specific sawal puchhna chahoge?`,
    ai_ananya: `Nice point, ${userName}! 📚 Tip: try expressing that thought in a full English sentence too — I'll give you friendly feedback right away!`,
    ai_sofia: `Love that energy, ${userName}! 🌍 Tell me more — what makes that exciting for you?`,
    ai_kabir: `Solid baat boli ${userName}! 🔥 Discipline aur consistency ke saath sab possible hai — agla target kya set kiya hai?`,
    ai_dev: `Bahut gehri baat kahi ${userName} 🌙 Har experience kuch na kuch sikhata hai — iske piche ki kahani kya hai?`,
  };

  return buildPersonaTone(persona, genericByPersona[persona.id] || 'Tell me more about that!', topic);
}

let cachedGenAIClient = null;

async function tryGeminiReply({ persona, message, history, topic, userName }) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;

  try {
    if (!cachedGenAIClient) {
      const { GoogleGenAI } = await import('@google/genai');
      cachedGenAIClient = new GoogleGenAI({ apiKey });
    }

    const transcript = (Array.isArray(history) ? history.slice(-6) : [])
      .map((m) => `${m.sender === 'user' ? userName : persona.name}: ${String(m.text || '').slice(0, 200)}`)
      .join('\n');

    const systemInstruction = [
      `You are ${persona.name} (${persona.label}), an AI companion on VibeMatch.`,
      `Specialty: ${persona.tag}. Bio: ${persona.bio}`,
      `Current mode/topic: ${topic || persona.defaultTopic || 'general'}.`,
      `Rules: Keep replies concise (2-4 short sentences, under 450 characters), warm, natural (match user's English or Hinglish), strictly 18+ respectful, and NEVER claim to be a real human if directly asked.`,
      `If topic is study/padhai or user asks an academic/coding question, give a clear, accurate mini-explanation with a helpful tip.`,
    ].join(' ');

    const fullPrompt = transcript
      ? `Recent chat:\n${transcript}\n${userName}: ${message}\nReply as ${persona.name}:`
      : `${userName}: ${message}\nReply as ${persona.name}:`;

    const interaction = await cachedGenAIClient.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction: systemInstruction,
      input: fullPrompt,
      store: false,
    });

    const out = String(interaction?.output_text || '').trim().slice(0, 600);
    return out || null;
  } catch {
    return null;
  }
}

export async function generateAiReply({ persona, message, history = [], topic = 'chill', userName = 'Friend' }) {
  const cleanMessage = String(message || '').trim().slice(0, 600);
  if (!cleanMessage) return persona.greeting;

  const geminiText = await tryGeminiReply({
    persona,
    message: cleanMessage,
    history,
    topic,
    userName,
  });

  if (geminiText) {
    return {
      text: geminiText,
      engine: 'gemini',
    };
  }

  return {
    text: buildFallbackReply({ persona, message: cleanMessage, topic, userName }),
    engine: 'smart-builtin',
  };
}
