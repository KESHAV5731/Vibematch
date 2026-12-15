import { useEffect, useRef, useState } from 'react';
import { Crown, MessageSquareHeart, Send } from 'lucide-react';

export default function FriendsView({
  user,
  friends = [],
  activeFriend,
  directMessages = [],
  onSelectFriend,
  onSendDirectMessage,
  onGoMatch,
}) {
  const [text, setText] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [directMessages]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!text.trim() || !activeFriend) return;
    onSendDirectMessage(activeFriend.id, text);
    setText('');
  };

  return (
    <div className="mx-auto w-full max-w-6xl overflow-x-clip px-3 py-6 sm:px-4">
      <div className="mb-5">
        <h1 className="font-display text-2xl font-bold text-white">Mutual Vibe Matches</h1>
        <p className="text-xs text-slate-400 sm:text-sm">
          Strangers where you both tapped <strong>Keep</strong> stay connected here for direct
          chats anytime.
        </p>
      </div>

      {friends.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center">
          <MessageSquareHeart className="mx-auto mb-3 h-10 w-10 text-fuchsia-400" />
          <h2 className="font-display text-lg font-bold text-white">No mutual friends yet</h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-400 sm:text-sm">
            Start a 1-on-1 match and tap <strong>Keep</strong> when you click with someone. Once
            they tap Keep too, they appear right here!
          </p>
          <button
            onClick={onGoMatch}
            className="mt-5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2.5 text-xs font-bold text-white"
          >
            Find a Stranger Now
          </button>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Friends Sidebar */}
          <div className="glass-card min-w-0 space-y-2 rounded-2xl p-3 lg:col-span-4">
            {friends.map((f) => {
              const selected = activeFriend?.id === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => onSelectFriend(f)}
                  className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition ${
                    selected
                      ? 'bg-gradient-to-r from-violet-600/30 to-fuchsia-600/30 ring-1 ring-violet-400/40'
                      : 'hover:bg-white/[0.05]'
                  }`}
                >
                  <span className="text-2xl">{f.avatar}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-bold text-white">{f.nickname}</p>
                      {f.isPro && <Crown className="h-3.5 w-3.5 text-fuchsia-400" />}
                    </div>
                    <p className="text-[11px] text-slate-400">{f.region}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Direct Chat Pane */}
          <div className="glass-card flex h-[480px] min-w-0 flex-col overflow-hidden rounded-2xl lg:col-span-8">
            {activeFriend ? (
              <>
                <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
                  <span className="text-2xl">{activeFriend.avatar}</span>
                  <div>
                    <p className="font-display text-sm font-bold text-white">
                      {activeFriend.nickname}
                    </p>
                    <p className="text-[11px] text-emerald-400">Mutual Vibe Match</p>
                  </div>
                </div>

                <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
                  {directMessages.map((m) => {
                    const mine = m.fromId === user?.id;
                    return (
                      <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm ${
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
                  onSubmit={handleSend}
                  className="flex items-center gap-2 border-t border-white/10 bg-black/30 p-3"
                >
                  <input
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={`Message ${activeFriend.nickname}...`}
                    className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white focus:border-violet-400 focus:outline-none sm:text-sm"
                  />
                  <button
                    type="submit"
                    disabled={!text.trim()}
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white disabled:opacity-40"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center text-xs text-slate-400">
                Select a friend to start chatting
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
