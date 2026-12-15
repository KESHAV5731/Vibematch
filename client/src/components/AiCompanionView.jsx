import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bot,
  Coins,
  Crown,
  Lock,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Banner320x50 } from './AdBanner';

const FILTERS = [
  { id: 'all', label: 'All AI' },
  { id: 'girl', label: 'AI Girls 🌸' },
  { id: 'boy', label: 'AI Boys 🎓' },
  { id: 'free', label: 'Free Chat & Study' },
  { id: 'vip', label: 'VIP AI 👑' },
];

const TOPIC_MODES = [
  { id: 'chill', label: 'Chill & Music' },
  { id: 'study', label: 'Padhai & Coding' },
  { id: 'english', label: 'English Practice' },
  { id: 'shayari', label: 'Shayari & Fun' },
];

const QUICK_PROMPTS = [
  'Explain Binary Search in DSA',
  'Solve 25 * 14 + 50',
  'Give me a late night Shayari',
  'Practice English speaking with me',
  'How to focus on padhai?',
];

export default function AiCompanionView({
  user,
  personas = [],
  voiceCost = 15,
  voiceUnlocked = false,
  activePersona,
  messages = [],
  isTyping = false,
  onSelectPersona,
  onLeavePersona,
  onUnlockFeature,
  onSendMessage,
}) {
  const [filter, setFilter] = useState('all');
  const [text, setText] = useState('');
  const [topic, setTopic] = useState('chill');
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const endRef = useRef(null);
  const lastSpokenIdRef = useRef('');

  useEffect(() => {
    if (activePersona?.defaultTopic) {
      setTopic(activePersona.defaultTopic);
    }
  }, [activePersona?.id, activePersona?.defaultTopic]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [activePersona?.id]);

  const speakText = (rawText, persona) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(String(rawText || '').replace(/[\u{1F300}-\u{1FAFF}]/gu, ''));
      const voices = window.speechSynthesis.getVoices() || [];
      const wantedFemale = persona?.voiceGender === 'female';
      const preferred = voices.find((v) =>
        wantedFemale
          ? /female|zira|samantha|heera|priya|google uk english female/i.test(v.name)
          : /male|david|ravi|mark|daniel|google uk english male/i.test(v.name)
      );
      if (preferred) utter.voice = preferred;
      utter.pitch = persona?.voicePitch || 1.0;
      utter.rate = persona?.voiceRate || 1.0;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore browser TTS restriction
    }
  };

  useEffect(() => {
    if (!voiceEnabled || !(voiceUnlocked || user?.isPro) || !activePersona) return;
    const last = messages[messages.length - 1];
    if (last && last.sender === 'ai' && last.id !== lastSpokenIdRef.current) {
      lastSpokenIdRef.current = last.id;
      speakText(last.text, activePersona);
    }
  }, [messages, voiceEnabled, voiceUnlocked, user?.isPro, activePersona]);

  const handleToggleVoice = async () => {
    if (voiceUnlocked || user?.isPro) {
      const next = !voiceEnabled;
      setVoiceEnabled(next);
      if (!next && typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      return;
    }
    const ok = await onUnlockFeature?.('ai_voice', voiceCost);
    if (ok) {
      setVoiceEnabled(true);
    }
  };

  const handleCardClick = async (persona) => {
    if (persona.unlocked || persona.isFree || user?.isPro) {
      onSelectPersona?.(persona);
      return;
    }
    const ok = await onUnlockFeature?.(persona.id, persona.entryCoins);
    if (ok) {
      onSelectPersona?.({ ...persona, unlocked: true });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim() || !activePersona || isTyping) return;
    onSendMessage?.(activePersona.id, text, topic);
    setText('');
  };

  if (activePersona) {
    const canSpeak = voiceUnlocked || Boolean(user?.isPro);
    return (
      <div className="mx-auto w-full max-w-4xl overflow-x-clip px-3 py-5 sm:px-4">
        {/* Top Chat Header */}
        <div className="glass-card mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onLeavePersona}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-200 hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/30 to-cyan-500/30 text-2xl">
              {activePersona.avatar}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="truncate font-display text-sm font-bold text-white sm:text-base">
                  {activePersona.name}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
                  <Bot className="h-3 w-3" /> {activePersona.label}
                </span>
              </div>
              <p className="truncate text-[11px] text-slate-400">{activePersona.tag}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleVoice}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
              canSpeak && voiceEnabled
                ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md'
                : canSpeak
                  ? 'border border-emerald-400/35 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                  : 'border border-amber-400/35 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
            }`}
          >
            {canSpeak ? (
              voiceEnabled ? (
                <>
                  <Volume2 className="h-4 w-4" />
                  <span>AI Voice ON</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4" />
                  <span>AI Voice OFF</span>
                </>
              )
            ) : (
              <>
                <Lock className="h-3.5 w-3.5" />
                <span>Unlock AI Voice ({voiceCost} 🪙)</span>
              </>
            )}
          </button>
        </div>

        {/* Mood / Study Mode Switcher */}
        <div className="mb-3 flex flex-wrap gap-1.5">
          {TOPIC_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setTopic(m.id)}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                topic === m.id
                  ? 'bg-white text-slate-950'
                  : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Chat Container */}
        <div className="glass-card flex h-[510px] flex-col overflow-hidden rounded-2xl">
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            <div className="mx-auto max-w-md rounded-xl border border-cyan-400/20 bg-cyan-500/10 px-3 py-1.5 text-center text-[11px] text-cyan-200">
              Chatting with <strong>{activePersona.name} (🤖 AI Companion)</strong> • Chat is free
              {!canSpeak && ` • Unlock Voice Replies for ${voiceCost} Coins (or Pro)`}
            </div>

            {messages.map((m) => {
              const mine = m.sender === 'user';
              return (
                <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[85%] break-words [overflow-wrap:anywhere] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed sm:text-sm ${
                      mine
                        ? 'rounded-br-sm bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white'
                        : 'rounded-bl-sm border border-white/10 bg-white/[0.06] text-slate-100'
                    }`}
                  >
                    <p>{m.text}</p>
                    {!mine && (
                      <div className="mt-1.5 flex items-center justify-between gap-3 border-t border-white/10 pt-1 text-[10px] text-slate-400">
                        <span>{m.engine === 'gemini' ? 'Gemini AI' : 'VibeAI'}</span>
                        <button
                          type="button"
                          onClick={async () => {
                            if (canSpeak) {
                              speakText(m.text, activePersona);
                            } else {
                              const ok = await onUnlockFeature?.('ai_voice', voiceCost);
                              if (ok) {
                                setVoiceEnabled(true);
                                speakText(m.text, activePersona);
                              }
                            }
                          }}
                          className="inline-flex items-center gap-1 font-bold text-cyan-300 hover:underline"
                        >
                          <Volume2 className="h-3 w-3" />
                          <span>{canSpeak ? 'Listen' : `Voice (${voiceCost} 🪙)`}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-3.5 py-2 text-xs text-slate-400">
                  {activePersona.name} 🤖 is typing...
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick Study & Fun Prompts */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-white/10 bg-black/25 px-3 py-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onSendMessage?.(activePersona.id, q, topic)}
                className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-slate-300 hover:border-cyan-400/40 hover:text-white"
              >
                {q}
              </button>
            ))}
          </div>

          {!user?.isPro && (
            <div className="border-t border-white/10 bg-black/40 px-3 py-2">
              <Banner320x50 />
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-white/10 bg-black/40 p-3"
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Ask ${activePersona.name} (padhai, coding, music, chill)...`}
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none sm:text-sm"
            />
            <button
              type="submit"
              disabled={!text.trim() || isTyping}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  const filtered = personas.filter((p) => {
    if (filter === 'girl') return p.gender === 'female';
    if (filter === 'boy') return p.gender === 'male';
    if (filter === 'free') return p.isFree;
    if (filter === 'vip') return !p.isFree;
    return true;
  });

  return (
    <div className="mx-auto w-full max-w-6xl overflow-x-clip px-3 py-6 sm:px-4">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/15 px-3 py-1 text-[11px] font-bold text-cyan-200">
            <Sparkles className="h-3.5 w-3.5" />
            <span>AI Girls • AI Boys • Free Study &amp; Chat Bots</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Chat with 24/7 AI Companions 🤖
          </h1>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Text chatting &amp; <strong className="text-emerald-300">Padhai / Coding Help</strong>{' '}
            are <strong>100% Free</strong> on starter AI bots. Unlock VIP personas or{' '}
            <strong className="text-amber-300">AI Voice Replies ({voiceCost} 🪙)</strong> with free
            earned coins or Pro!
          </p>
        </div>

        <div className="glass-card flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs">
          <BookOpen className="h-4 w-4 text-emerald-300" />
          <span className="font-semibold text-slate-200">
            Voice Reply:{' '}
            <strong className="text-amber-300">
              {voiceUnlocked || user?.isPro ? 'UNLOCKED ✓' : `${voiceCost} Coins / Pro Free`}
            </strong>
          </span>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              filter === f.id
                ? 'bg-white text-slate-950'
                : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Personas Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((p) => {
          const isOpen = p.isFree || p.unlocked || Boolean(user?.isPro);
          return (
            <div
              key={p.id}
              className="glass-card flex min-w-0 flex-col justify-between rounded-2xl p-5 transition hover:border-violet-400/40"
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/25 to-fuchsia-500/25 text-2xl">
                      {p.avatar}
                    </div>
                    <div>
                      <h2 className="font-display text-base font-bold text-white">{p.name}</h2>
                      <p className="text-[11px] font-semibold text-cyan-300">{p.label}</p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      p.isFree
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : user?.isPro
                          ? 'bg-fuchsia-500/20 text-fuchsia-200'
                          : 'bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {p.isFree ? 'FREE' : user?.isPro ? 'PRO FREE' : `${p.entryCoins} 🪙`}
                  </span>
                </div>

                <p className="mb-1.5 text-xs font-bold text-violet-200">{p.tag}</p>
                <p className="text-xs leading-relaxed text-slate-400">{p.bio}</p>
              </div>

              <button
                type="button"
                onClick={() => handleCardClick(p)}
                className={`mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                  isOpen
                    ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white hover:brightness-110'
                    : 'border border-amber-400/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                }`}
              >
                {isOpen ? (
                  <>
                    <Bot className="h-4 w-4" />
                    <span>Chat Free with {p.name} →</span>
                  </>
                ) : (
                  <>
                    {user?.isPro ? <Crown className="h-4 w-4" /> : <Coins className="h-4 w-4" />}
                    <span>Unlock {p.name} ({p.entryCoins} Coins)</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {!user?.isPro && (
        <div className="mt-6 flex flex-col items-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.02] p-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Sponsored
          </span>
          <Banner320x50 />
        </div>
      )}
    </div>
  );
}
