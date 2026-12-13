import { Coins, Crown, Flame, MessageSquareHeart, Share2, Sparkles, UserRound, Users } from 'lucide-react';

export default function Navbar({
  user,
  stats,
  activeTab,
  onTabChange,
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
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07070d]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
          {/* Brand */}
          <button
            onClick={() => onTabChange('match')}
            className="group flex items-center gap-2.5 text-left"
          >
            <div className="relative flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 shadow-lg shadow-violet-500/25 transition group-hover:scale-105 sm:h-10 sm:w-10">
              <Sparkles className="h-4 w-4 text-white sm:h-5 sm:w-5" />
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#07070d] bg-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-base font-bold tracking-tight text-white sm:text-lg">
                  VibeMatch
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300 sm:text-[11px]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  {stats?.onlineUsers || 1} live
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-400 sm:block">
                18+ Stranger Chat • Vibe Sync • Study Groups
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
          <div className="flex items-center gap-1.5 sm:gap-2">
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
              className="flex items-center gap-1 rounded-xl border border-amber-400/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-bold text-amber-200 transition hover:border-amber-400/50 hover:bg-amber-500/20 sm:px-3"
            >
              <Coins className="h-3.5 w-3.5 text-amber-400 sm:h-4 sm:w-4" />
              <span>{user?.coins ?? 100}</span>
            </button>

            <button
              onClick={onOpenPro}
              className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition sm:gap-1.5 sm:px-3 sm:text-xs ${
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
              title="Edit Profile, Name & Gender"
              className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-2.5 py-1.5 text-xs font-semibold text-slate-100 transition hover:border-violet-400/50 hover:bg-white/[0.12]"
            >
              <span className="text-base leading-none">{user?.avatar || '⚡'}</span>
              <span className="hidden max-w-[90px] truncate md:inline">
                {user?.nickname || 'Guest'}
              </span>
              <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-violet-200">
                Profile
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Dock (Thumb-Friendly Phone Navigation) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-white/10 bg-[#090912]/92 px-2 py-2 backdrop-blur-xl sm:hidden">
        <MobileNavBtn
          active={activeTab === 'match'}
          onClick={() => onTabChange('match')}
          icon={<Flame className="h-4 w-4" />}
          label="Match"
        />
        <MobileNavBtn
          active={activeTab === 'groups'}
          onClick={() => onTabChange('groups')}
          icon={<Users className="h-4 w-4" />}
          label="Groups"
        />
        <MobileNavBtn
          active={activeTab === 'friends'}
          onClick={() => onTabChange('friends')}
          icon={<MessageSquareHeart className="h-4 w-4" />}
          label={friendsCount > 0 ? `Friends (${friendsCount})` : 'Friends'}
        />
        <MobileNavBtn
          active={false}
          onClick={onOpenReferral}
          icon={<Share2 className="h-4 w-4 text-cyan-400" />}
          label="Invite"
        />
        <MobileNavBtn
          active={false}
          onClick={onOpenProfile}
          icon={<UserRound className="h-4 w-4 text-violet-300" />}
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

function MobileNavBtn({ active, onClick, icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[10px] font-semibold transition ${
        active ? 'text-violet-300' : 'text-slate-400 active:scale-95'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
