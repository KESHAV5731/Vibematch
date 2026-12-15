import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Coins,
  Crown,
  Lock,
  Music2,
  Plus,
  Search,
  Send,
  Users,
} from 'lucide-react';
import VibeSyncPanel from './VibeSyncPanel';
import { Banner320x50 } from './AdBanner';

export default function GroupsView({
  user,
  rooms = [],
  categories = [],
  roomCounts = {},
  vibeStations = [],
  activeRoom,
  roomMessages = [],
  roomMediaState,
  onJoinRoom,
  onLeaveRoom,
  onSendRoomMessage,
  onEmitRoomVibeSync,
  onOpenCreateRoom,
}) {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [text, setText] = useState('');
  const [showGroupMedia, setShowGroupMedia] = useState(false);
  const [passcodePromptRoom, setPasscodePromptRoom] = useState(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [roomMessages]);

  useEffect(() => {
    if (roomMediaState) setShowGroupMedia(true);
  }, [roomMediaState?.sentAt]);

  const filteredRooms = rooms.filter((r) => {
    const matchCat = selectedCategory === 'all' || r.topic === selectedCategory;
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      r.title.toLowerCase().includes(q) ||
      (r.description || '').toLowerCase().includes(q) ||
      r.topic.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  const handleJoinClick = (room) => {
    if (!room.unlocked && room.hasPasscode) {
      setPasscodePromptRoom(room);
      setPasscodeInput('');
      return;
    }
    onJoinRoom(room, '');
  };

  const handleSubmitMessage = (e) => {
    e.preventDefault();
    if (!text.trim() || !activeRoom) return;
    onSendRoomMessage(activeRoom.id, text);
    setText('');
  };

  if (activeRoom) {
    const liveCount = roomCounts[activeRoom.id] || 1;
    return (
      <div className="mx-auto w-full max-w-6xl overflow-x-clip px-3 py-5 sm:px-4">
        <div className="glass-card mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              onClick={onLeaveRoom}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-200 hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-bold text-white">{activeRoom.title}</h2>
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                  ● {liveCount} online
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {activeRoom.description || `Topic: ${activeRoom.topic} • Host: ${activeRoom.hostName}`}
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowGroupMedia(!showGroupMedia)}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              showGroupMedia
                ? 'bg-gradient-to-r from-fuchsia-600 to-cyan-500 text-white'
                : 'border border-white/15 bg-white/5 text-slate-200 hover:border-violet-400/40'
            }`}
          >
            <Music2 className="h-4 w-4" />
            <span>{showGroupMedia ? 'Hide Focus / Watch Sync' : 'Open Study Lo-Fi / Video Sync'}</span>
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          {showGroupMedia && (
            <div className="min-w-0 lg:col-span-6">
              <VibeSyncPanel
                stations={vibeStations}
                syncState={roomMediaState}
                onEmitSync={(payload) => onEmitRoomVibeSync(activeRoom.id, payload)}
                onClose={() => setShowGroupMedia(false)}
                titleLabel="Group Focus Music & Video Sync"
              />
            </div>
          )}

          <div
            className={`glass-card flex h-[540px] min-w-0 flex-col overflow-hidden rounded-2xl ${
              showGroupMedia ? 'lg:col-span-6' : 'lg:col-span-12'
            }`}
          >
            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {roomMessages.map((m) => {
                if (m.type === 'system') {
                  return (
                    <div
                      key={m.id}
                      className="mx-auto max-w-md rounded-xl bg-white/[0.04] px-3 py-1 text-center text-xs text-slate-400"
                    >
                      {m.text}
                    </div>
                  );
                }
                const mine = m.senderId === user?.id;
                return (
                  <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                    <span className="mb-0.5 flex items-center gap-1 px-1 text-[11px] text-slate-400">
                      <span>{m.senderAvatar}</span>
                      <span className="font-semibold text-slate-300">{m.senderName}</span>
                      {m.isPro && <Crown className="h-3 w-3 text-fuchsia-400" />}
                    </span>
                    <div
                      className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm ${
                        mine
                          ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white'
                          : 'border border-white/10 bg-white/[0.06] text-slate-100'
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>

            <form
              onSubmit={handleSubmitMessage}
              className="flex items-center gap-2 border-t border-white/10 bg-black/30 p-3"
            >
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Share notes, thoughts, or discuss with the group..."
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none sm:text-sm"
              />
              <button
                type="submit"
                disabled={!text.trim()}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl overflow-x-clip px-3 py-6 sm:px-4">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3 py-1 text-[11px] font-bold text-cyan-200">
            <BookOpen className="h-3.5 w-3.5" />
            <span>Student Study Halls & Community Lounges</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Create or Join Discussion Groups
          </h1>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Students can host exam/coding study rooms, or anyone can launch public or coin-gated
            hangout groups.
          </p>
        </div>

        <button
          onClick={onOpenCreateRoom}
          className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-violet-600/25 transition hover:brightness-110 sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Create Group</span>
        </button>
      </div>

      {/* Search + Category Pills */}
      <div className="mb-6 space-y-3">
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search JEE, coding, music, chai talks..."
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2 pl-10 pr-4 text-xs text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none sm:text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(categories.length
            ? categories
            : [
                { id: 'all', label: 'All Groups' },
                { id: 'study', label: 'Study & Exams' },
                { id: 'tech', label: 'Tech & Coding' },
                { id: 'music', label: 'Music & Movies' },
              ]
          ).map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedCategory === cat.id
                  ? 'bg-white text-slate-950'
                  : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Groups Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredRooms.map((room) => {
          const live = roomCounts[room.id] || 0;
          return (
            <div
              key={room.id}
              className="glass-card flex flex-col justify-between rounded-2xl p-5 transition hover:border-violet-400/40"
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-violet-200">
                    {room.topic}
                  </span>
                  <div className="flex items-center gap-2 text-xs">
                    {room.hasPasscode && <Lock className="h-3.5 w-3.5 text-amber-300" />}
                    {room.entryCoins > 0 && (
                      <span className="flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                        <Coins className="h-3 w-3" /> {room.entryCoins}
                      </span>
                    )}
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
                      <Users className="h-3.5 w-3.5" /> {live}/{room.maxMembers}
                    </span>
                  </div>
                </div>

                <h3 className="font-display text-base font-bold text-white">{room.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  {room.description || 'Open group discussion & synced focus lounge.'}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                <span className="text-[11px] text-slate-400">Host: {room.hostName}</span>
                <button
                  onClick={() => handleJoinClick(room)}
                  className="rounded-xl bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-gradient-to-r hover:from-violet-600 hover:to-fuchsia-600"
                >
                  {room.unlocked || room.entryCoins === 0
                    ? 'Join Group →'
                    : `Unlock (${room.entryCoins} 🪙)`}
                </button>
              </div>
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

      {/* Passcode Prompt Modal */}
      {passcodePromptRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-sm rounded-2xl p-5">
            <h3 className="font-display text-base font-bold text-white">
              Enter Passcode for {passcodePromptRoom.title}
            </h3>
            <input
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder="Group passcode..."
              className="mt-3 w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setPasscodePromptRoom(null)}
                className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onJoinRoom(passcodePromptRoom, passcodeInput);
                  setPasscodePromptRoom(null);
                }}
                className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white"
              >
                Join
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
