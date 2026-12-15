import { useEffect, useState } from 'react';
import {
  BookOpen,
  Bot,
  Check,
  Copy,
  Crown,
  Filter,
  Gift,
  Headphones,
  MessageSquare,
  Music2,
  Play,
  Plus,
  Rocket,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
  VenetianMask,
  Video,
  X,
  Zap,
} from 'lucide-react';
import AdBanner, { Banner320x50 } from './AdBanner';

const TRENDING_TAGS = [
  'Study',
  'Coding',
  'Music',
  'Movies',
  'Late Night',
  'Gaming',
  'Startups',
  'Cricket',
];

const MODES = [
  {
    id: 'text',
    title: 'Smart Text',
    subtitle: 'Instant chat + icebreaker games',
    icon: MessageSquare,
    gradient: 'from-emerald-500/20 to-teal-500/20',
    ring: 'ring-emerald-400/50',
  },
  {
    id: 'voice',
    title: 'Voice + Text',
    subtitle: 'Camera-free crystal clear audio calls',
    icon: Headphones,
    gradient: 'from-cyan-500/20 to-blue-500/20',
    ring: 'ring-cyan-400/50',
  },
  {
    id: 'video',
    title: 'Video + Text',
    subtitle: 'Live face-to-face cam with safety blur',
    icon: Video,
    gradient: 'from-violet-500/20 to-fuchsia-500/20',
    ring: 'ring-violet-400/50',
  },
];

