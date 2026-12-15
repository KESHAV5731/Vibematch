import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Bot,
  Check,
  ChevronDown,
  Compass,
  Cookie,
  Copy,
  FileText,
  Flame,
  Globe2,
  HelpCircle,
  Lock,
  Mail,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  VenetianMask,
  X,
} from 'lucide-react';

const FAQ_ITEMS = [
  {
    q: 'Is VibeMatch 100% free and unlimited to chat?',
    a: 'Yes! Random 1-on-1 text, voice, and video chats, Country filters, Vibe Sync watch parties, Auto-Translation, and public Student Groups are completely free with no chat limits. Coins are only used for optional Gender Filters, Priority Queue Boost, and Virtual Gifts.',
  },
  {
    q: 'How does Anonymous Online Chat work?',
    a: 'Turn on Anonymous Mode from the lobby or Quick Chat dock. Strangers will only see a temporary alias like Anonymous #A4B9 and a mask avatar — never your profile nickname, email, or phone number.',
  },
  {
    q: 'Can I chat with people from other countries in my language?',
    a: 'Yes. Select any country in the free Target Country selector and enable Auto-Translate inside chat to automatically translate messages in Hindi, English, Spanish, French, Japanese, Arabic, and more.',
  },
  {
    q: 'How do Video & Voice calls protect my privacy?',
    a: 'Incoming video streams start blurred by default using Safety Video Blur. Voice and video streams use peer-to-peer WebRTC encryption, and every chat has instant End, Next, Block, and Report controls.',
  },
  {
    q: 'How does Delete My Data work?',
    a: 'You have full control over your guest session. Open Privacy & Terms -> Delete My Data anytime to permanently erase your stored profile, friends, direct messages, transactions, and local browser session.',
  },
];

const STARTERS = [
  'If you could teleport anywhere for 24 hours right now, where would you go?',
  'Drop the last song you played on repeat — should we Vibe Sync it?',
  'Late night chai/coffee person or morning hustle person?',
  'What is one movie or web series everyone should watch at least once?',
  'Which skill or exam are you currently grinding for?',
  'Tell me a super unpopular food opinion you strongly defend!',
];

const QUIZ_QUESTIONS = [
  {
    question: 'What kind of vibe are you looking for today?',
    options: [
      { label: '🎵 Music, Songs & Chill Talks', tags: ['music', 'chill'], mode: 'text' },
      { label: '🎓 Study, Coding & Career Prep', tags: ['study', 'coding'], mode: 'text' },
      { label: '🍿 Movies, Anime & Watch Party', tags: ['movies', 'lofi'], mode: 'voice' },
      { label: '🌍 Global Cultures & Languages', tags: ['travel', 'languages'], mode: 'video' },
    ],
  },
  {
    question: 'How do you prefer breaking the ice?',
    options: [
      { label: '🕵️ Anonymous Quick Text First', mode: 'text', anonymous: true },
      { label: '🎧 Voice Hangout (No Camera)', mode: 'voice', anonymous: false },
      { label: '📹 Face-to-Face Video + Safety Blur', mode: 'video', anonymous: false },
    ],
  },
];

const TITLES = {
  about: 'About VibeMatch',
  howItWorks: 'How VibeMatch Works',
  safety: 'Safety Center (18+)',
  faq: 'Frequently Asked Questions',
  security: 'Security & Encryption',
  grievance: 'Contact & Grievance Officer',
  privacy: 'Privacy Policy',
  terms: 'Terms of Service',
  cookies: 'Cookies & Analytics Preferences',
  disclaimer: 'Platform Disclaimer',
  dataRights: 'Your Data Rights & Erasure',
  starters: 'Conversation Starters',
  quiz: 'Vibe & Friend Quiz',
  randomVsPrivate: 'Random Chat vs Private Chat',
  exploreHub: 'Explore VibeMatch',
};

