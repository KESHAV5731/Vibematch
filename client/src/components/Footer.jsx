import {
  Globe2,
  HeartHandshake,
  MessageSquarePlus,
  Music2,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';

export default function Footer({
  onNavigate,
  onOpenPolicy,
  onOpenFeedback,
  onOpenReferral,
  onOpenPro,
}) {
  return (
    <footer className="mt-14 border-t border-white/10 bg-[#05050a]/80 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 py-10">
        {/* Highlight Feature Strip */}
        <div className="mb-8 grid gap-3 sm:grid-cols-3">
          <div className="glass-card flex items-center gap-3 rounded-2xl p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
              <Globe2 className="h-5 w-5" />
            </div>
            <div>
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
            <div>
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
            <div>
              <p className="font-display text-xs font-bold text-white sm:text-sm">
                Student &amp; Interest Hubs
              </p>
              <p className="text-[11px] text-slate-400">
                Create or join study rooms, coding clubs, &amp; hangout lounges.
              </p>
            </div>
          </div>
        </div>

        {/* Main 4-Column Footer */}
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 text-white">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="font-display text-lg font-bold text-white">VibeMatch</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              Instant 18+ global chat platform built for real conversations, music &amp; movie sync,
              and collaborative student discussion groups — 100% free to start.
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              <span>Encrypted P2P Voice &amp; Video</span>
            </div>
          </div>

          {/* Column 2: Explore */}
          <div>
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-200">
              Explore
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-400">
              <li>
                <button
                  onClick={() => onNavigate?.('match')}
                  className="transition hover:text-white"
                >
                  1-on-1 Stranger Match (Free)
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate?.('groups')}
                  className="transition hover:text-white"
                >
                  Student &amp; Discussion Groups
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate?.('friends')}
                  className="transition hover:text-white"
                >
                  Mutual Vibe Friends
                </button>
              </li>
              <li>
                <button onClick={onOpenReferral} className="transition hover:text-cyan-300">
                  Refer &amp; Earn (+75 Coins)
                </button>
              </li>
              <li>
                <button onClick={onOpenPro} className="transition hover:text-fuchsia-300">
                  VibeMatch Pro Membership
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Safety & Legal */}
          <div>
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-200">
              Safety &amp; Guidelines
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-400">
              <li className="flex items-center gap-1.5 text-slate-300">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span>Strictly 18+ Adults Only</span>
              </li>
              <li className="flex items-center gap-1.5 text-slate-300">
                <HeartHandshake className="h-3.5 w-3.5 text-violet-400" />
                <span>Safety Video Blur On by Default</span>
              </li>
              <li>
                <button
                  onClick={onOpenPolicy}
                  className="text-cyan-300 underline decoration-cyan-400/30 underline-offset-4 transition hover:text-cyan-200"
                >
                  Community Guidelines &amp; Policy
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Feedback CTA */}
          <div className="glass-card rounded-2xl p-4">
            <h3 className="font-display text-sm font-bold text-white">
              Have an Idea or Feedback?
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Help us improve VibeMatch! Suggest a feature, report a bug, or rate your experience.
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

        {/* Bottom Copyright Bar */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-[11px] text-slate-500">
          <p>© {new Date().getFullYear()} VibeMatch. Made for safe global conversations.</p>
          <p>Free Text • Voice • Video • Live Translator • Vibe Sync</p>
        </div>
      </div>
    </footer>
  );
}
