import { useEffect, useState } from 'react';
import {
  Disc3,
  Film,
  MonitorUp,
  Music2,
  Pause,
  Play,
  Radio,
  Sparkles,
  X,
  Youtube,
} from 'lucide-react';
import { extractYouTubeId } from '../utils/api';
import { lofiAudio } from '../utils/lofiAudio';

const REACTIONS = ['❤️', '🔥', '😂', '🍿', '🎧', '👏'];

export default function VibeSyncPanel({
  stations = [],
  syncState,
  onEmitSync,
  onClose,
  canScreenShare = false,
  isScreenSharing = false,
  onToggleScreenShare,
  titleLabel = 'Vibe Sync • Listen & Watch Together',
}) {
  const [tab, setTab] = useState('youtube'); // youtube | lofi | screen
  const [urlInput, setUrlInput] = useState('');
  const [floatingReactions, setFloatingReactions] = useState([]);

  const activeMode = syncState?.sourceType || tab;
  const isPlaying = syncState?.isPlaying ?? false;
  const activeYoutubeId = syncState?.youtubeId || 'jfKfPfyJRdk';
  const activeTitle = syncState?.title || 'Late Night Study & Lo-Fi Beats';

  useEffect(() => {
    if (syncState?.sourceType === 'lofi' && syncState?.isPlaying) {
      lofiAudio.start(syncState.bpm || 72);
    } else {
      lofiAudio.stop();
    }
    return () => lofiAudio.stop();
  }, [syncState?.sourceType, syncState?.isPlaying, syncState?.bpm]);

  useEffect(() => {
    if (syncState?.action === 'reaction' && syncState?.emoji) {
      const id = `${Date.now()}_${Math.random()}`;
      setFloatingReactions((prev) => [...prev.slice(-8), { id, emoji: syncState.emoji }]);
      const timer = setTimeout(() => {
        setFloatingReactions((prev) => prev.filter((r) => r.id !== id));
      }, 2100);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [syncState]);

  const handleLoadYoutube = (e) => {
    e.preventDefault();
    const id = extractYouTubeId(urlInput);
    if (!id) return;
    onEmitSync({
      action: 'load',
      sourceType: 'youtube',
      youtubeId: id,
      title: `YouTube Sync (${id})`,
      isPlaying: true,
    });
    setUrlInput('');
  };

  const handleSelectStation = (station) => {
    setTab(station.sourceType);
    onEmitSync({
      action: 'load',
      sourceType: station.sourceType,
      youtubeId: station.youtubeId || '',
      title: station.title,
      bpm: station.bpm || 72,
      isPlaying: true,
    });
  };

  const togglePlay = () => {
    onEmitSync({
      action: isPlaying ? 'pause' : 'play',
      sourceType: activeMode,
      youtubeId: activeYoutubeId,
      title: activeTitle,
      bpm: syncState?.bpm || 72,
      isPlaying: !isPlaying,
    });
  };

  const sendReaction = (emoji) => {
    onEmitSync({
      action: 'reaction',
      emoji,
      sourceType: activeMode,
      youtubeId: activeYoutubeId,
      title: activeTitle,
      isPlaying,
    });
  };

  return (
    <div className="glass-card relative overflow-hidden rounded-2xl p-4 shadow-2xl shadow-violet-950/30">
      {/* Floating Emoji Overlay */}
      <div className="pointer-events-none absolute inset-x-0 bottom-14 z-20 flex justify-around">
        {floatingReactions.map((r) => (
          <span key={r.id} className="animate-reaction-float text-3xl drop-shadow-lg">
            {r.emoji}
          </span>
        ))}
      </div>

      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-cyan-500 text-white">
            <Music2 className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-white">{titleLabel}</h3>
            <p className="text-[11px] text-slate-400">
              {syncState?.senderName
                ? `Synced by ${syncState.senderName}`
                : 'Play songs, YouTube videos, or study lo-fi together'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setTab('youtube')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              tab === 'youtube'
                ? 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/40'
                : 'text-slate-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Youtube className="mr-1 inline h-3.5 w-3.5" />
            YouTube
          </button>
          <button
            onClick={() => setTab('lofi')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              tab === 'lofi'
                ? 'bg-violet-500/20 text-violet-200 ring-1 ring-violet-400/40'
                : 'text-slate-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Radio className="mr-1 inline h-3.5 w-3.5" />
            Lo-Fi Radio
          </button>
          {canScreenShare && (
            <button
              onClick={() => setTab('screen')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                tab === 'screen'
                  ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/40'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Film className="mr-1 inline h-3.5 w-3.5" />
              Watch Party
            </button>
          )}
          {onClose && (
            <button
              onClick={onClose}
              title="Close Vibe Sync"
              className="ml-1 rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Stage Area */}
      {tab === 'youtube' && (
        <div className="space-y-3">
          <form onSubmit={handleLoadYoutube} className="flex gap-2">
            <input
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Paste any YouTube song, movie, or lecture link..."
              className="flex-1 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-rose-500 to-fuchsia-600 px-4 py-2 text-xs font-bold text-white transition hover:brightness-110"
            >
              Sync Play
            </button>
          </form>

          <div className="overflow-hidden rounded-xl border border-white/10 bg-black/60">
            <div className="aspect-video w-full">
              <iframe
                title="Vibe Sync Player"
                className="h-full w-full"
                src={`https://www.youtube.com/embed/${activeYoutubeId}?autoplay=${
                  isPlaying ? 1 : 0
                }&enablejsapi=1&rel=0`}
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}

      {tab === 'lofi' && (
        <div className="rounded-xl border border-white/10 bg-gradient-to-br from-violet-950/60 via-slate-900/80 to-fuchsia-950/50 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-300 ring-1 ring-violet-400/30 ${
                  isPlaying ? 'animate-spin' : ''
                }`}
                style={{ animationDuration: '6s' }}
              >
                <Disc3 className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">{activeTitle}</p>
                <p className="text-xs text-violet-300/80">
                  {isPlaying ? 'Now Playing Together • Synced Audio' : 'Paused • Tap Play to Sync'}
                </p>
              </div>
            </div>

            <button
              onClick={togglePlay}
              className="flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-950 transition hover:scale-105"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
          </div>
        </div>
      )}

      {tab === 'screen' && canScreenShare && (
        <div className="rounded-xl border border-cyan-400/20 bg-cyan-950/20 p-4 text-center">
          <MonitorUp className="mx-auto mb-2 h-8 w-8 text-cyan-300" />
          <p className="text-sm font-semibold text-white">P2P Movie / Tab Watch Party</p>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-300">
            Share a browser tab or local movie player directly over WebRTC with zero upload delay.
          </p>
          <button
            onClick={onToggleScreenShare}
            className={`mt-3 rounded-xl px-4 py-2 text-xs font-bold transition ${
              isScreenSharing
                ? 'bg-rose-500 text-white hover:bg-rose-600'
                : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
            }`}
          >
            {isScreenSharing ? 'Stop Sharing Screen' : 'Share Tab / Movie Now'}
          </button>
        </div>
      )}

      {/* Quick Stations + Live Reactions */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {stations.map((st) => (
            <button
              key={st.id}
              onClick={() => handleSelectStation(st)}
              className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-violet-400/40 hover:bg-violet-500/15"
            >
              <Sparkles className="h-3 w-3 text-violet-400" />
              <span>{st.mood}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 rounded-full border border-white/10 bg-black/30 px-2 py-1">
          {REACTIONS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => sendReaction(emoji)}
              className="rounded-full px-1.5 py-0.5 text-sm transition hover:scale-125"
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