export default function InfoModal({
  section,
  analyticsConsent,
  onSetAnalyticsConsent,
  onDeleteMyData,
  onStartQuickChat,
  onNavigate,
  onOpenPolicy,
  onOpenFeedback,
  onApplyQuizResult,
  onClose,
}) {
  const [openFaq, setOpenFaq] = useState(0);
  const [copiedIdx, setCopiedIdx] = useState(-1);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [quizStep, setQuizStep] = useState(0);
  const [quizPick, setQuizPick] = useState({ tags: ['music', 'chill'], mode: 'text', anonymous: true });

  const handleCopyStarter = (text, idx) => {
    navigator.clipboard?.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(-1), 1600);
  };

  const handleConfirmErase = async () => {
    setDeleting(true);
    try {
      await onDeleteMyData?.();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[105] flex items-center justify-center bg-black/80 p-3 backdrop-blur-md sm:p-4">
      <div className="glass-panel flex max-h-[86vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="h-5 w-5 shrink-0 text-violet-400" />
            <h2 className="truncate font-display text-base font-bold text-white sm:text-lg">
              {TITLES[section] || 'VibeMatch Info'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 overflow-y-auto px-5 py-4 text-xs leading-relaxed text-slate-300 sm:text-sm">
          {section === 'exploreHub' && (
            <div className="space-y-3">
              <p className="text-slate-400">
                Jump straight into any VibeMatch experience or safety guide:
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <QuickCard
                  icon={<VenetianMask className="h-4 w-4 text-cyan-300" />}
                  title="Anonymous Chat"
                  subtitle="Hide your identity"
                  onClick={() => {
                    onClose();
                    onStartQuickChat?.({ anonymous: true, mode: 'text' });
                  }}
                />
                <QuickCard
                  icon={<Globe2 className="h-4 w-4 text-emerald-300" />}
                  title="Random Chat India"
                  subtitle="Free country filter"
                  onClick={() => {
                    onClose();
                    onStartQuickChat?.({ region: 'India', anonymous: false });
                  }}
                />
                <QuickCard
                  icon={<Bot className="h-4 w-4 text-violet-300" />}
                  title="AI Girls, Boys & Study"
                  subtitle="Free chat & padhai help"
                  onClick={() => {
                    onClose();
                    onNavigate?.('ai');
                  }}
                />
                <QuickCard
                  icon={<Users className="h-4 w-4 text-emerald-300" />}
                  title="Community Groups"
                  subtitle="Study & chill rooms"
                  onClick={() => {
                    onClose();
                    onNavigate?.('groups');
                  }}
                />
                <QuickCard
                  icon={<UserCheck className="h-4 w-4 text-pink-300" />}
                  title="Private Friends Chat"
                  subtitle="Mutual Keep matches"
                  onClick={() => {
                    onClose();
                    onNavigate?.('friends');
                  }}
                />
                <QuickCard
                  icon={<MessageSquare className="h-4 w-4 text-fuchsia-300" />}
                  title="Conversation Starters"
                  subtitle="Never run out of topics"
                  onClick={() => onNavigate?.('info:starters')}
                />
                <QuickCard
                  icon={<Compass className="h-4 w-4 text-amber-300" />}
                  title="Friend Vibe Quiz"
                  subtitle="Match your mood"
                  onClick={() => onNavigate?.('info:quiz')}
                />
                <QuickCard
                  icon={<HelpCircle className="h-4 w-4 text-sky-300" />}
                  title="FAQ & How It Works"
                  subtitle="Answers & safety tips"
                  onClick={() => onNavigate?.('info:faq')}
                />
              </div>
            </div>
          )}

          {section === 'faq' && (
            <div className="space-y-2.5">
              {FAQ_ITEMS.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left font-semibold text-white"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition ${
                          open ? 'rotate-180 text-violet-300' : ''
                        }`}
                      />
                    </button>
                    {open && (
                      <div className="border-t border-white/10 px-4 py-3 text-xs text-slate-300">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {section === 'starters' && (
            <div className="space-y-3">
              <p className="text-slate-400">
                Copy any icebreaker opener or launch an anonymous stranger chat right now:
              </p>
              <div className="space-y-2">
                {STARTERS.map((line, i) => (
                  <div
                    key={line}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5"
                  >
                    <p className="text-xs text-slate-100">{line}</p>
                    <button
                      type="button"
                      onClick={() => handleCopyStarter(line, i)}
                      className="shrink-0 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-bold text-cyan-200 hover:bg-white/10"
                    >
                      {copiedIdx === i ? (
                        <Check className="inline h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="inline h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartQuickChat?.({ anonymous: true, mode: 'text' });
                }}
                className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 py-2.5 text-xs font-bold text-white"
              >
                Start Anonymous Text Chat Now →
              </button>
            </div>
          )}

          {section === 'quiz' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-violet-300">
                <span>Step {quizStep + 1} of 2</span>
                <span>Vibe Matcher</span>
              </div>
              <h3 className="font-display text-base font-bold text-white">
                {QUIZ_QUESTIONS[quizStep].question}
              </h3>
              <div className="space-y-2">
                {QUIZ_QUESTIONS[quizStep].options.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      const nextPick = {
                        ...quizPick,
                        ...(opt.tags ? { tags: opt.tags } : {}),
                        ...(opt.mode ? { mode: opt.mode } : {}),
                        ...(typeof opt.anonymous === 'boolean' ? { anonymous: opt.anonymous } : {}),
                      };
                      setQuizPick(nextPick);
                      if (quizStep === 0) {
                        setQuizStep(1);
                      } else {
                        onApplyQuizResult?.(nextPick);
                        onClose();
                      }
                    }}
                    className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-left text-xs font-semibold text-white transition hover:border-violet-400/50 hover:bg-violet-500/15"
                  >
                    <span>{opt.label}</span>
                    <span className="text-violet-300">→</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {section === 'about' && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-violet-400/25 bg-violet-500/10 p-4">
                <p className="font-display text-sm font-bold text-white">
                  One World. Endless Conversations.
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  VibeMatch was built to replace clunky, unsafe stranger sites with a clean,
                  moderated platform where adults can connect globally through Text, Voice, Video,
                  real-time translation, Vibe Sync watch parties, and Student Study Groups.
                </p>
              </div>
              <p>
                Unlike traditional sites, 1-on-1 chats, country filters, and Vibe Sync are{' '}
                <strong className="text-white">100% free without coins</strong>, while optional
                Anonymous Mode hides your name whenever you want extra privacy.
              </p>
            </div>
          )}

          {section === 'howItWorks' && (
            <div className="space-y-3">
              <InfoRow
                num="1"
                title="Pick Mode & Anonymous Option"
                desc="Choose Text, Voice, or Video. Toggle Anonymous Mode ON to chat as Anonymous #XXXX without revealing your profile name."
              />
              <InfoRow
                num="2"
                title="Free Country Filter & Live Translator"
                desc="Match globally or pick a specific country for free. Turn on Auto-Translate inside chat to understand 13+ languages instantly."
              />
              <InfoRow
                num="3"
                title="Vibe Sync, Keep & Student Groups"
                desc="Watch YouTube or play Lo-Fi music together in sync, tap Keep to add mutual friends for Private DM chat, or join community study rooms."
              />
            </div>
          )}

          {section === 'randomVsPrivate' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-cyan-400/25 bg-cyan-500/10 p-4">
                <Flame className="mb-2 h-5 w-5 text-cyan-300" />
                <h3 className="font-display text-sm font-bold text-white">Random Stranger Chat</h3>
                <ul className="mt-2 space-y-1 text-xs text-slate-300">
                  <li>• Instant 1-on-1 matching worldwide</li>
                  <li>• Supports Anonymous Mode (alias mask)</li>
                  <li>• Ephemeral 1-on-1 chat (skip anytime)</li>
                  <li>• Text, Voice, Video & Vibe Sync</li>
                </ul>
              </div>
              <div className="rounded-2xl border border-fuchsia-400/25 bg-fuchsia-500/10 p-4">
                <UserCheck className="mb-2 h-5 w-5 text-fuchsia-300" />
                <h3 className="font-display text-sm font-bold text-white">Private Friends Chat</h3>
                <ul className="mt-2 space-y-1 text-xs text-slate-300">
                  <li>• Unlocks only when BOTH users tap Keep</li>
                  <li>• Saved in your Friends tab for DM anytime</li>
                  <li>• Zero spam from unaccepted strangers</li>
                  <li>• Full block & data deletion control</li>
                </ul>
              </div>
            </div>
          )}

          {section === 'safety' && (
            <div className="space-y-3">
              <div className="flex items-start gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-3.5">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                <div>
                  <p className="font-bold text-white">Multi-Layer 18+ Safety Protection</p>
                  <p className="mt-0.5 text-xs text-slate-300">
                    Video chats launch with Safety Video Blur enabled by default so you decide when
                    to reveal video. One-tap End, Next, Block, and Report tools stay visible at all
                    times.
                  </p>
                </div>
              </div>
              <p>
                Users reported by 5 independent community members are automatically restricted, and
                abusive display names or spam links are blocked at entry.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPolicy?.();
                }}
                className="rounded-xl border border-cyan-400/30 bg-cyan-500/15 px-4 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25"
              >
                Read Full Community Guidelines &amp; Policy →
              </button>
            </div>
          )}

          {section === 'security' && (
            <div className="space-y-3">
              <div className="flex items-start gap-3 rounded-2xl border border-violet-400/25 bg-violet-500/10 p-3.5">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-violet-300" />
                <div>
                  <p className="font-bold text-white">Hardened Platform &amp; P2P Media</p>
                  <p className="mt-0.5 text-xs text-slate-300">
                    Voice and video calls run over encrypted WebRTC peer-to-peer streams. Account
                    actions require cryptographic session tokens (`x-session-token`), strict API
                    and socket rate-limiting, HTTPS HSTS headers, and parameterized database queries.
                  </p>
                </div>
              </div>
              <p>
                1-on-1 random chat messages are relayed live in memory and are not archived to your
                public profile.
              </p>
            </div>
          )}

          {section === 'grievance' && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <div className="flex items-center gap-2 text-white font-bold">
                  <Mail className="h-4 w-4 text-cyan-300" />
                  <span>Contact &amp; Grievance Redressal</span>
                </div>
                <p className="mt-2 text-xs text-slate-300">
                  For safety concerns, abuse reports, legal/takedown requests, or account support:
                </p>
                <p className="mt-2 rounded-xl bg-black/40 px-3 py-2 font-mono text-xs text-cyan-300">
                  Grievance Support: support@vibematch.app
                </p>
                <p className="mt-2 text-[11px] text-slate-400">
                  Typical acknowledgement within 24–48 hours. You can also send instant bug/safety
                  feedback directly inside the app.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFeedback?.();
                }}
                className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 py-2.5 text-xs font-bold text-white"
              >
                Open In-App Feedback &amp; Support Form
              </button>
            </div>
          )}

          {section === 'privacy' && (
            <div className="space-y-2.5">
              <p>
                VibeMatch collects minimal guest session data (chosen nickname, avatar, optional
                region/gender, coin balance, and mutual friends/blocks) to keep your session running.
              </p>
              <p>
                Random 1-on-1 text messages are transmitted live and not permanently logged in chat
                history. Enable Anonymous Mode anytime to conceal your display name during matches.
              </p>
              <p>
                We never sell personal data. You can erase all stored profile, friend, and session
                data anytime via <strong className="text-white">Delete My Data</strong>.
              </p>
            </div>
          )}

          {section === 'terms' && (
            <div className="space-y-2.5">
              <p>
                By using VibeMatch, you confirm that you are <strong className="text-white">18+</strong>{' '}
                and agree to follow respectful conduct rules in all text, voice, video, and group
                sessions.
              </p>
              <p>
                Prohibited actions include harassment, underage participation, non-consensual
                recording, spam/scams, and automated abuse. Accounts violating policies may be
                suspended automatically.
              </p>
            </div>
          )}

          {section === 'cookies' && (
            <div className="space-y-3">
              <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                <Cookie className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                <div>
                  <p className="font-bold text-white">Local Session &amp; Analytics Preferences</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Essential local storage keeps your guest session token, 18+ confirmation, and
                    preferences working. Optional visit analytics never read your private chats.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/40 p-3.5">
                <div>
                  <p className="font-bold text-white">Anonymous Visit Analytics</p>
                  <p className="text-[11px] text-slate-400">
                    Current status:{' '}
                    <span className="font-semibold text-cyan-300">
                      {analyticsConsent === 'allow'
                        ? 'Allowed'
                        : analyticsConsent === 'deny'
                          ? 'Disabled'
                          : 'Not Set'}
                    </span>
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onSetAnalyticsConsent?.('deny')}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                      analyticsConsent === 'deny'
                        ? 'border-white/40 bg-white/15 text-white'
                        : 'border-white/15 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    No
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetAnalyticsConsent?.('allow')}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                      analyticsConsent === 'allow'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-white text-slate-950 hover:bg-slate-200'
                    }`}
                  >
                    Allow
                  </button>
                </div>
              </div>
            </div>
          )}

          {section === 'disclaimer' && (
            <div className="space-y-2.5">
              <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/25 bg-amber-500/10 p-3.5 text-amber-100">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <p className="text-xs">
                  VibeMatch connects independent adult users in real time. Users are solely
                  responsible for their shared messages, audio, video, and external Vibe Sync links.
                </p>
              </div>
              <p>
                Never share passwords, OTPs, financial details, or personal addresses with
                strangers. Use Report and Block immediately if someone breaks community rules.
              </p>
            </div>
          )}

          {section === 'dataRights' && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <div className="flex items-center gap-2 font-bold text-white">
                  <FileText className="h-4 w-4 text-cyan-300" />
                  <span>Right to Access &amp; Erase Your Data</span>
                </div>
                <p className="mt-1.5 text-xs text-slate-300">
                  You can delete your VibeMatch guest profile, friends list, direct messages,
                  wallet history, and local browser session permanently at any time.
                </p>
              </div>

              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/15 py-2.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete My Data Permanently</span>
                </button>
              ) : (
                <div className="space-y-2 rounded-2xl border border-rose-500/40 bg-rose-950/40 p-4">
                  <p className="text-xs font-bold text-rose-200">
                    Are you sure? This will erase your profile, coins, friends, and session data
                    and start a fresh guest session.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="flex-1 rounded-xl border border-white/15 py-2 text-xs font-bold text-slate-200 hover:bg-white/10"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={handleConfirmErase}
                      className="flex-1 rounded-xl bg-rose-600 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50"
                    >
                      {deleting ? 'Deleting...' : 'Yes, Erase Everything'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-white/10 px-5 py-3">
          <button
            onClick={onClose}
            className="rounded-xl bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function QuickCard({ icon, title, subtitle, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-start gap-1.5 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-left transition hover:border-violet-400/40 hover:bg-white/[0.08]"
    >
      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10">{icon}</div>
      <p className="font-display text-xs font-bold text-white">{title}</p>
      <p className="text-[11px] text-slate-400">{subtitle}</p>
    </button>
  );
}

function InfoRow({ num, title, desc }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-violet-500/20 text-xs font-bold text-violet-300">
        {num}
      </span>
      <div>
        <p className="font-bold text-white">{title}</p>
        <p className="mt-0.5 text-xs text-slate-400">{desc}</p>
      </div>
    </div>
  );
}
