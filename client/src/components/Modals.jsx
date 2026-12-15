import { useEffect, useState } from 'react';
import { Check, Coins, Copy, Crown, Gift, MessageSquarePlus, Share2, ShieldAlert, ShieldCheck, Sparkles, Star, UserCheck, Users, VenetianMask, X, Zap } from 'lucide-react';
import { validateDisplayName } from '../utils/nameCheck';

export function WalletModal({
  user,
  coinPacks = [],
  paymentsEnabled = false,
  transactions = [],
  onClose,
  onBuyPack,
  onClaimDaily,
  onWatchRewardAd,
}) {
  const [adCountdown, setAdCountdown] = useState(0);

  useEffect(() => {
    if (adCountdown <= 0) return undefined;
    const timer = setTimeout(() => {
      if (adCountdown === 1) {
        onWatchRewardAd();
      }
      setAdCountdown((c) => c - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [adCountdown, onWatchRewardAd]);

  return (
    <ModalShell title="Coin Wallet & Rewards" onClose={onClose}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/25 bg-gradient-to-r from-amber-500/15 to-orange-500/10 p-4">
        <div className="flex items-center gap-3">
          <Coins className="h-8 w-8 text-amber-400" />
          <div>
            <p className="text-xs text-amber-200/80">Available Balance</p>
            <p className="font-display text-2xl font-bold text-white">{user?.coins ?? 0} Coins</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onClaimDaily}
            className="rounded-xl border border-emerald-400/30 bg-emerald-500/20 px-3 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/30"
          >
            <Gift className="mr-1 inline h-3.5 w-3.5" />
            Daily +35
          </button>
          <button
            disabled={adCountdown > 0}
            onClick={() => setAdCountdown(4)}
            className="rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60"
          >
            <Zap className="mr-1 inline h-3.5 w-3.5" />
            {adCountdown > 0 ? `Reward in ${adCountdown}s...` : 'Watch Ad +25'}
          </button>
        </div>
      </div>

      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Top Up Coins (UPI / Card / Razorpay)
        </h3>
        {!paymentsEnabled && (
          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
            Checkout Launching Soon
          </span>
        )}
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {coinPacks.map((pack) => (
          <button
            key={pack.id}
            onClick={() => onBuyPack(pack.id)}
            className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 text-left transition hover:border-amber-400/50 hover:bg-amber-500/10"
          >
            <div>
              <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold text-violet-200">
                {pack.badge}
              </span>
              <p className="mt-1 font-display text-sm font-bold text-white">{pack.coins} Coins</p>
              <p className="text-[11px] text-slate-400">{pack.name}</p>
            </div>
            <div className="text-right">
              <p className="font-display text-sm font-bold text-amber-300">₹{pack.priceInr}</p>
              <p className="text-[10px] text-slate-400">
                {paymentsEnabled ? `$${pack.priceUsd}` : 'Soon'}
              </p>
            </div>
          </button>
        ))}
      </div>

      {transactions.length > 0 && (
        <div className="mt-4">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            Recent Activity
          </h3>
          <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
            {transactions.slice(0, 8).map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between rounded-xl bg-white/[0.03] px-3 py-2 text-xs"
              >
                <span className="capitalize text-slate-300">{tx.type.replace('_', ' ')}</span>
                <span
                  className={`font-bold ${
                    tx.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} 🪙
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </ModalShell>
  );
}

export function ProModal({ user, proPlan, paymentsEnabled = false, onClose, onActivatePro }) {
  return (
    <ModalShell title="Upgrade to VibeMatch Pro" onClose={onClose}>
      <div className="rounded-2xl border border-fuchsia-400/30 bg-gradient-to-br from-violet-950/70 via-fuchsia-950/40 to-cyan-950/40 p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Crown className="h-7 w-7 text-fuchsia-300" />
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                {proPlan?.name || 'VibeMatch Pro'}
              </h3>
              <p className="text-xs text-fuchsia-200/80">Unlock full power & zero ads</p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-display text-xl font-bold text-white">
              ₹{proPlan?.priceInr || 199}
            </p>
            <p className="text-[11px] text-slate-300">/ month (${proPlan?.priceUsd || 3.99})</p>
          </div>
        </div>

        <ul className="mt-4 space-y-2">
          {(proPlan?.perks || []).map((perk) => (
            <li key={perk} className="flex items-center gap-2 text-xs text-slate-100">
              <Check className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>{perk}</span>
            </li>
          ))}
        </ul>

        <button
          disabled={user?.isPro}
          onClick={onActivatePro}
          className="mt-5 w-full rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 py-3 font-display text-sm font-bold text-white shadow-lg transition hover:brightness-110 disabled:opacity-60"
        >
          {user?.isPro
            ? 'Pro Membership Active ✓'
            : paymentsEnabled
              ? 'Activate Pro (+250 Bonus Coins)'
              : 'UPI / Card Checkout Launching Soon'}
        </button>
      </div>
    </ModalShell>
  );
}

const GENDER_OPTIONS = [
  { id: 'male', label: 'Male' },
  { id: 'female', label: 'Female' },
  { id: 'nonbinary', label: 'Non-binary' },
  { id: 'unspecified', label: 'Prefer not to say' },
];

export function NameSetupModal({
  user,
  avatars = [],
  regions = [],
  anonymousMode = false,
  onToggleAnonymousMode,
  onClose,
  onSave,
}) {
  const initialName = user?.nickname && !/^Vibe_\d+$/.test(user.nickname) ? user.nickname : '';
  const [nickname, setNickname] = useState(initialName);
  const [avatar, setAvatar] = useState(user?.avatar || '⚡');
  const [gender, setGender] = useState(user?.gender || 'unspecified');
  const [region, setRegion] = useState(user?.region || 'Global');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const check = validateDisplayName(nickname);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSave({ nickname: check.cleanName, avatar, gender, region });
    } catch (err) {
      setError(err.message || 'Could not save name');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title="What do you call your name?" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-3 text-xs text-emerald-100">
          <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
          <span>
            Choose a genuine name before starting your chat. Abusive words, links, or fake symbols
            are blocked to keep chats respectful and verified.
          </span>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">
            Your Name (2–24 letters)
          </label>
          <input
            autoFocus
            required
            value={nickname}
            onChange={(e) => {
              setNickname(e.target.value);
              if (error) setError('');
            }}
            maxLength={24}
            placeholder="e.g. Aarav, Priya, Alex..."
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
          {error && <p className="mt-1.5 text-xs font-semibold text-rose-400">{error}</p>}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-300">
            Your Gender
          </label>
          <div className="grid grid-cols-2 gap-2">
            {GENDER_OPTIONS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGender(g.id)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  gender === g.id
                    ? 'border-violet-400 bg-violet-500/25 text-white'
                    : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-300">Pick Avatar</label>
          <div className="flex flex-wrap gap-2">
            {avatars.map((a) => (
              <button
                type="button"
                key={a}
                onClick={() => setAvatar(a)}
                className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg transition ${
                  avatar === a
                    ? 'bg-violet-600 ring-2 ring-violet-300'
                    : 'border border-white/10 bg-white/5 hover:bg-white/10'
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Your Country / Region</label>
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
          >
            {regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => onToggleAnonymousMode?.(!anonymousMode)}
          className={`flex w-full items-center justify-between gap-2 rounded-xl border p-3 text-left text-xs transition ${
            anonymousMode
              ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-100'
              : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.06]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <VenetianMask className="h-4 w-4 shrink-0 text-cyan-300" />
            <div>
              <p className="font-bold text-white">Hide my name in 1-on-1 Stranger Chats</p>
              <p className="text-[11px] text-slate-400">
                Shows you as Anonymous #XXXX to strangers
              </p>
            </div>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
              anonymousMode ? 'bg-cyan-400 text-slate-950' : 'bg-white/10 text-slate-300'
            }`}
          >
            {anonymousMode ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-cyan-500 py-3 text-sm font-bold text-white shadow-lg transition hover:brightness-110 disabled:opacity-50"
        >
          {saving ? 'Verifying & Saving...' : 'Save Name & Start Chatting →'}
        </button>
      </form>
    </ModalShell>
  );
}

export function ProfileModal({
  user,
  avatars = [],
  regions = [],
  anonymousMode = false,
  onToggleAnonymousMode,
  onClose,
  onSave,
}) {
  const [nickname, setNickname] = useState(user?.nickname || '');
  const [avatar, setAvatar] = useState(user?.avatar || '⚡');
  const [gender, setGender] = useState(user?.gender || 'unspecified');
  const [region, setRegion] = useState(user?.region || 'Global');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const check = validateDisplayName(nickname);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSave({ nickname: check.cleanName, avatar, gender, region });
    } catch (err) {
      setError(err.message || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title="Your Profile & Identity" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-300">Pick Avatar</label>
          <div className="flex flex-wrap gap-2">
            {avatars.map((a) => (
              <button
                type="button"
                key={a}
                onClick={() => setAvatar(a)}
                className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl transition ${
                  avatar === a
                    ? 'bg-violet-600 ring-2 ring-violet-300'
                    : 'border border-white/10 bg-white/5 hover:bg-white/10'
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">
            Display Name (Editable anytime)
          </label>
          <input
            required
            value={nickname}
            onChange={(e) => {
              setNickname(e.target.value);
              if (error) setError('');
            }}
            maxLength={24}
            className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
          />
          {error && <p className="mt-1.5 text-xs font-semibold text-rose-400">{error}</p>}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-300">
            Gender (Male / Female)
          </label>
          <div className="grid grid-cols-2 gap-2">
            {GENDER_OPTIONS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGender(g.id)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  gender === g.id
                    ? 'border-violet-400 bg-violet-500/25 text-white'
                    : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Country / Region</label>
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
          >
            {regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => onToggleAnonymousMode?.(!anonymousMode)}
          className={`flex w-full items-center justify-between gap-2 rounded-xl border p-3 text-left text-xs transition ${
            anonymousMode
              ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-100'
              : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.06]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <VenetianMask className="h-4 w-4 shrink-0 text-cyan-300" />
            <div>
              <p className="font-bold text-white">Anonymous Mode (1-on-1 Chats)</p>
              <p className="text-[11px] text-slate-400">
                Strangers see Anonymous #XXXX instead of your name
              </p>
            </div>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
              anonymousMode ? 'bg-cyan-400 text-slate-950' : 'bg-white/10 text-slate-300'
            }`}
          >
            {anonymousMode ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          type="submit"
          disabled={saving}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 py-2.5 text-sm font-bold text-white disabled:opacity-50"
        >
          <ShieldCheck className="h-4 w-4" />
          <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
        </button>
      </form>
    </ModalShell>
  );
}

export function CreateGroupModal({ categories = [], onClose, onCreate }) {
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('study');
  const [description, setDescription] = useState('');
  const [entryCoins, setEntryCoins] = useState(0);
  const [passcode, setPasscode] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreate({
      title,
      topic,
      description,
      entryCoins: Number(entryCoins) || 0,
      passcode: passcode.trim() || null,
      isPrivate: Boolean(passcode.trim()),
    });
  };

  return (
    <ModalShell title="Create Student or Topic Group" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Group Name</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. GATE CSE 2027 Prep or Midnight Lo-Fi Club"
            className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Category</label>
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
            >
              {categories
                .filter((c) => c.id !== 'all')
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              Entry Fee (Coins)
            </label>
            <input
              type="number"
              min="0"
              max="500"
              value={entryCoins}
              onChange={(e) => setEntryCoins(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">
            Description (Optional)
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What will people discuss or study together?"
            className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">
            Passcode Lock (Optional for private study batch)
          </label>
          <input
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Leave blank for open group"
            className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 py-2.5 text-sm font-bold text-white"
        >
          <Sparkles className="mr-1 inline h-4 w-4" /> Launch Group
        </button>
      </form>
    </ModalShell>
  );
}

export function ReportModal({ partnerName, onClose, onSubmit }) {
  const [reason, setReason] = useState('inappropriate_behavior');

  return (
    <ModalShell title={`Report ${partnerName || 'Stranger'}`} onClose={onClose}>
      <div className="space-y-3">
        <div className="flex items-center gap-2 rounded-xl bg-rose-500/10 p-3 text-xs text-rose-200">
          <ShieldAlert className="h-5 w-5 shrink-0 text-rose-400" />
          <span>Reporting immediately ends this chat and flags the account for moderation.</span>
        </div>

        <select
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white"
        >
          <option value="inappropriate_behavior">Inappropriate behavior / nudity</option>
          <option value="harassment">Harassment or abusive language</option>
          <option value="spam">Spam or scam links</option>
          <option value="underage">Safety concern</option>
        </select>

        <div className="flex justify-end gap-2 pt-2">
          <button
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10"
          >
            Cancel
          </button>
          <button
            onClick={() => onSubmit(reason)}
            className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
          >
            Submit Report & End
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export function ReferralModal({ user, referralStats, onClose, onApplyCode }) {
  const [codeInput, setCodeInput] = useState('');
  const [copied, setCopied] = useState(false);

  const code = referralStats?.referralCode || user?.referralCode || '';
  const inviteLink = code ? `${window.location.origin}/?ref=${code}` : window.location.origin;

  const copyText = (txt) => {
    navigator.clipboard?.writeText(txt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!codeInput.trim()) return;
    onApplyCode(codeInput.trim());
    setCodeInput('');
  };

  return (
    <ModalShell title="Refer Friends & Earn Coins" onClose={onClose}>
      <div className="space-y-4">
        <div className="rounded-2xl border border-cyan-400/30 bg-gradient-to-br from-cyan-950/60 to-violet-950/60 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-500/20 text-cyan-300">
              <Share2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-white">
                You get +{referralStats?.rewardPerInvite || 75} Coins • Friend gets +
                {referralStats?.friendWelcomeBonus || 50} Coins
              </h3>
              <p className="text-xs text-slate-300">
                Share your link on WhatsApp, Instagram, or college groups!
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/15 bg-black/50 p-2">
            <input
              readOnly
              value={inviteLink}
              className="min-w-0 flex-1 bg-transparent px-2 text-xs text-cyan-200 focus:outline-none"
            />
            <button
              onClick={() => copyText(inviteLink)}
              className="flex items-center gap-1 rounded-lg bg-cyan-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-300"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy Link'}</span>
            </button>
          </div>

          <div className="mt-2 flex items-center justify-between text-xs text-slate-300">
            <span>
              Your Code: <strong className="font-mono text-white">{code}</strong>
            </span>
            <button
              onClick={() => copyText(code)}
              className="text-cyan-300 underline hover:text-cyan-200"
            >
              Copy Code
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-center">
            <Users className="mx-auto mb-1 h-4 w-4 text-violet-300" />
            <p className="font-display text-xl font-bold text-white">
              {referralStats?.referredCount || 0}
            </p>
            <p className="text-[11px] text-slate-400">Friends Invited</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-center">
            <Coins className="mx-auto mb-1 h-4 w-4 text-amber-400" />
            <p className="font-display text-xl font-bold text-amber-300">
              +{referralStats?.totalEarned || 0}
            </p>
            <p className="text-[11px] text-slate-400">Coins Earned</p>
          </div>
        </div>

        {/* Enter a friend's code */}
        {!user?.referredBy ? (
          <form onSubmit={handleSubmit} className="space-y-2 border-t border-white/10 pt-3">
            <label className="block text-xs font-semibold text-slate-300">
              Have a friend&apos;s referral code? Claim +{referralStats?.friendWelcomeBonus || 50}{' '}
              Coins
            </label>
            <div className="flex gap-2">
              <input
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="Enter code (e.g. VIBE12345)"
                className="flex-1 rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs font-mono uppercase text-white focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2 text-xs font-bold text-white"
              >
                Claim
              </button>
            </div>
          </form>
        ) : (
          <p className="rounded-xl bg-emerald-500/10 px-3 py-2 text-center text-xs font-semibold text-emerald-300">
            Referral welcome bonus already claimed ✓
          </p>
        )}
      </div>
    </ModalShell>
  );
}

export function FeedbackModal({ onClose, onSubmit }) {
  const [rating, setRating] = useState(5);
  const [category, setCategory] = useState('feature');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onSubmit({ rating, category, message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell title="Send Feedback to VibeMatch" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-300">
            Rate Your Experience
          </label>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                  star <= rating
                    ? 'border-amber-400/50 bg-amber-500/20 text-amber-300'
                    : 'border-white/10 bg-white/5 text-slate-500 hover:text-slate-300'
                }`}
              >
                <Star className={`h-4 w-4 ${star <= rating ? 'fill-amber-300' : ''}`} />
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-300">Category</label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { id: 'feature', label: 'Feature Idea' },
              { id: 'ui', label: 'UI / Look' },
              { id: 'bug', label: 'Bug Report' },
              { id: 'general', label: 'General' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                  category === cat.id
                    ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                    : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/10'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Your Feedback</label>
          <textarea
            required
            rows={4}
            maxLength={800}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tell us what you love, what feature we should add next, or any issue you noticed..."
            className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none sm:text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || !message.trim()}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-50"
        >
          <MessageSquarePlus className="h-4 w-4" />
          <span>{submitting ? 'Sending...' : 'Submit Feedback'}</span>
        </button>
      </form>
    </ModalShell>
  );
}

function ModalShell({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-md sm:p-4">
      <div className="glass-panel max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-3xl p-4 shadow-2xl sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-white">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
