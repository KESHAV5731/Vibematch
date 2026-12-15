import { useEffect, useRef, useState } from 'react';
import {
  Ban,
  Crown,
  Dices,
  Eye,
  EyeOff,
  Flag,
  Gift,
  HeartHandshake,
  Languages,
  LogOut,
  Mic,
  MicOff,
  Music2,
  Send,
  SkipForward,
  Sparkles,
  Video,
  VideoOff,
  Zap,
} from 'lucide-react';
import VibeSyncPanel from './VibeSyncPanel';
import { Banner320x50 } from './AdBanner';

export default function ChatStage({
  user,
  match,
  messages,
  partnerTyping,
  anonymousMode = false,
  gifts = [],
  vibeStations = [],
  languages = [],
  myLang = 'en',
  onChangeMyLang,
  autoTranslate = true,
  onToggleAutoTranslate,
  onTranslateText,
  floatingGift,
  keepState,
  vibeSyncState,
  vibeSyncInviteFrom,
  vibeSyncMedia,
  localStream,
  remoteStream,
  micMuted,
  camOff,
  isScreenSharing,
  mediaError,
  onToggleMic,
  onToggleCam,
  onToggleScreenShare,
  onSendMessage,
  onTyping,
  onSendIcebreaker,
  onSendGift,
  onRequestKeep,
  onInviteVibeSync,
  onRespondVibeSync,
  onEmitVibeSync,
  onCloseVibeSync,
  onSkip,
  onNextSearch,
  onEndChat,
  onBlock,
  onReport,
  onOpenPro,
  onWatchRewardAd,
}) {
  const [text, setText] = useState('');
  const [showGiftMenu, setShowGiftMenu] = useState(false);
  const [safetyBlur, setSafetyBlur] = useState(match?.mode === 'video');
  const [translations, setTranslations] = useState({});
  const [translatingDraft, setTranslatingDraft] = useState(false);
  const [draftTargetLang, setDraftTargetLang] = useState('es');
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const chatEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const requestedTranslationsRef = useRef(new Set());

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, partnerTyping]);

  useEffect(() => {
    setSafetyBlur(match?.mode === 'video');
    setTranslations({});
    requestedTranslationsRef.current.clear();
  }, [match?.roomId, match?.mode]);

  useEffect(() => {
    if (!autoTranslate || !onTranslateText) return;
    for (const msg of messages) {
      if (msg.type !== 'text' || msg.senderId === user?.id) continue;
      const cacheKey = `${msg.id}:${myLang}`;
      if (requestedTranslationsRef.current.has(cacheKey)) continue;
      requestedTranslationsRef.current.add(cacheKey);
      onTranslateText(msg.text, myLang).then((res) => {
        if (res?.translatedText) {
          setTranslations((prev) => ({
            ...prev,
            [cacheKey]: res.translatedText,
          }));
        }
      });
    }
  }, [autoTranslate, messages, myLang, onTranslateText, user?.id]);

  const handleManualTranslate = async (msg) => {
    if (!onTranslateText) return;
    const cacheKey = `${msg.id}:${myLang}`;
    const res = await onTranslateText(msg.text, myLang);
    if (res?.translatedText) {
      setTranslations((prev) => ({ ...prev, [cacheKey]: res.translatedText }));
    }
  };

  const handleTranslateDraft = async () => {
    if (!text.trim() || !onTranslateText || translatingDraft) return;
    setTranslatingDraft(true);
    try {
      const res = await onTranslateText(text, draftTargetLang);
      if (res?.translatedText) {
        setText(res.translatedText);
      }
    } finally {
      setTranslatingDraft(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSendMessage(text);
    setText('');
    onTyping(false);
  };

  const handleInputChange = (val) => {
    setText(val);
    onTyping(true);
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => onTyping(false), 1200);
  };

  const isEnded = match?.ended;
  const showMediaStage = match?.mode === 'video' || match?.mode === 'voice';

  return (
    <div className="mx-auto w-full max-w-7xl overflow-x-clip px-3 py-4 sm:px-4">
      {/* Top Partner Status Bar */}
      <div className="glass-card mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/30 to-fuchsia-500/30 text-2xl">
            {match?.partner?.avatar || '⚡'}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <h2 className="truncate font-display text-sm font-bold text-white sm:text-base">
                {match?.partner?.nickname || 'Stranger'}
              </h2>
              {anonymousMode && (
                <span className="rounded-full border border-cyan-400/30 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
                  🎭 You: Anonymous
                </span>
              )}
              {match?.partner?.isPro && (
                <span className="inline-flex items-center gap-1 rounded-full bg-fuchsia-500/20 px-2 py-0.5 text-[10px] font-bold text-fuchsia-200">
                  <Crown className="h-3 w-3" /> PRO
                </span>
              )}
              <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-slate-300">
                {match?.partner?.region || 'Global'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {isEnded
                ? 'Chat ended — tap Find Next Stranger'
                : match?.sharedInterests?.length
                  ? `Shared vibe: ${match.sharedInterests.map((t) => `#${t}`).join(' ')}`
                  : `Connected via ${match?.mode?.toUpperCase()} Match`}
            </p>
          </div>
        </div>

        {/* Interactive Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {!isEnded && (
            <>
              <button
                onClick={onInviteVibeSync}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                  vibeSyncState === 'active'
                    ? 'bg-gradient-to-r from-fuchsia-500 to-cyan-500 text-white shadow-md shadow-fuchsia-500/25'
                    : vibeSyncState === 'pending'
                      ? 'border border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-200'
                      : 'border border-white/15 bg-white/5 text-slate-200 hover:border-fuchsia-400/40 hover:bg-fuchsia-500/15'
                }`}
              >
                <Music2 className="h-4 w-4" />
                <span>
                  {vibeSyncState === 'active'
                    ? 'Vibe Sync Live'
                    : vibeSyncState === 'pending'
                      ? 'Invite Sent...'
                      : 'Vibe Sync'}
                </span>
              </button>

              <button
                onClick={onRequestKeep}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                  keepState === 'mutual'
                    ? 'bg-emerald-500 text-slate-950'
                    : keepState === 'sent'
                      ? 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                      : 'border border-white/15 bg-white/5 text-slate-200 hover:border-emerald-400/40 hover:bg-emerald-500/15'
                }`}
              >
                <HeartHandshake className="h-4 w-4" />
                <span>
                  {keepState === 'mutual'
                    ? 'Friends!'
                    : keepState === 'sent'
                      ? 'Keep Sent'
                      : 'Keep'}
                </span>
              </button>

              <button
                onClick={onSendIcebreaker}
                title="Drop an Icebreaker Game"
                className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-slate-200 transition hover:border-cyan-400/40 hover:bg-cyan-500/15"
              >
                <Dices className="h-4 w-4 text-cyan-300" />
                <span className="hidden sm:inline">Icebreaker</span>
              </button>

              <div className="relative">
                <button
                  onClick={() => setShowGiftMenu(!showGiftMenu)}
                  className="flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25"
                >
                  <Gift className="h-4 w-4 text-amber-400" />
                  <span className="hidden sm:inline">Gift</span>
                </button>

                {showGiftMenu && (
                  <div className="glass-panel absolute right-0 top-12 z-30 w-64 max-w-[calc(100vw-2rem)] rounded-2xl p-3 shadow-2xl">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Send Virtual Gift
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {gifts.map((g) => (
                        <button
                          key={g.id}
                          onClick={() => {
                            onSendGift(g.id);
                            setShowGiftMenu(false);
                          }}
                          className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2 text-left transition hover:border-amber-400/50 hover:bg-amber-500/10"
                        >
                          <span className="text-lg">{g.emoji}</span>
                          <div className="text-right">
                            <p className="text-[11px] font-semibold text-white">{g.name}</p>
                            <p className="text-[10px] font-bold text-amber-300">{g.cost} 🪙</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          <button
            onClick={onBlock}
            title="Block this stranger permanently"
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-2.5 py-2 text-xs font-bold text-slate-300 transition hover:border-amber-400/40 hover:bg-amber-500/15 hover:text-amber-200"
          >
            <Ban className="h-3.5 w-3.5" />
            <span>Block</span>
          </button>

          <button
            onClick={onReport}
            title="Report & Block Stranger"
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-2.5 py-2 text-xs font-bold text-slate-300 transition hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-200"
          >
            <Flag className="h-3.5 w-3.5" />
            <span>Report</span>
          </button>

          <button
            onClick={onEndChat}
            title="End chat and return to lobby"
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-slate-200 transition hover:bg-white/15"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>End Chat</span>
          </button>

          <button
            onClick={isEnded ? onNextSearch : onSkip}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 px-3.5 py-2 text-xs font-bold text-white shadow-md transition hover:brightness-110"
          >
            <SkipForward className="h-4 w-4" />
            <span>{isEnded ? 'Find Next' : 'Next'}</span>
          </button>
        </div>
      </div>

      {/* Incoming Vibe Sync Invite Banner */}
      {vibeSyncInviteFrom && vibeSyncState !== 'active' && !isEnded && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-fuchsia-400/40 bg-gradient-to-r from-fuchsia-950/60 to-violet-950/60 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Music2 className="h-5 w-5 animate-bounce text-fuchsia-300" />
            <p className="text-xs font-semibold text-white sm:text-sm">
              <strong>{vibeSyncInviteFrom}</strong> wants to start{' '}
              <span className="text-fuchsia-300">Vibe Sync</span> (listen to songs or watch a
              video together)!
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onRespondVibeSync(true)}
              className="rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              Accept & Sync
            </button>
            <button
              onClick={() => onRespondVibeSync(false)}
              className="rounded-xl border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              Not now
            </button>
          </div>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Video/Voice Stage + Vibe Sync Theatre */}
        {(showMediaStage || vibeSyncState === 'active') && (
          <div className="min-w-0 space-y-4 lg:col-span-7">
            {showMediaStage && (
              <div className="glass-card relative overflow-hidden rounded-2xl bg-black/70">
                <div className="relative aspect-video w-full">
                  {match.mode === 'video' ? (
                    <>
                      <video
                        ref={remoteVideoRef}
                        autoPlay
                        playsInline
                        className={`h-full w-full object-cover transition duration-300 ${
                          safetyBlur ? 'scale-105 blur-xl' : ''
                        }`}
                      />
                      {!remoteStream && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 text-center">
                          <span className="text-4xl">{match?.partner?.avatar || '⚡'}</span>
                          <p className="mt-2 text-xs text-slate-400">
                            {mediaError || 'Connecting peer-to-peer video stream...'}
                          </p>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center bg-gradient-to-br from-violet-950/60 via-slate-950 to-cyan-950/60 p-6 text-center">
                      <audio ref={remoteVideoRef} autoPlay />
                      <div className="relative flex h-24 w-24 items-center justify-center">
                        <span className="animate-pulse-ring absolute inset-0 rounded-full bg-cyan-400/30" />
                        <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-white/10 text-4xl">
                          {match?.partner?.avatar || '🎧'}
                        </span>
                      </div>
                      <p className="mt-4 font-display text-base font-bold text-white">
                        Voice Call Active
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {mediaError || 'Crystal clear encrypted WebRTC audio'}
                      </p>
                    </div>
                  )}

                  {/* Floating Gift Animation */}
                  {floatingGift && (
                    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center">
                      <div className="animate-gift-float flex flex-col items-center rounded-3xl border border-amber-400/40 bg-black/70 px-6 py-4 backdrop-blur-xl">
                        <span className="text-5xl">{floatingGift.gift.emoji}</span>
                        <p className="mt-1 font-display text-sm font-bold text-amber-200">
                          {floatingGift.senderName} sent {floatingGift.gift.name}!
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Picture-in-Picture Local Cam */}
                  {match.mode === 'video' && localStream && (
                    <video
                      ref={localVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className="absolute bottom-3 right-3 h-24 w-32 rounded-xl border border-white/20 bg-black object-cover shadow-xl"
                    />
                  )}

                  {/* Bottom Stage Controls */}
                  <div className="absolute bottom-3 left-3 flex items-center gap-2">
                    <button
                      onClick={onToggleMic}
                      className={`rounded-xl p-2.5 backdrop-blur-md transition ${
                        micMuted
                          ? 'bg-rose-500/80 text-white'
                          : 'bg-black/55 text-white hover:bg-black/75'
                      }`}
                    >
                      {micMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    </button>

                    {match.mode === 'video' && (
                      <>
                        <button
                          onClick={onToggleCam}
                          className={`rounded-xl p-2.5 backdrop-blur-md transition ${
                            camOff
                              ? 'bg-rose-500/80 text-white'
                              : 'bg-black/55 text-white hover:bg-black/75'
                          }`}
                        >
                          {camOff ? (
                            <VideoOff className="h-4 w-4" />
                          ) : (
                            <Video className="h-4 w-4" />
                          )}
                        </button>

                        <button
                          onClick={() => setSafetyBlur(!safetyBlur)}
                          className="flex items-center gap-1.5 rounded-xl bg-black/60 px-3 py-2 text-xs font-semibold text-white backdrop-blur-md hover:bg-black/80"
                        >
                          {safetyBlur ? (
                            <>
                              <Eye className="h-3.5 w-3.5 text-emerald-400" />
                              <span>Unblur Video</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5 text-slate-300" />
                              <span>Blur</span>
                            </>
                          )}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {vibeSyncState === 'active' && (
              <VibeSyncPanel
                stations={vibeStations}
                syncState={vibeSyncMedia}
                onEmitSync={onEmitVibeSync}
                onClose={onCloseVibeSync}
                canScreenShare={match?.mode !== 'text'}
                isScreenSharing={isScreenSharing}
                onToggleScreenShare={onToggleScreenShare}
              />
            )}
          </div>
        )}

        {/* Right (or Full): Chat & Icebreakers Panel */}
        <div
          className={`glass-card relative flex h-[540px] min-w-0 flex-col overflow-hidden rounded-2xl ${
            showMediaStage || vibeSyncState === 'active' ? 'lg:col-span-5' : 'lg:col-span-12'
          }`}
        >
          {/* Live Multi-Language Translator Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/30 px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <Languages className="h-4 w-4 text-cyan-300" />
              <span className="text-[11px] font-bold text-slate-200">Read in:</span>
              <select
                value={myLang}
                onChange={(e) => onChangeMyLang?.(e.target.value)}
                className="rounded-lg border border-white/10 bg-black/60 px-2 py-1 text-[11px] text-white focus:border-cyan-400 focus:outline-none"
              >
                {(languages.length
                  ? languages
                  : [
                      { code: 'en', label: 'English' },
                      { code: 'hi', label: 'Hindi / Hinglish' },
                      { code: 'es', label: 'Spanish' },
                      { code: 'fr', label: 'French' },
                    ]
                ).map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onToggleAutoTranslate}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                autoTranslate
                  ? 'border border-cyan-400/40 bg-cyan-500/20 text-cyan-200'
                  : 'border border-white/10 bg-white/5 text-slate-400 hover:text-white'
              }`}
            >
              Auto-Translate: {autoTranslate ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Floating Gift for Text-Only Mode */}
          {!showMediaStage && floatingGift && (
            <div className="pointer-events-none absolute inset-x-0 top-14 z-20 flex justify-center">
              <div className="animate-gift-float flex items-center gap-2 rounded-2xl border border-amber-400/40 bg-black/80 px-4 py-2 backdrop-blur-xl">
                <span className="text-3xl">{floatingGift.gift.emoji}</span>
                <span className="text-xs font-bold text-amber-200">
                  {floatingGift.senderName} sent {floatingGift.gift.name}!
                </span>
              </div>
            </div>
          )}

          {/* Message Feed */}
          <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
            {messages.map((msg) => {
              if (msg.type === 'system') {
                return (
                  <div
                    key={msg.id}
                    className="mx-auto max-w-md rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-center text-xs text-slate-300"
                  >
                    {msg.text}
                  </div>
                );
              }
              if (msg.type === 'icebreaker') {
                return (
                  <div
                    key={msg.id}
                    className="mx-auto max-w-md rounded-2xl border border-cyan-400/30 bg-gradient-to-br from-cyan-950/60 to-violet-950/60 p-3.5"
                  >
                    <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Icebreaker Prompt</span>
                    </div>
                    <p className="text-xs font-medium leading-relaxed text-white sm:text-sm">
                      {msg.prompt}
                    </p>
                  </div>
                );
              }
              if (msg.type === 'gift') {
                return (
                  <div
                    key={msg.id}
                    className="mx-auto max-w-sm rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-center text-xs font-semibold text-amber-200"
                  >
                    {msg.gift.emoji} <strong>{msg.senderName}</strong> sent a{' '}
                    <strong>{msg.gift.name}</strong>!
                  </div>
                );
              }

              const mine = msg.senderId === user?.id;
              const translated = !mine ? translations[`${msg.id}:${myLang}`] : null;
              const showTranslated =
                translated && translated.trim().toLowerCase() !== msg.text.trim().toLowerCase();

              return (
                <div key={msg.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[82%] break-words [overflow-wrap:anywhere] rounded-2xl px-3.5 py-2 text-xs leading-relaxed sm:text-sm ${
                      mine
                        ? 'rounded-br-sm bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white'
                        : 'rounded-bl-sm border border-white/10 bg-white/[0.06] text-slate-100'
                    }`}
                  >
                    <p>{showTranslated ? translated : msg.text}</p>
                    {showTranslated && (
                      <p className="mt-1 border-t border-white/10 pt-1 text-[10px] text-slate-400">
                        Original: {msg.text}
                      </p>
                    )}
                    {!mine && !showTranslated && !autoTranslate && (
                      <button
                        type="button"
                        onClick={() => handleManualTranslate(msg)}
                        className="mt-1 text-[10px] font-semibold text-cyan-300 hover:underline"
                      >
                        Translate
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {partnerTyping && !isEnded && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-3.5 py-2 text-xs text-slate-400">
                  {match?.partner?.nickname || 'Stranger'} is typing...
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Between-Skips Ad Banner for Free Users */}
          {isEnded && !user?.isPro && (
            <div className="space-y-2 border-t border-white/10 bg-gradient-to-r from-slate-900 to-violet-950/60 px-4 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-300">
                  <Zap className="mr-1 inline h-3.5 w-3.5 text-amber-400" />
                  Sponsored: Earn +25 free coins or go Pro for zero ads.
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={onWatchRewardAd}
                    className="rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-950"
                  >
                    +25 Coins
                  </button>
                  <button
                    onClick={onOpenPro}
                    className="rounded-lg border border-fuchsia-400/40 bg-fuchsia-500/20 px-2.5 py-1 text-[11px] font-bold text-fuchsia-200"
                  >
                    Remove Ads
                  </button>
                </div>
              </div>
              <Banner320x50 />
            </div>
          )}

          {/* Chat Composer or Ended Quick Controls */}
          {isEnded ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-black/40 p-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onEndChat}
                  className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/15"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>End Chat (Lobby)</span>
                </button>
                <button
                  type="button"
                  onClick={onBlock}
                  className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-500/15"
                >
                  <Ban className="h-3.5 w-3.5" />
                  <span>Block</span>
                </button>
                <button
                  type="button"
                  onClick={onReport}
                  className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-bold text-rose-200 hover:bg-rose-500/15"
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>Report</span>
                </button>
              </div>
              <button
                type="button"
                onClick={onNextSearch}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-2.5 text-xs font-bold text-white shadow-md hover:brightness-110"
              >
                <SkipForward className="h-4 w-4" />
                <span>Find Next Stranger</span>
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="flex flex-wrap items-center gap-2 border-t border-white/10 bg-black/30 p-3"
            >
              <input
                value={text}
                onChange={(e) => handleInputChange(e.target.value)}
                placeholder="Type in any language..."
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none sm:text-sm"
              />

              <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2 py-1">
                <select
                  value={draftTargetLang}
                  onChange={(e) => setDraftTargetLang(e.target.value)}
                  title="Translate my message into"
                  className="bg-transparent text-[11px] text-slate-300 focus:outline-none"
                >
                  {(languages.length
                    ? languages
                    : [
                        { code: 'en', label: 'EN' },
                        { code: 'hi', label: 'HI' },
                        { code: 'es', label: 'ES' },
                      ]
                  ).map((l) => (
                    <option key={l.code} value={l.code} className="bg-slate-900">
                      {l.code.toUpperCase()}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!text.trim() || translatingDraft}
                  onClick={handleTranslateDraft}
                  title="Translate your typed text before sending"
                  className="rounded-lg bg-cyan-500/20 px-2 py-1 text-[11px] font-bold text-cyan-200 transition hover:bg-cyan-500/30 disabled:opacity-40"
                >
                  <Languages className="inline h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="submit"
                disabled={!text.trim()}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white transition hover:brightness-110 disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
