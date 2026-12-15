import {
  Globe2,
  Heart,
  MessageSquarePlus,
  Music2,
  ShieldCheck,
  Sparkles,
  Users,
  VenetianMask,
} from 'lucide-react';

export default function Footer({
  onNavigate,
  onStartQuickChat,
  onOpenInfo,
  onOpenPolicy,
  onOpenFeedback,
}) {
  return (
    <footer className="mt-12 w-full max-w-full overflow-x-clip border-t border-white/10 bg-[#05050a]/90 backdrop-blur-xl">
      <div className="mx-auto max-w-6xl px-4 py-10">
        {/* Highlight Feature Strip */}
        <div className="mb-10 grid gap-3 sm:grid-cols-3">
          <div className="glass-card flex items-center gap-3 rounded-2xl p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
              <Globe2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-xs font-bold text-white sm:text-sm">
                Global &amp; Multi-Language
              </p>
              <p className="text-[11px] text-slate-400">
                Free country filters + live auto-translate in 13+ languages.
              </p>
            </div>
          </div>

          <div className="glass-card flex items-center gap-3 rounded-2xl p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-fuchsia-500/15 text-fuchsia-300">
              <Music2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-xs font-bold text-white sm:text-sm">
                Vibe Sync Watch Parties
              </p>
              <p className="text-[11px] text-slate-400">
                Listen to Lo-Fi &amp; watch YouTube videos in real-time sync.
              </p>
            </div>
          </div>

          <div className="glass-card flex items-center gap-3 rounded-2xl p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-xs font-bold text-white sm:text-sm">
                Student &amp; Interest Hubs
              </p>
              <p className="text-[11px] text-slate-400">
                Create or join study rooms, coding clubs, &amp; hangout lounges.
              </p>
            </div>
          </div>
        </div>

        {/* Reference-Style 2-Column Mobile / 4-Column Desktop Directory */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
          {/* PRODUCT */}
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
              Product
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-xs text-slate-300 sm:text-sm">
              <li>
                <FooterBtn onClick={() => onStartQuickChat?.({ anonymous: true, mode: 'text' })}>
                  Anonymous Online Chat
                </FooterBtn>
              </li>
              <li>
                <FooterBtn onClick={() => onNavigate?.('ai')}>
                  AI Girls &amp; Boys Chat
                </FooterBtn>
              </li>
              <li>
                <FooterBtn onClick={() => onStartQuickChat?.({ mode: 'text', region: 'Global' })}>
                  Random Chat
                </FooterBtn>
              </li>
              <li>
                <FooterBtn onClick={() => onStartQuickChat?.({ region: 'India' })}>
                  Random Chat India
                </FooterBtn>
              </li>
              <li>
                <FooterBtn onClick={() => onNavigate?.('friends')}>Private Chat</FooterBtn>
              </li>
              <li>
                <FooterBtn onClick={() => onStartQuickChat?.({ region: 'United States' })}>
                  Area / Country Chat
                </FooterBtn>
              </li>
              <li>
                <FooterBtn onClick={() => onOpenInfo?.('quiz')}>Friend Vibe Quiz</FooterBtn>
              </li>
            </ul>
          </div>

          {/* EXPLORE */}
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
              Explore
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-xs text-slate-300 sm:text-sm">
              <li>
                <FooterBtn onClick={() => onNavigate?.('groups')}>Community Groups</FooterBtn>
              </li>
              <li>
                <FooterBtn onClick={() => onNavigate?.('ai')}>Free AI Study Buddy</FooterBtn>
              </li>
              <li>
                <FooterBtn onClick={() => onOpenInfo?.('starters')}>Conversation Starters</FooterBtn>
              </li>
              <li>
                <FooterBtn onClick={() => onStartQuickChat?.({ mode: 'voice' })}>
                  Voice Lounge
                </FooterBtn>
              </li>
              <li>
                <FooterBtn onClick={() => onStartQuickChat?.({ mode: 'video' })}>
                  Video + Safety Blur
                </FooterBtn>
              </li>
              <li>
                <FooterBtn onClick={() => onOpenInfo?.('randomVsPrivate')}>
                  Random vs Private
                </FooterBtn>
              </li>
              <li>
                <FooterBtn onClick={() => onOpenInfo?.('howItWorks')}>Guides</FooterBtn>
              </li>
            </ul>
          </div>

          {/* ABOUT */}
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
              About
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-xs text-slate-300 sm:text-sm">
              <li>
                <FooterBtn onClick={() => onOpenInfo?.('about')}>About us</FooterBtn>
              </li>
              <li>
                <FooterBtn onClick={() => onOpenInfo?.('howItWorks')}>How it works</FooterBtn>
              </li>
              <li>
                <FooterBtn onClick={() => onOpenInfo?.('grievance')}>Contact us</FooterBtn>
              </li>
              <li>
                <FooterBtn onClick={onOpenFeedback}>Feedback</FooterBtn>
              </li>
            </ul>
          </div>

          {/* SAFETY & HELP */}
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
              Safety &amp; Help
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-xs text-slate-300 sm:text-sm">
              <li>
                <FooterBtn onClick={() => onOpenInfo?.('safety')}>Safety Center</FooterBtn>
              </li>
              <li>
                <FooterBtn onClick={() => onOpenInfo?.('faq')}>FAQ</FooterBtn>
              </li>
              <li>
                <FooterBtn onClick={onOpenPolicy}>Guidelines</FooterBtn>
              </li>
              <li>
                <FooterBtn onClick={() => onOpenInfo?.('security')}>Security</FooterBtn>
              </li>
              <li>
                <FooterBtn onClick={() => onOpenInfo?.('grievance')}>Grievance Officer</FooterBtn>
              </li>
            </ul>
          </div>
        </div>

        {/* PRIVACY & TERMS */}
        <div className="mt-8 border-t border-white/10 pt-8">
          <div className="grid gap-6 sm:grid-cols-2 lg:items-center">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
                Privacy &amp; Terms
              </h3>
              <ul className="mt-3.5 grid grid-cols-2 gap-x-6 gap-y-2.5 text-xs text-slate-300 sm:grid-cols-3 sm:text-sm">
                <li>
                  <FooterBtn onClick={() => onOpenInfo?.('privacy')}>Privacy</FooterBtn>
                </li>
                <li>
                  <FooterBtn onClick={() => onOpenInfo?.('terms')}>Terms</FooterBtn>
                </li>
                <li>
                  <FooterBtn onClick={() => onOpenInfo?.('cookies')}>Cookies</FooterBtn>
                </li>
                <li>
                  <FooterBtn onClick={() => onOpenInfo?.('disclaimer')}>Disclaimer</FooterBtn>
                </li>
                <li>
                  <FooterBtn onClick={() => onOpenInfo?.('dataRights')}>Data Rights</FooterBtn>
                </li>
                <li>
                  <FooterBtn
                    onClick={() => onOpenInfo?.('dataRights')}
                    className="text-rose-300 hover:text-rose-200"
                  >
                    Delete my data
                  </FooterBtn>
                </li>
              </ul>
            </div>

            {/* Feedback Box */}
            <div className="glass-card rounded-2xl p-4">
              <h3 className="font-display text-sm font-bold text-white">
                Have an Idea or Feedback?
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Help us improve VibeMatch! Suggest a feature, report a bug, or rate your vibe.
              </p>
              <button
                onClick={onOpenFeedback}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2.5 text-xs font-bold text-white shadow-md transition hover:brightness-110"
              >
                <MessageSquarePlus className="h-4 w-4" />
                <span>Send Feedback</span>
              </button>
            </div>
          </div>
        </div>

        {/* Centered Brand Signature Block (Reference-Inspired) */}
        <div className="mt-10 flex flex-col items-center border-t border-white/10 pt-8 text-center">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 text-white shadow-lg shadow-violet-500/25">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="font-display text-xl font-bold text-white">
              Vibe<span className="text-cyan-400">Match</span>
            </span>
          </div>

          <p className="mt-2 text-xs font-medium text-slate-300 sm:text-sm">
            One World. Endless Conversations.
          </p>

          <button
            type="button"
            onClick={() => onStartQuickChat?.({ anonymous: true, mode: 'text' })}
            className="mt-3 inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-4 py-1.5 text-xs font-bold text-cyan-200 transition hover:bg-cyan-500/25"
          >
            <VenetianMask className="h-3.5 w-3.5 text-cyan-300" />
            <span>Anonymous Stranger Chat Service</span>
          </button>

          <p className="mt-3 text-xs italic text-slate-400">
            Every stranger is a friend you haven&apos;t met yet.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              18+ Safe &amp; Moderated
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1">
              P2P Encrypted Voice &amp; Video
            </span>
          </div>

          <p className="mt-5 flex items-center gap-1 text-[11px] text-slate-500">
            <span>Made with</span>
            <Heart className="h-3 w-3 fill-rose-500 text-rose-500" />
            <span>by Team VibeMatch • © {new Date().getFullYear()}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterBtn({ onClick, children, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left transition hover:text-white ${className}`}
    >
      {children}
    </button>
  );
}
