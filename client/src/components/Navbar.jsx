import {
  BookOpen,
  Bot,
  Coins,
  Crown,
  Flame,
  Home,
  MessageSquareHeart,
  Share2,
  Sparkles,
  UserRound,
  Users,
} from 'lucide-react';

export default function Navbar({
  user,
  stats,
  activeTab,
  isInChat,
  onTabChange,
  onOpenExplore,
  friendsCount,
  onOpenWallet,
  onOpenReferral,
  onOpenPro,
  onOpenProfile,
  onClaimDaily,
}) {
  const canClaimDaily =
    user && Date.now() - (user.lastDailyClaim || 0) >= 24 * 60 * 60 * 1000;

  return (
    <>
      <header className="sticky top-0 z-40 w-full max-w-full overflow-x-clip border-b border-white/10 bg-[#07070d]/85 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-1.5 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
          {/* Brand */}
          <button
            onClick={() => onTabChange('match')}
            className="group flex min-w-0 items-center gap-2 text-left sm:gap-2.5"
          >
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 shadow-lg shadow-violet-500/25 transition group-hover:scale-105 sm:h-10 sm:w-10">
              <Sparkles className="h-4 w-4 text-white sm:h-5 sm:w-5" />
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#07070d] bg-emerald-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="truncate font-display text-sm font-bold tracking-tight text-white sm:text-lg">
                  VibeMatch
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300 sm:px-2 sm:text-[11px]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  {stats?.onlineUsers || 1} live
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-400 sm:block">
                18+ Anonymous Chat • Vibe Sync • Study Groups
              </p>
            </div>
          </button>

          {/* Desktop Center Navigation Pills */}
          <nav className="hidden items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1 sm:flex">
            <NavPill
              active={activeTab === 'match'}
              onClick={() => onTabChange('match')}
              icon={<Flame className="h-4 w-4" />}
              label="1-on-1 Match"
            />
            <NavPill
              active={activeTab === 'ai'}
              onClick={() => onTabChange('ai')}
              icon={<Bot className="h-4 w-4" />}
              label="AI Chat"
            />
            <NavPill
              active={activeTab === 'groups'}
              onClick={() => onTabChange('groups')}
              icon={<Users className="h-4 w-4" />}
              label="Groups"
            />
            <NavPill
              active={activeTab === 'friends'}
              onClick={() => onTabChange('friends')}
              icon={<MessageSquareHeart className="h-4 w-4" />}
              label="Friends"
              badge={friendsCount > 0 ? friendsCount : null}
            />
          </nav>

          {/* Right Economy & Profile Controls */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {canClaimDaily && (
              <button
                onClick={onClaimDaily}
                title="Claim Daily Streak Coins"
                className="flex items-center gap-1 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-2 py-1.5 text-[11px] font-semibold text-emerald-200 transition hover:bg-emerald-500/25 sm:px-3 sm:text-xs"
              >
                <span>🎁</span>
                <span className="hidden md:inline">Daily +35</span>
                <span className="md:hidden">+35</span>
              </button>
            )}

            <button
              onClick={onOpenReferral}
              title="Refer Friends & Earn +75 Coins"
              className="hidden items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-bold text-cyan-200 transition hover:border-cyan-400/50 hover:bg-cyan-500/20 lg:flex"
            >
              <Share2 className="h-3.5 w-3.5 text-cyan-400" />
              <span>Invite +75</span>
            </button>

            <button
              onClick={onOpenWallet}
              className="flex items-center gap-1 rounded-xl border border-amber-400/30 bg-amber-500/10 px-2 py-1.5 text-xs font-bold text-amber-200 transition hover:border-amber-400/50 hover:bg-amber-500/20 sm:px-3"
            >
              <Coins className="h-3.5 w-3.5 text-amber-400 sm:h-4 sm:w-4" />
              <span>{user?.coins ?? 100}</span>
            </button>

            <button
              onClick={onOpenPro}
              className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-bold transition sm:gap-1.5 sm:px-3 sm:text-xs ${
                user?.isPro
                  ? 'border border-fuchsia-400/40 bg-gradient-to-r from-violet-500/25 to-fuchsia-500/25 text-fuchsia-200'
                  : 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md shadow-violet-600/25 hover:brightness-110'
              }`}
            >
              <Crown className="h-3.5 w-3.5" />
              <span>{user?.isPro ? 'PRO' : 'Pro'}</span>
            </button>

            <button
              onClick={onOpenProfile}
              title="Edit Profile, Name, Gender & Anonymous Mode"
              className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/[0.06] px-2 py-1.5 text-xs font-semibold text-slate-100 transition hover:border-violet-400/50 hover:bg-white/[0.12] sm:gap-1.5 sm:px-2.5"
            >
              <span className="text-sm leading-none sm:text-base">{user?.avatar || '⚡'}</span>
              <span className="hidden max-w-[90px] truncate md:inline">
                {user?.nickname || 'Guest'}
              </span>
              <span className="hidden rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-violet-200 sm:inline">
                Profile
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Reference-Style Floating Pill Mobile Bottom Dock */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-md items-center justify-between gap-1 rounded-[26px] border border-white/15 bg-[#0e101c]/95 px-2 py-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.7)] backdrop-blur-xl sm:hidden"
      >
        <MobilePillBtn
          active={activeTab === 'match' && !isInChat}
          onClick={() => onTabChange('match')}
          icon={<Home className="h-4 w-4" />}
          label="Home"
        />
        <MobilePillBtn
          active={activeTab === 'ai'}
          onClick={() => onTabChange('ai')}
          icon={<Bot className="h-4 w-4" />}
          label="AI Bots"
        />
        <MobilePillBtn
          active={activeTab === 'groups'}
          onClick={() => onTabChange('groups')}
          icon={<Users className="h-4 w-4" />}
          label="Groups"
        />
        <MobilePillBtn
          active={false}
          onClick={onOpenExplore}
          icon={<BookOpen className="h-4 w-4" />}
          label="Explore"
        />
        <MobilePillBtn
          active={false}
          onClick={onOpenProfile}
          icon={<UserRound className="h-4 w-4" />}
          label="Profile"
        />
      </nav>
    </>
  );
}

function NavPill({ active, onClick, icon, label, badge }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
        active
          ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md shadow-violet-600/20'
          : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
      }`}
    >
      {icon}
      <span>{label}</span>
      {badge ? (
        <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
          {badge}
        </span>
      ) : null}
    </button>
  );
}

function MobilePillBtn({ active, onClick, icon, label, badge }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex items-center justify-center gap-1.5 rounded-[20px] px-3 py-2 text-xs font-semibold transition-all duration-200 ${
        active
          ? 'bg-white px-4 font-bold text-slate-950 shadow-md'
          : 'flex-1 text-slate-400 hover:text-white active:scale-95'
      }`}
    >
      {icon}
      {active && <span>{label}</span>}
      {badge ? (
        <span className="absolute right-1.5 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-fuchsia-500 px-1 text-[9px] font-bold text-white">
          {badge}
        </span>
      ) : null}
    </button>
  );
}