export default function MatchLobby({
  user,
  stats,
  regions = [],
  costs = {},
  isSearching,
  mode,
  setMode,
  interests,
  setInterests,
  wantGender,
  setWantGender,
  wantRegion,
  setWantRegion,
  useBoost,
  setUseBoost,
  anonymousMode,
  setAnonymousMode,
  friendsCount = 0,
  onStartMatch,
  onCancelMatch,
  onOpenAi,
  onOpenAiFallback,
  onOpenGroups,
  onOpenFriends,
  onOpenInfo,
  onOpenPro,
  onOpenReferral,
  onOpenPolicy,
  onWatchRewardAd,
}) {
  const [tagInput, setTagInput] = useState('');
  const [copiedRef, setCopiedRef] = useState(false);
  const [showAiFallback, setShowAiFallback] = useState(false);

  useEffect(() => {
    if (!isSearching) {
      setShowAiFallback(false);
      return undefined;
    }
    const timer = setTimeout(() => setShowAiFallback(true), 8000);
    return () => clearTimeout(timer);
  }, [isSearching]);

  const handleCopyLink = () => {
    const code = user?.referralCode || '';
    const link = code ? `${window.location.origin}/?ref=${code}` : window.location.origin;
    navigator.clipboard?.writeText(link);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const addTag = (tag) => {
    const clean = tag.trim().toLowerCase();
    if (!clean || interests.includes(clean) || interests.length >= 6) return;
    setInterests([...interests, clean]);
    setTagInput('');
  };

  const removeTag = (tag) => {
    setInterests(interests.filter((t) => t !== tag));
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
    }
  };

  const sessionCost = user?.isPro
    ? 0
    : (wantGender !== 'any' ? costs.VIP_FILTER_SESSION || 15 : 0) +
      (useBoost ? costs.BOOST_QUEUE || 20 : 0);

  return (
    <div className="mx-auto w-full max-w-6xl overflow-x-clip px-3 py-5 sm:px-4 sm:py-10">
      {/* Hero Grid */}
      <div className="animate-fade-up grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Interactive Configurator */}
        <div className="min-w-0 space-y-5 lg:col-span-7">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-200 sm:text-xs">
                <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-emerald-400" />
                <span>100% FREE &amp; UNLIMITED RANDOM CHATS</span>
              </div>
              <button
                type="button"
                onClick={() => setAnonymousMode?.(!anonymousMode)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition sm:text-xs ${
                  anonymousMode
                    ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-100'
                    : 'border-violet-400/25 bg-violet-500/10 text-violet-200 hover:bg-violet-500/20'
                }`}
              >
                <VenetianMask className="h-3.5 w-3.5 text-cyan-300" />
                <span>{anonymousMode ? 'Anonymous Mode: ON' : 'Anonymous Online Chat'}</span>
              </button>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Meet strangers.{' '}
              <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-300 bg-clip-text text-transparent">
                Match the vibe.
              </span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Tap once for unlimited live stranger chats — unlock{' '}
              <strong className="text-white">Music & Movie Vibe Sync</strong>, play icebreakers, or
              join live <strong className="text-white">Student Discussion Groups</strong>.
            </p>

            {/* Eye-catching Quick Feature Pills */}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onOpenInfo?.('starters')}
                className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/[0.08]"
              >
                💬 Conversation Starters
              </button>
              <button
                type="button"
                onClick={() => onOpenInfo?.('quiz')}
                className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-violet-400/40 hover:bg-white/[0.08]"
              >
                🎯 Friend Vibe Quiz
              </button>
              <button
                type="button"
                onClick={onOpenGroups}
                className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-emerald-400/40 hover:bg-white/[0.08]"
              >
                🎓 Student Groups
              </button>
              <button
                type="button"
                onClick={onOpenFriends}
                className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-fuchsia-400/40 hover:bg-white/[0.08]"
              >
                💚 Private Chat {friendsCount > 0 ? `(${friendsCount})` : ''}
              </button>
            </div>
          </div>

          {/* Mode Selector Cards */}
          <div className="grid gap-3 sm:grid-cols-3">
            {MODES.map((m) => {
              const Icon = m.icon;
              const selected = mode === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition duration-200 ${
                    selected
                      ? `border-transparent bg-gradient-to-br ${m.gradient} ring-2 ${m.ring} shadow-lg`
                      : 'border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                        selected ? 'bg-white/15 text-white' : 'bg-white/5 text-slate-300'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    {selected && (
                      <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                    )}
                  </div>
                  <p className="font-display text-sm font-bold text-white">{m.title}</p>
                  <p className="mt-1 text-xs leading-snug text-slate-400">{m.subtitle}</p>
                </button>
              );
            })}
          </div>

          {/* Interests Picker */}
          <div className="glass-card rounded-2xl p-4 sm:p-5">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Your Vibe & Interests (Optional)
              </label>
              <span className="text-[11px] text-slate-400">{interests.length}/6 tags</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-black/40 p-2.5">
              {interests.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full border border-violet-400/30 bg-violet-500/20 px-2.5 py-1 text-xs font-semibold text-violet-100"
                >
                  #{tag}
                  <button
                    onClick={() => removeTag(tag)}
                    className="rounded-full p-0.5 hover:bg-white/15"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                placeholder="Type interest + Enter (e.g. coding, music, jee)..."
                className="min-w-0 w-full flex-1 bg-transparent px-1 py-1 text-xs text-white placeholder:text-slate-500 focus:outline-none sm:min-w-[160px]"
              />
              {tagInput.trim() && (
                <button
                  onClick={() => addTag(tagInput)}
                  className="rounded-lg bg-white/10 p-1 text-white hover:bg-white/20"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {TRENDING_TAGS.map((tag) => {
                const active = interests.includes(tag.toLowerCase());
                return (
                  <button
                    key={tag}
                    onClick={() => (active ? removeTag(tag.toLowerCase()) : addTag(tag))}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                      active
                        ? 'bg-violet-500/30 text-violet-200 ring-1 ring-violet-400/40'
                        : 'border border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    + {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Anonymous Chat Toggle Card */}
          <button
            type="button"
            onClick={() => setAnonymousMode?.(!anonymousMode)}
            className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition ${
              anonymousMode
                ? 'border-cyan-400/50 bg-gradient-to-r from-cyan-500/15 to-violet-500/15 shadow-lg shadow-cyan-500/10'
                : 'border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  anonymousMode ? 'bg-cyan-400/20 text-cyan-300' : 'bg-white/10 text-slate-300'
                }`}
              >
                <VenetianMask className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="font-display text-xs font-bold text-white sm:text-sm">
                    Anonymous Online Chat
                  </p>
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    FREE
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  {anonymousMode
                    ? 'Active: Strangers see Anonymous #XXXX instead of your name'
                    : 'Tap to hide your nickname & chat 100% anonymously'}
                </p>
              </div>
            </div>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${
                anonymousMode
                  ? 'bg-cyan-400 text-slate-950'
                  : 'border border-white/15 bg-white/5 text-slate-300'
              }`}
            >
              {anonymousMode ? 'ON' : 'OFF'}
            </span>
          </button>

          {/* CTA Button or Searching Radar */}
          {!isSearching ? (
            <button
              onClick={onStartMatch}
              className="btn-shimmer group relative flex w-full items-center justify-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-cyan-500 px-6 py-4 font-display text-base font-bold text-white shadow-xl shadow-violet-600/25 transition duration-200 hover:scale-[1.01] hover:brightness-110 active:scale-[0.99]"
            >
              <Play className="h-5 w-5 fill-white" />
              <span>
                Start {mode === 'video' ? 'Video' : mode === 'voice' ? 'Voice' : 'Text'} Match Now
              </span>
              {sessionCost > 0 ? (
                <span className="rounded-full bg-black/30 px-2.5 py-0.5 text-xs font-semibold text-amber-200">
                  {sessionCost} coins
                </span>
              ) : (
                <span className="rounded-full bg-emerald-400/25 px-2.5 py-0.5 text-xs font-bold text-emerald-100 ring-1 ring-emerald-300/40">
                  FREE • UNLIMITED
                </span>
              )}
            </button>
          ) : (
            <div className="glass-card space-y-3 rounded-2xl border-violet-400/30 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                  <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
                    <span className="animate-pulse-ring absolute inset-0 rounded-full bg-violet-500/40" />
                    <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-violet-600 text-white">
                      <Sparkles className="h-4 w-4 animate-spin" />
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-white">
                      Finding your best stranger match...
                    </p>
                    <p className="truncate text-xs text-slate-400">
                      Mode: {mode.toUpperCase()} •{' '}
                      {interests.length ? interests.join(', ') : 'Any vibe'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={onCancelMatch}
                  className="shrink-0 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-slate-200 hover:bg-rose-500/20 hover:text-rose-200"
                >
                  Cancel
                </button>
              </div>

              {showAiFallback && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3 py-2.5 text-xs">
                  <span className="text-cyan-100">
                    Queue quiet right now? Chat free with AI Girls, Boys or Study AI!
                  </span>
                  <button
                    type="button"
                    onClick={onOpenAiFallback}
                    className="rounded-lg bg-cyan-400 px-3 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-cyan-300"
                  >
                    Try AI Chat (Free) →
                  </button>
                </div>
              )}
            </div>
          )}

          {!user?.isPro && (
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-2.5 lg:hidden">
              <p className="mb-1 text-center text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Sponsored
              </p>
              <Banner320x50 />
            </div>
          )}
        </div>

        {/* Right: VIP Filters, Highlight Cards & Student Groups Shortcut */}
        <div className="min-w-0 space-y-4 lg:col-span-5">
          {/* Country (Free) & Gender (Paid VIP) Filters + Priority Boost */}
          <div className="glass-card rounded-2xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-fuchsia-400" />
                <h2 className="font-display text-sm font-bold text-white">
                  Country & Gender Filters
                </h2>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                COUNTRY FREE
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-slate-400">
                    Target Country / Region
                  </label>
                  <span className="text-[10px] font-bold text-emerald-400">FREE</span>
                </div>
                <select
                  value={wantRegion}
                  onChange={(e) => setWantRegion(e.target.value)}
                  className="w-full rounded-xl border border-emerald-400/25 bg-black/50 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
                >
                  {(regions.length ? regions : ['Global', 'India', 'United States']).map((r) => (
                    <option key={r} value={r}>
                      {r === 'Global' ? '🌍 Global (Any Country)' : `🌍 ${r} (Free)`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-slate-400">
                    Partner Gender
                  </label>
                  <span className="text-[10px] font-bold text-amber-300">
                    {user?.isPro ? 'PRO FREE' : `PAID • ${costs.VIP_FILTER_SESSION || 15} 🪙`}
                  </span>
                </div>
                <select
                  value={wantGender}
                  onChange={(e) => setWantGender(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
                >
                  <option value="any">Anyone (Free)</option>
                  <option value="female">Female ({user?.isPro ? 'Pro Free' : `${costs.VIP_FILTER_SESSION || 15} 🪙`})</option>
                  <option value="male">Male ({user?.isPro ? 'Pro Free' : `${costs.VIP_FILTER_SESSION || 15} 🪙`})</option>
                  <option value="nonbinary">Non-binary ({user?.isPro ? 'Pro Free' : `${costs.VIP_FILTER_SESSION || 15} 🪙`})</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setUseBoost(!useBoost)}
              className={`mt-3 flex w-full items-center justify-between rounded-xl border p-3 text-left transition ${
                useBoost
                  ? 'border-amber-400/50 bg-amber-500/15'
                  : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Rocket className="h-4 w-4 text-amber-400" />
                <div>
                  <p className="text-xs font-bold text-white">Priority Queue Boost</p>
                  <p className="text-[11px] text-slate-400">Jump to front of matching line</p>
                </div>
              </div>
              <span className="rounded-lg bg-black/40 px-2 py-1 text-[11px] font-bold text-amber-300">
                {user?.isPro ? 'FREE' : `${costs.BOOST_QUEUE || 20} 🪙`}
              </span>
            </button>
          </div>

          {/* Unique Feature Highlight: Vibe Sync + Student Groups */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <div className="glass-card rounded-2xl p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-fuchsia-500/15 text-fuchsia-300">
                  <Music2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-white">
                    Vibe Sync: Listen & Watch Together
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Click with a stranger? Tap <strong className="text-slate-200">Vibe Sync</strong>{' '}
                    inside any chat to stream YouTube songs, movies, or Lo-Fi beats in real-time sync.
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={onOpenGroups}
              className="glass-card group flex items-center justify-between rounded-2xl p-4 text-left transition hover:border-cyan-400/40"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-white group-hover:text-cyan-200">
                    Student & Discussion Groups →
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Create or join JEE/Coding study halls, chill addas, or watch rooms.
                  </p>
                </div>
              </div>
            </button>

            <button
              onClick={onOpenAi}
              className="glass-card group flex items-center justify-between rounded-2xl border-violet-400/25 p-4 text-left transition hover:border-violet-400/50 sm:col-span-2 lg:col-span-1"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="font-display text-sm font-bold text-white group-hover:text-violet-200">
                      AI Girls, Boys &amp; Study Bots →
                    </h3>
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      FREE CHAT
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    24/7 padhai doubts, English practice, chill talks &amp; paid AI voice replies.
                  </p>
                </div>
              </div>
            </button>
          </div>

          {/* Refer & Earn Viral Card */}
          <div className="glass-card rounded-2xl border-cyan-400/25 bg-gradient-to-r from-cyan-950/35 to-violet-950/35 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300">
                  <Gift className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-sm font-bold text-white">
                      Refer & Earn +{costs.REFERRAL_REWARD_REFERRER || 75} Coins
                    </h3>
                    <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
                      Friend gets +{costs.REFERRAL_REWARD_NEW_USER || 50}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    Code:{' '}
                    <strong className="font-mono text-cyan-300">
                      {user?.referralCode || 'VIBE...'}
                    </strong>
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-1.5">
                <button
                  onClick={handleCopyLink}
                  className="flex items-center gap-1 rounded-xl bg-cyan-400 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-cyan-300"
                >
                  {copiedRef ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedRef ? 'Copied!' : 'Copy Link'}</span>
                </button>
                <button
                  onClick={onOpenReferral}
                  title="Referral Stats & Enter Code"
                  className="rounded-xl border border-white/15 bg-white/5 p-1.5 text-slate-200 hover:bg-white/10"
                >
                  <Share2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Monetization / Adsterra Native Banner + Rewarded Slot (Hidden for Pro) */}
          {!user?.isPro && (
            <div className="space-y-3 rounded-2xl border border-white/10 bg-gradient-to-r from-slate-900/90 to-violet-950/50 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Sponsored
                  </span>
                  <p className="mt-0.5 text-xs font-semibold text-white">
                    Need free coins for gifts or VIP filters?
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={onWatchRewardAd}
                    className="flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    <span>+25 Coins</span>
                  </button>
                  <button
                    onClick={onOpenPro}
                    className="rounded-xl border border-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
                  >
                    <Crown className="mr-1 inline h-3 w-3 text-fuchsia-400" />
                    Ad-Free
                  </button>
                </div>
              </div>
              <AdBanner />
            </div>
          )}

          {/* Safety Pill */}
          <div className="flex flex-wrap items-center gap-1.5 px-1 text-[11px] text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>18+ Verified • Safety Video Blur •</span>
            <button
              type="button"
              onClick={onOpenPolicy}
              className="font-semibold text-slate-300 underline decoration-white/30 underline-offset-2 hover:text-white"
            >
              Community Guidelines &amp; Policy
            </button>
          </div>
        </div>
      </div>

      {/* How to Use Instructions (Clean & Friendly Full-Width Guide) */}
      <div className="animate-fade-up mt-8">
        <div className="glass-card rounded-2xl p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-cyan-300" />
              <h2 className="font-display text-sm font-bold text-white sm:text-base">
                How to Use VibeMatch (3 Simple Steps)
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenPolicy}
              className="text-xs font-semibold text-slate-400 underline decoration-white/20 underline-offset-4 transition hover:text-cyan-300"
            >
              Read Safety &amp; Community Policy →
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-black/35 p-4 transition hover:-translate-y-0.5 hover:border-violet-400/35">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-violet-500/20 text-xs font-bold text-violet-300">
                1
              </span>
              <h3 className="mt-2 text-xs font-bold text-white sm:text-sm">Pick Mode &amp; Country</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Select <strong className="text-slate-200">Text, Voice, or Video</strong>. Pick any
                foreign country for <strong className="text-emerald-300">FREE</strong> &amp; hit Start!
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/35 p-4 transition hover:-translate-y-0.5 hover:border-cyan-400/35">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-cyan-500/20 text-xs font-bold text-cyan-300">
                2
              </span>
              <h3 className="mt-2 text-xs font-bold text-white sm:text-sm">Chat in Any Language</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Turn on <strong className="text-slate-200">Auto-Translate</strong> inside chat to
                read &amp; reply in Hindi, English, Spanish, Japanese, or any language.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/35 p-4 transition hover:-translate-y-0.5 hover:border-fuchsia-400/35">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-fuchsia-500/20 text-xs font-bold text-fuchsia-300">
                3
              </span>
              <h3 className="mt-2 text-xs font-bold text-white sm:text-sm">
                Sync Music, Movies &amp; Groups
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Like the vibe? Tap <strong className="text-slate-200">Vibe Sync</strong> to watch
                together, <strong className="text-slate-200">Keep</strong> as friends, or join Study
                Groups.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
