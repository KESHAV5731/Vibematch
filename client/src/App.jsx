import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import AgeGateModal from './components/AgeGateModal';
import AiCompanionView from './components/AiCompanionView';
import ChatStage from './components/ChatStage';
import Footer from './components/Footer';
import FriendsView from './components/FriendsView';
import GroupsView from './components/GroupsView';
import InfoModal from './components/InfoModal';
import MatchLobby from './components/MatchLobby';
import {
  CreateGroupModal,
  FeedbackModal,
  NameSetupModal,
  ProModal,
  ProfileModal,
  ReferralModal,
  ReportModal,
  WalletModal,
} from './components/Modals';
import Navbar from './components/Navbar';
import PolicyModal from './components/PolicyModal';
import { useWebRTC } from './hooks/useWebRTC';
import {
  apiFetch,
  clearSavedSession,
  getSavedSessionToken,
  getSavedUserId,
  saveSessionToken,
  saveUserId,
} from './utils/api';

export default function App() {
  const [socket, setSocket] = useState(null);
  const [user, setUser] = useState(null);
  const [catalog, setCatalog] = useState({});
  const [stats, setStats] = useState({ onlineUsers: 1, roomCounts: {} });
  const [activeTab, setActiveTab] = useState('match'); // match | groups | friends
  const [toast, setToast] = useState(null);

  // Match Lobby & Active Match State
  const [mode, setMode] = useState('text');
  const [interests, setInterests] = useState(['music', 'coding']);
  const [wantGender, setWantGender] = useState('any');
  const [wantRegion, setWantRegion] = useState('Global');
  const [useBoost, setUseBoost] = useState(false);
  const [anonymousMode, setAnonymousMode] = useState(
    () => localStorage.getItem('vibematch_anonymous_v1') === 'true'
  );
  const [isSearching, setIsSearching] = useState(false);
  const [myLang, setMyLang] = useState(() => localStorage.getItem('vibematch_lang') || 'en');
  const [autoTranslate, setAutoTranslate] = useState(true);

  const [match, setMatch] = useState(null);
  const [messages, setMessages] = useState([]);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [floatingGift, setFloatingGift] = useState(null);
  const [keepState, setKeepState] = useState('idle'); // idle | sent | mutual
  const [vibeSyncState, setVibeSyncState] = useState('idle'); // idle | pending | active
  const [vibeSyncInviteFrom, setVibeSyncInviteFrom] = useState('');
  const [vibeSyncMedia, setVibeSyncMedia] = useState(null);

  // Groups State
  const [rooms, setRooms] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [roomMessages, setRoomMessages] = useState([]);
  const [roomMediaState, setRoomMediaState] = useState(null);

  // Friends & Direct Messaging State
  const [friends, setFriends] = useState([]);
  const [activeFriend, setActiveFriend] = useState(null);
  const [directMessages, setDirectMessages] = useState([]);

  // AI Companion State
  const [aiPersonas, setAiPersonas] = useState([]);
  const [aiVoiceCost, setAiVoiceCost] = useState(15);
  const [aiVoiceUnlocked, setAiVoiceUnlocked] = useState(false);
  const [activeAiPersona, setActiveAiPersona] = useState(null);
  const [aiMessages, setAiMessages] = useState([]);
  const [aiTyping, setAiTyping] = useState(false);

  // Modals
  const [ageVerified, setAgeVerified] = useState(
    () => localStorage.getItem('vibematch_age_verified_v1') === 'true'
  );
  const [nameVerified, setNameVerified] = useState(
    () => localStorage.getItem('vibematch_name_set_v1') === 'true'
  );
  const [showPolicy, setShowPolicy] = useState(false);
  const [infoSection, setInfoSection] = useState(null);
  const [analyticsConsent, setAnalyticsConsent] = useState(
    () => localStorage.getItem('vibematch_analytics_consent') || ''
  );
  const [modal, setModal] = useState(null); // wallet | pro | profile | createGroup | report | referral | feedback | nameSetup
  const [transactions, setTransactions] = useState([]);
  const [referralStats, setReferralStats] = useState(null);
  const pendingActionRef = useRef(null);
  const lastBackAttemptRef = useRef(0);

  const toastTimerRef = useRef(null);
  const showToast = useCallback((text, tone = 'info') => {
    setToast({ text, tone });
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3400);
  }, []);

  const webrtc = useWebRTC(socket);
  const webrtcRef = useRef(webrtc);
  webrtcRef.current = webrtc;

  const refreshFriends = useCallback(async (userId) => {
    if (!userId) return;
    const data = await apiFetch(`/api/users/${userId}/friends`).catch(() => ({ friends: [] }));
    setFriends(data.friends || []);
  }, []);

  const refreshRooms = useCallback(async (userId) => {
    const data = await apiFetch(`/api/rooms?userId=${encodeURIComponent(userId || '')}`).catch(
      () => ({ rooms: [] })
    );
    setRooms(data.rooms || []);
  }, []);

  const refreshAi = useCallback(async (userId) => {
    const data = await apiFetch(`/api/ai/personas?userId=${encodeURIComponent(userId || '')}`).catch(
      () => null
    );
    if (data?.personas) {
      setAiPersonas(data.personas);
      setAiVoiceCost(data.voiceCost || 15);
      setAiVoiceUnlocked(Boolean(data.voiceUnlocked));
    }
  }, []);

  // Initial catalog + socket setup
  useEffect(() => {
    apiFetch('/api/catalog').then(setCatalog).catch(() => {});

    const s = io(window.location.origin, {
      transports: ['websocket', 'polling'],
    });
    setSocket(s);

    s.on('connect', () => {
      const savedId = getSavedUserId();
      const savedToken = getSavedSessionToken();
      const urlParams = new URLSearchParams(window.location.search);
      const refCode = urlParams.get('ref') || '';

      const authenticate = (uid, tok) => {
        s.emit(
          'auth:hello',
          { userId: uid || undefined, authToken: tok || undefined, referralCode: refCode },
          (res) => {
            if (res?.ok && res.user) {
              saveUserId(res.user.id);
              if (res.authToken) saveSessionToken(res.authToken);
              setUser(res.user);
              if (res.stats) setStats(res.stats);
              if (res.referralApplied) {
                showToast('Referral bonus unlocked! +50 Welcome Coins added!', 'success');
              }
              if (refCode) {
                window.history.replaceState({}, '', window.location.pathname);
              }
              refreshFriends(res.user.id);
              refreshRooms(res.user.id);
              refreshAi(res.user.id);
            } else if (res?.error === 'INVALID_SESSION_TOKEN' && uid) {
              clearSavedSession();
              authenticate('', '');
            } else if (res?.error) {
              showToast(res.error, 'error');
            }
          }
        );
      };

      authenticate(savedId, savedToken);
    });

    s.on('user:updated', (nextUser) => {
      setUser(nextUser);
    });

    s.on('referral:rewarded', ({ friendName, rewardCoins }) => {
      showToast(`${friendName} joined with your invite! +${rewardCoins} Coins earned!`, 'success');
    });

    s.on('stats:update', (nextStats) => {
      setStats(nextStats);
    });

    s.on('match:found', (payload) => {
      setIsSearching(false);
      setActiveTab('match');
      setMatch({ ...payload, ended: false });
      setMessages([
        {
          id: `sys_${Date.now()}`,
          type: 'system',
          text: `Connected with ${payload.partner.avatar} ${payload.partner.nickname}! Say hi or drop an Icebreaker.`,
        },
      ]);
      setPartnerTyping(false);
      setKeepState('idle');
      setVibeSyncState('idle');
      setVibeSyncInviteFrom('');
      setVibeSyncMedia(null);
      webrtcRef.current.startCall({
        mode: payload.mode,
        isInitiator: payload.isInitiator,
      });
    });

    s.on('match:ended', ({ reason }) => {
      webrtcRef.current.stopAllMedia();
      setMatch((prev) => (prev ? { ...prev, ended: true } : prev));
      setPartnerTyping(false);
      setVibeSyncState('idle');
      setMessages((prev) => [
        ...prev,
        {
          id: `sys_end_${Date.now()}`,
          type: 'system',
          text:
            reason === 'reported'
              ? 'Chat ended for safety review.'
              : 'Stranger disconnected. Tap Find Next to match someone new!',
        },
      ]);
    });

    s.on('chat:message', (msg) => {
      setMessages((prev) => [...prev, { ...msg, type: 'text' }]);
    });

    s.on('chat:typing', ({ isTyping }) => {
      setPartnerTyping(Boolean(isTyping));
    });

    s.on('chat:icebreaker', (card) => {
      setMessages((prev) => [...prev, { ...card, type: 'icebreaker' }]);
    });

    s.on('chat:gift', (giftEvent) => {
      setMessages((prev) => [...prev, { ...giftEvent, type: 'gift' }]);
      setFloatingGift(giftEvent);
      setTimeout(() => setFloatingGift(null), 2900);
    });

    s.on('match:keep_request', ({ fromName }) => {
      showToast(`${fromName} tapped Keep! Tap Keep to become Friends.`, 'success');
    });

    s.on('match:kept', ({ message }) => {
      setKeepState('mutual');
      setMessages((prev) => [...prev, { id: `kept_${Date.now()}`, type: 'system', text: message }]);
      showToast(message, 'success');
      const uid = getSavedUserId();
      if (uid) refreshFriends(uid);
    });

    s.on('vibesync:invited', ({ fromName }) => {
      setVibeSyncInviteFrom(fromName);
      showToast(`${fromName} invited you to Vibe Sync (Music/Watch Together)!`, 'info');
    });

    s.on('vibesync:started', ({ message }) => {
      setVibeSyncState('active');
      setVibeSyncInviteFrom('');
      setMessages((prev) => [...prev, { id: `vs_${Date.now()}`, type: 'system', text: message }]);
      showToast('Vibe Sync unlocked! Pick a song or video.', 'success');
    });

    s.on('vibesync:declined', ({ byName }) => {
      setVibeSyncState('idle');
      showToast(`${byName} is not ready for Vibe Sync yet.`, 'info');
    });

    s.on('vibesync:state', (state) => {
      setVibeSyncMedia(state);
    });

    s.on('vibesync:closed', () => {
      setVibeSyncState('idle');
      setVibeSyncMedia(null);
    });

    s.on('rooms:created', (newRoom) => {
      setRooms((prev) => {
        if (prev.some((r) => r.id === newRoom.id)) return prev;
        return [newRoom, ...prev];
      });
    });

    s.on('room:system', (evt) => {
      setRoomMessages((prev) => [...prev, { ...evt, type: 'system' }]);
    });

    s.on('room:message', (msg) => {
      setRoomMessages((prev) => [...prev, { ...msg, type: 'text' }]);
    });

    s.on('room:vibesync', (state) => {
      setRoomMediaState(state);
    });

    s.on('dm:message', (msg) => {
      setDirectMessages((prev) => [...prev, msg]);
    });

    return () => {
      webrtcRef.current.stopAllMedia();
      s.disconnect();
    };
  }, [refreshAi, refreshFriends, refreshRooms, showToast]);

  // Actions
  const handleToggleAnonymousMode = useCallback((nextVal) => {
    const val = Boolean(nextVal);
    setAnonymousMode(val);
    localStorage.setItem('vibematch_anonymous_v1', String(val));
  }, []);

  const handleSetAnalyticsConsent = useCallback((choice) => {
    setAnalyticsConsent(choice);
    localStorage.setItem('vibematch_analytics_consent', choice);
  }, []);

  const startMatchNow = (overrides = {}) => {
    if (!socket) return;
    const targetMode = overrides.modeOverride || mode;
    const targetRegion = overrides.regionOverride || wantRegion;
    const targetAnon =
      typeof overrides.anonymousOverride === 'boolean' ? overrides.anonymousOverride : anonymousMode;
    setIsSearching(true);
    socket.emit(
      'queue:join',
      {
        mode: targetMode,
        interests,
        wantGender,
        wantRegion: targetRegion,
        useBoost,
        anonymous: targetAnon,
      },
      (res) => {
        if (!res?.ok) {
          setIsSearching(false);
          showToast(res?.error || 'Could not join queue', 'error');
        }
      }
    );
  };

  const handleStartMatch = (overrides = {}) => {
    if (!nameVerified && (!user?.nickname || /^Vibe_\d+$/.test(user.nickname))) {
      pendingActionRef.current = { type: 'match', overrides };
      setModal('nameSetup');
      return;
    }
    startMatchNow(overrides);
  };

  const handleStartQuickChat = (opts = {}) => {
    if (opts.mode) setMode(opts.mode);
    if (opts.region) setWantRegion(opts.region);
    if (typeof opts.anonymous === 'boolean') handleToggleAnonymousMode(opts.anonymous);
    setActiveTab('match');
    if (match) return;
    handleStartMatch({
      modeOverride: opts.mode,
      regionOverride: opts.region,
      anonymousOverride: opts.anonymous,
    });
  };

  const handleCancelMatch = () => {
    socket?.emit('queue:leave');
    setIsSearching(false);
  };

  const handleSkip = () => {
    webrtc.stopAllMedia();
    socket?.emit('match:skip', { avoidRecent: true });
    setMatch(null);
    setVibeSyncState('idle');
    handleStartMatch();
  };

  const handleNextSearch = () => {
    webrtc.stopAllMedia();
    setMatch(null);
    setVibeSyncState('idle');
    handleStartMatch();
  };

  const handleSendGift = (giftId) => {
    socket?.emit('chat:gift', { giftId }, (res) => {
      if (!res?.ok) showToast(res?.error || 'Gift failed', 'error');
    });
  };

  const handleRequestKeep = () => {
    socket?.emit('match:keep', {}, (res) => {
      if (res?.ok && !res.mutual) {
        setKeepState('sent');
        showToast('Keep request sent! Waiting for stranger...', 'info');
      }
    });
  };

  const handleInviteVibeSync = () => {
    if (vibeSyncState === 'active') return;
    socket?.emit('vibesync:invite', {}, (res) => {
      if (res?.ok && !res.started) {
        setVibeSyncState('pending');
        showToast('Vibe Sync invite sent!', 'info');
      }
    });
  };

  const handleRespondVibeSync = (accept) => {
    setVibeSyncInviteFrom('');
    socket?.emit('vibesync:respond', { accept });
  };

  const handleEndChat = () => {
    webrtc.stopAllMedia();
    socket?.emit('match:skip', { avoidRecent: true });
    setMatch(null);
    setVibeSyncState('idle');
    setIsSearching(false);
  };

  const handleBlockUser = () => {
    const partnerId = match?.partner?.id;
    webrtc.stopAllMedia();
    socket?.emit('match:block', { blockedUserId: partnerId }, () => {
      setMatch(null);
      setVibeSyncState('idle');
      setIsSearching(false);
      showToast('Stranger blocked permanently. You will not match again.', 'info');
    });
  };

  const handleReportSubmit = (reason) => {
    const partnerId = match?.partner?.id;
    webrtc.stopAllMedia();
    socket?.emit('match:report', { reason, reportedUserId: partnerId }, () => {
      setModal(null);
      setMatch(null);
      setVibeSyncState('idle');
      setIsSearching(false);
      showToast('Report submitted & stranger blocked.', 'info');
    });
  };

  const handleTranslateText = useCallback(async (text, targetLang) => {
    try {
      return await apiFetch('/api/translate', {
        method: 'POST',
        body: JSON.stringify({ text, targetLang }),
      });
    } catch {
      return null;
    }
  }, []);

  const handleChangeMyLang = (code) => {
    setMyLang(code);
    localStorage.setItem('vibematch_lang', code);
  };

  // Economy Actions
  const openWallet = async () => {
    setModal('wallet');
    if (user?.id) {
      const data = await apiFetch(`/api/users/${user.id}/transactions`).catch(() => ({
        transactions: [],
      }));
      setTransactions(data.transactions || []);
    }
  };

  const openReferral = async () => {
    setModal('referral');
    if (user?.id) {
      const statsData = await apiFetch(`/api/users/${user.id}/referrals`).catch(() => null);
      if (statsData) setReferralStats(statsData);
    }
  };

  const handleApplyReferralCode = async (code) => {
    if (!user?.id) return;
    try {
      const res = await apiFetch(`/api/users/${user.id}/apply-referral`, {
        method: 'POST',
        body: JSON.stringify({ code }),
      });
      setUser(res.user);
      const statsData = await apiFetch(`/api/users/${user.id}/referrals`).catch(() => null);
      if (statsData) setReferralStats(statsData);
      showToast(`Success! +${res.rewardNewUser} bonus coins added!`, 'success');
    } catch (err) {
      const msg =
        err.message === 'INVALID_REFERRAL_CODE'
          ? 'Referral code not found.'
          : err.message === 'CANNOT_REFER_SELF'
            ? 'You cannot use your own referral code.'
            : err.message === 'REFERRAL_ALREADY_USED'
              ? 'Referral bonus already claimed.'
              : err.message;
      showToast(msg, 'error');
    }
  };

  const handleClaimDaily = async () => {
    if (!user?.id) return;
    const res = await apiFetch(`/api/users/${user.id}/daily-reward`, { method: 'POST' });
    setUser(res.user);
    if (res.claimed) {
      showToast(`Claimed +${res.reward} daily coins!`, 'success');
    } else {
      showToast('Daily reward already claimed today.', 'info');
    }
  };

  const handleWatchRewardAd = async () => {
    if (!user?.id) return;
    try {
      const res = await apiFetch(`/api/users/${user.id}/ad-reward`, { method: 'POST' });
      setUser(res.user);
      if (res.claimed) {
        showToast(`Earned +${res.reward} coins from reward slot!`, 'success');
      } else if (res.reason === 'DAILY_LIMIT') {
        showToast('Daily rewarded ad limit reached (4/4 today). Come back tomorrow!', 'info');
      } else {
        const secs = Math.max(1, Math.ceil((res.remainingMs || 60000) / 1000));
        const mins = Math.floor(secs / 60);
        const remSecs = secs % 60;
        showToast(
          `Cooldown active: next +25 coins in ${mins > 0 ? `${mins}m ` : ''}${remSecs}s`,
          'info'
        );
      }
    } catch (err) {
      showToast(err.message || 'Could not claim ad reward', 'error');
    }
  };

  const handleBuyPack = async (packId) => {
    if (!user?.id) return;
    try {
      const res = await apiFetch(`/api/users/${user.id}/purchase-coins`, {
        method: 'POST',
        body: JSON.stringify({ packId }),
      });
      setUser(res.user);
      showToast(`Added +${res.pack.coins} coins to wallet!`, 'success');
      const txData = await apiFetch(`/api/users/${user.id}/transactions`).catch(() => ({}));
      if (txData.transactions) setTransactions(txData.transactions);
    } catch (err) {
      showToast(err.message || 'Payments launching soon!', 'info');
    }
  };

  const handleActivatePro = async () => {
    if (!user?.id) return;
    try {
      const res = await apiFetch(`/api/users/${user.id}/activate-pro`, { method: 'POST' });
      setUser(res.user);
      setModal(null);
      showToast('Welcome to VibeMatch Pro! All filters & ad-free mode unlocked.', 'success');
    } catch (err) {
      showToast(err.message || 'Pro checkout launching soon!', 'info');
    }
  };

  const handleSaveProfile = async (profile) => {
    if (!user?.id) return;
    const res = await apiFetch(`/api/users/${user.id}/profile`, {
      method: 'PUT',
      body: JSON.stringify(profile),
    });
    setUser(res.user);
    localStorage.setItem('vibematch_name_set_v1', 'true');
    setNameVerified(true);
    setModal(null);
    showToast('Profile saved!', 'success');

    const pending = pendingActionRef.current;
    pendingActionRef.current = null;
    if (pending?.type === 'match') {
      startMatchNow(pending.overrides || {});
    } else if (pending?.type === 'room') {
      joinRoomNow(pending.room, pending.passcode);
    }
  };

  const handleDeleteMyData = async () => {
    if (user?.id) {
      await apiFetch(`/api/users/${user.id}`, { method: 'DELETE' }).catch(() => {});
    }
    clearSavedSession();
    localStorage.removeItem('vibematch_name_set_v1');
    localStorage.removeItem('vibematch_age_verified_v1');
    localStorage.removeItem('vibematch_anonymous_v1');
    setMatch(null);
    setActiveRoom(null);
    setActiveFriend(null);
    setFriends([]);
    setInfoSection(null);
    setModal(null);
    showToast('All your data was erased. Reloading fresh session...', 'success');
    setTimeout(() => window.location.reload(), 900);
  };

  const handleApplyQuizResult = (pick) => {
    if (Array.isArray(pick.tags) && pick.tags.length > 0) {
      setInterests(pick.tags);
    }
    if (pick.mode) setMode(pick.mode);
    if (typeof pick.anonymous === 'boolean') handleToggleAnonymousMode(pick.anonymous);
    setActiveTab('match');
    showToast('Vibe Quiz matched! Your interests and chat mode are ready.', 'success');
  };

  // Groups Actions
  const joinRoomNow = (room, passcode) => {
    socket?.emit('room:join', { roomId: room.id, passcode }, (res) => {
      if (!res?.ok) {
        showToast(
          res?.error === 'INVALID_PASSCODE'
            ? 'Wrong passcode!'
            : res?.error === 'INSUFFICIENT_COINS'
              ? 'Not enough coins to unlock this group.'
              : res?.error || 'Could not join group',
          'error'
        );
        return;
      }
      setActiveRoom(room);
      setRoomMessages([
        {
          id: `sys_room_${Date.now()}`,
          type: 'system',
          text: `Joined "${room.title}". Be respectful & enjoy the discussion!`,
        },
      ]);
      setRoomMediaState(res.mediaState || null);
      refreshRooms(user?.id);
    });
  };

  const handleJoinRoom = (room, passcode) => {
    if (!nameVerified && (!user?.nickname || /^Vibe_\d+$/.test(user.nickname))) {
      pendingActionRef.current = { type: 'room', room, passcode };
      setModal('nameSetup');
      return;
    }
    joinRoomNow(room, passcode);
  };

  const handleLeaveRoom = () => {
    if (activeRoom) {
      socket?.emit('room:leave', { roomId: activeRoom.id });
    }
    setActiveRoom(null);
    setRoomMessages([]);
    setRoomMediaState(null);
  };

  const handleCreateGroup = async (groupPayload) => {
    if (!user?.id) return;
    try {
      const res = await apiFetch('/api/rooms', {
        method: 'POST',
        body: JSON.stringify({ ...groupPayload, hostId: user.id }),
      });
      setModal(null);
      await refreshRooms(user.id);
      handleJoinRoom(res.room, groupPayload.passcode || '');
      showToast(`Group "${res.room.title}" is live!`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Friends DM
  const handleSelectFriend = async (friend) => {
    setActiveFriend(friend);
    if (user?.id) {
      const res = await apiFetch(`/api/dm/${user.id}/${friend.id}`).catch(() => ({
        messages: [],
      }));
      setDirectMessages(res.messages || []);
    }
  };

  const handleSendDirectMessage = (toId, text) => {
    socket?.emit('dm:send', { toId, text });
  };

  // AI Companion Handlers
  const handleSelectAiPersona = (persona) => {
    setActiveAiPersona(persona);
    setAiMessages([
      {
        id: `ai_greet_${persona.id}_${Date.now()}`,
        sender: 'ai',
        text: persona.greeting,
        engine: 'smart-builtin',
      },
    ]);
  };

  const handleUnlockAiFeature = async (featureKey, cost) => {
    if (!user?.id) return false;
    try {
      const res = await apiFetch('/api/ai/unlock', {
        method: 'POST',
        body: JSON.stringify({ userId: user.id, featureKey }),
      });
      if (res.user) setUser(res.user);
      await refreshAi(user.id);
      showToast(
        featureKey === 'ai_voice'
          ? 'AI Voice Replies unlocked! Tap Listen or toggle AI Voice ON.'
          : 'VIP AI Companion unlocked!',
        'success'
      );
      return true;
    } catch (err) {
      if (err.message === 'INSUFFICIENT_COINS') {
        showToast(`Need ${cost} coins! Claim Daily +35 or Watch Ad +25.`, 'info');
        openWallet();
      } else {
        showToast(err.message || 'Could not unlock AI feature', 'error');
      }
      return false;
    }
  };

  const handleSendAiMessage = async (personaId, text, topic) => {
    const userMsg = {
      id: `user_ai_${Date.now()}`,
      sender: 'user',
      text: text.trim(),
    };
    const nextHistory = [...aiMessages, userMsg];
    setAiMessages(nextHistory);
    setAiTyping(true);
    try {
      const res = await apiFetch('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          userId: user?.id,
          personaId,
          message: text.trim(),
          history: nextHistory.slice(-8),
          topic,
        }),
      });
      if (res?.reply) {
        setAiMessages((prev) => [...prev, res.reply]);
      }
    } catch (err) {
      showToast(err.message || 'AI companion busy — try again.', 'error');
    } finally {
      setAiTyping(false);
    }
  };

  const handleSubmitFeedback = async ({ rating, category, message }) => {
    try {
      await apiFetch('/api/feedback', {
        method: 'POST',
        body: JSON.stringify({ userId: user?.id || null, rating, category, message }),
      });
      setModal(null);
      showToast('Thank you! Your feedback has been saved.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not submit feedback', 'error');
    }
  };

  // Keep mobile Back button inside the app instead of exiting on a single press
  const backStateRef = useRef({});
  backStateRef.current = {
    showPolicy,
    infoSection,
    modal,
    activeRoom,
    activeFriend,
    activeAiPersona,
    isSearching,
    match,
    activeTab,
    handleLeaveRoom,
    handleCancelMatch,
    handleEndChat,
  };

  useEffect(() => {
    const pushGuard = () => {
      try {
        if (!window.history.state?.vibematchGuard) {
          window.history.pushState({ vibematchGuard: true }, '');
        }
      } catch {
        // Ignore history restrictions
      }
    };

    pushGuard();
    const armOnGesture = () => pushGuard();
    window.addEventListener('pointerdown', armOnGesture, { once: true, passive: true });
    window.addEventListener('keydown', armOnGesture, { once: true, passive: true });

    const onPopState = () => {
      const s = backStateRef.current;
      if (s.showPolicy) {
        setShowPolicy(false);
        window.history.pushState({ vibematchGuard: true }, '');
        return;
      }
      if (s.infoSection) {
        setInfoSection(null);
        window.history.pushState({ vibematchGuard: true }, '');
        return;
      }
      if (s.modal) {
        pendingActionRef.current = null;
        setModal(null);
        window.history.pushState({ vibematchGuard: true }, '');
        return;
      }
      if (s.activeRoom) {
        s.handleLeaveRoom();
        window.history.pushState({ vibematchGuard: true }, '');
        return;
      }
      if (s.activeFriend) {
        setActiveFriend(null);
        window.history.pushState({ vibematchGuard: true }, '');
        return;
      }
      if (s.activeAiPersona) {
        setActiveAiPersona(null);
        window.history.pushState({ vibematchGuard: true }, '');
        return;
      }
      if (s.isSearching) {
        s.handleCancelMatch();
        window.history.pushState({ vibematchGuard: true }, '');
        return;
      }
      if (s.match) {
        s.handleEndChat();
        showToast('Chat ended — back to Lobby', 'info');
        window.history.pushState({ vibematchGuard: true }, '');
        return;
      }
      if (s.activeTab !== 'match') {
        setActiveTab('match');
        window.history.pushState({ vibematchGuard: true }, '');
        return;
      }

      const now = Date.now();
      if (now - lastBackAttemptRef.current < 2600) {
        return;
      }
      lastBackAttemptRef.current = now;
      window.history.pushState({ vibematchGuard: true }, '');
      showToast('Press Back again to exit VibeMatch', 'info');
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('pointerdown', armOnGesture);
      window.removeEventListener('keydown', armOnGesture);
      window.removeEventListener('popstate', onPopState);
    };
  }, [showToast]);

  useEffect(() => {
    const hasLayer =
      showPolicy ||
      Boolean(infoSection) ||
      Boolean(modal) ||
      Boolean(activeRoom) ||
      Boolean(activeFriend) ||
      Boolean(activeAiPersona) ||
      isSearching ||
      Boolean(match) ||
      activeTab !== 'match';
    if (hasLayer && !window.history.state?.vibematchGuard) {
      try {
        window.history.pushState({ vibematchGuard: true }, '');
      } catch {
        // Ignore
      }
    }
  }, [
    showPolicy,
    infoSection,
    modal,
    activeRoom,
    activeFriend,
    activeAiPersona,
    isSearching,
    match,
    activeTab,
  ]);

  return (
    <div className="relative min-h-screen w-full max-w-full overflow-x-clip pb-28 sm:pb-10">
      {/* Subtle Animated Ambient Glow Orbs */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="animate-float-slow absolute -left-24 top-20 h-72 w-72 rounded-full bg-violet-600/15 blur-3xl" />
        <div
          className="animate-float-slow absolute -right-24 top-1/3 h-80 w-80 rounded-full bg-cyan-500/12 blur-3xl"
          style={{ animationDelay: '-4s' }}
        />
      </div>
      <Navbar
        user={user}
        stats={stats}
        activeTab={activeTab}
        isInChat={Boolean(match)}
        onTabChange={(tab) => {
          setActiveTab(tab);
          if (tab === 'friends' && user?.id) refreshFriends(user.id);
          if (tab === 'groups' && user?.id) refreshRooms(user.id);
          if (tab === 'ai') refreshAi(user?.id);
        }}
        onOpenExplore={() => setInfoSection('exploreHub')}
        friendsCount={friends.length}
        onOpenWallet={openWallet}
        onOpenReferral={openReferral}
        onOpenPro={() => setModal('pro')}
        onOpenProfile={() => setModal('profile')}
        onClaimDaily={handleClaimDaily}
      />

      {activeTab === 'match' && (
        <>
          {match ? (
            <ChatStage
              user={user}
              match={match}
              messages={messages}
              partnerTyping={partnerTyping}
              anonymousMode={anonymousMode}
              gifts={catalog.gifts || []}
              vibeStations={catalog.vibeStations || []}
              languages={catalog.languages || []}
              myLang={myLang}
              onChangeMyLang={handleChangeMyLang}
              autoTranslate={autoTranslate}
              onToggleAutoTranslate={() => setAutoTranslate((v) => !v)}
              onTranslateText={handleTranslateText}
              floatingGift={floatingGift}
              keepState={keepState}
              vibeSyncState={vibeSyncState}
              vibeSyncInviteFrom={vibeSyncInviteFrom}
              vibeSyncMedia={vibeSyncMedia}
              localStream={webrtc.localStream}
              remoteStream={webrtc.remoteStream}
              micMuted={webrtc.micMuted}
              camOff={webrtc.camOff}
              isScreenSharing={webrtc.isScreenSharing}
              mediaError={webrtc.mediaError}
              onToggleMic={webrtc.toggleMic}
              onToggleCam={webrtc.toggleCam}
              onToggleScreenShare={webrtc.toggleScreenWatchParty}
              onSendMessage={(t) => socket?.emit('chat:message', { text: t })}
              onTyping={(val) => socket?.emit('chat:typing', { isTyping: val })}
              onSendIcebreaker={() => socket?.emit('chat:icebreaker')}
              onSendGift={handleSendGift}
              onRequestKeep={handleRequestKeep}
              onInviteVibeSync={handleInviteVibeSync}
              onRespondVibeSync={handleRespondVibeSync}
              onEmitVibeSync={(payload) => socket?.emit('vibesync:state', payload)}
              onCloseVibeSync={() => socket?.emit('vibesync:close')}
              onSkip={handleSkip}
              onNextSearch={handleNextSearch}
              onEndChat={handleEndChat}
              onBlock={handleBlockUser}
              onReport={() => setModal('report')}
              onOpenPro={() => setModal('pro')}
              onWatchRewardAd={handleWatchRewardAd}
            />
          ) : (
            <MatchLobby
              user={user}
              stats={stats}
              regions={catalog.regions || []}
              costs={catalog.costs || {}}
              isSearching={isSearching}
              mode={mode}
              setMode={setMode}
              interests={interests}
              setInterests={setInterests}
              wantGender={wantGender}
              setWantGender={setWantGender}
              wantRegion={wantRegion}
              setWantRegion={setWantRegion}
              useBoost={useBoost}
              setUseBoost={setUseBoost}
              anonymousMode={anonymousMode}
              setAnonymousMode={handleToggleAnonymousMode}
              friendsCount={friends.length}
              onStartMatch={() => handleStartMatch()}
              onCancelMatch={handleCancelMatch}
              onOpenAi={() => {
                setActiveTab('ai');
                refreshAi(user?.id);
              }}
              onOpenAiFallback={() => {
                handleCancelMatch();
                setActiveTab('ai');
                refreshAi(user?.id);
              }}
              onOpenGroups={() => setActiveTab('groups')}
              onOpenFriends={() => {
                setActiveTab('friends');
                if (user?.id) refreshFriends(user.id);
              }}
              onOpenInfo={(sec) => setInfoSection(sec)}
              onOpenPro={() => setModal('pro')}
              onOpenReferral={openReferral}
              onOpenPolicy={() => setShowPolicy(true)}
              onWatchRewardAd={handleWatchRewardAd}
            />
          )}
        </>
      )}

      {activeTab === 'ai' && (
        <AiCompanionView
          user={user}
          personas={aiPersonas.length ? aiPersonas : catalog.aiPersonas || []}
          voiceCost={aiVoiceCost}
          voiceUnlocked={aiVoiceUnlocked}
          activePersona={activeAiPersona}
          messages={aiMessages}
          isTyping={aiTyping}
          onSelectPersona={handleSelectAiPersona}
          onLeavePersona={() => setActiveAiPersona(null)}
          onUnlockFeature={handleUnlockAiFeature}
          onSendMessage={handleSendAiMessage}
        />
      )}

      {activeTab === 'groups' && (
        <GroupsView
          user={user}
          rooms={rooms}
          categories={catalog.roomCategories || []}
          roomCounts={stats.roomCounts || {}}
          vibeStations={catalog.vibeStations || []}
          activeRoom={activeRoom}
          roomMessages={roomMessages}
          roomMediaState={roomMediaState}
          onJoinRoom={handleJoinRoom}
          onLeaveRoom={handleLeaveRoom}
          onSendRoomMessage={(roomId, text) => socket?.emit('room:message', { roomId, text })}
          onEmitRoomVibeSync={(roomId, payload) =>
            socket?.emit('room:vibesync', { roomId, ...payload })
          }
          onOpenCreateRoom={() => setModal('createGroup')}
        />
      )}

      {activeTab === 'friends' && (
        <FriendsView
          user={user}
          friends={friends}
          activeFriend={activeFriend}
          directMessages={directMessages}
          onSelectFriend={handleSelectFriend}
          onSendDirectMessage={handleSendDirectMessage}
          onGoMatch={() => setActiveTab('match')}
        />
      )}

      {/* Modals */}
      {modal === 'wallet' && (
        <WalletModal
          user={user}
          coinPacks={catalog.coinPacks || []}
          paymentsEnabled={Boolean(catalog.paymentsEnabled)}
          transactions={transactions}
          onClose={() => setModal(null)}
          onBuyPack={handleBuyPack}
          onClaimDaily={handleClaimDaily}
          onWatchRewardAd={handleWatchRewardAd}
        />
      )}

      {modal === 'pro' && (
        <ProModal
          user={user}
          proPlan={catalog.proPlan}
          paymentsEnabled={Boolean(catalog.paymentsEnabled)}
          onClose={() => setModal(null)}
          onActivatePro={handleActivatePro}
        />
      )}

      {modal === 'profile' && (
        <ProfileModal
          user={user}
          avatars={catalog.avatars || []}
          regions={catalog.regions || []}
          anonymousMode={anonymousMode}
          onToggleAnonymousMode={handleToggleAnonymousMode}
          onClose={() => setModal(null)}
          onSave={handleSaveProfile}
        />
      )}

      {modal === 'nameSetup' && (
        <NameSetupModal
          user={user}
          avatars={catalog.avatars || []}
          regions={catalog.regions || []}
          anonymousMode={anonymousMode}
          onToggleAnonymousMode={handleToggleAnonymousMode}
          onClose={() => {
            pendingActionRef.current = null;
            setModal(null);
          }}
          onSave={handleSaveProfile}
        />
      )}

      {modal === 'createGroup' && (
        <CreateGroupModal
          categories={catalog.roomCategories || []}
          onClose={() => setModal(null)}
          onCreate={handleCreateGroup}
        />
      )}

      {modal === 'report' && (
        <ReportModal
          partnerName={match?.partner?.nickname}
          onClose={() => setModal(null)}
          onSubmit={handleReportSubmit}
        />
      )}

      {modal === 'referral' && (
        <ReferralModal
          user={user}
          referralStats={referralStats}
          onClose={() => setModal(null)}
          onApplyCode={handleApplyReferralCode}
        />
      )}

      {modal === 'feedback' && (
        <FeedbackModal onClose={() => setModal(null)} onSubmit={handleSubmitFeedback} />
      )}

      {!(activeTab === 'match' && match) && (
        <Footer
          onNavigate={(tab) => {
            setActiveTab(tab);
            if (tab === 'friends' && user?.id) refreshFriends(user.id);
            if (tab === 'groups' && user?.id) refreshRooms(user.id);
            if (tab === 'ai') refreshAi(user?.id);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onStartQuickChat={handleStartQuickChat}
          onOpenInfo={(sec) => setInfoSection(sec)}
          onOpenPolicy={() => setShowPolicy(true)}
          onOpenFeedback={() => setModal('feedback')}
        />
      )}

      {infoSection && (
        <InfoModal
          section={infoSection}
          analyticsConsent={analyticsConsent}
          onSetAnalyticsConsent={handleSetAnalyticsConsent}
          onDeleteMyData={handleDeleteMyData}
          onStartQuickChat={handleStartQuickChat}
          onNavigate={(target) => {
            if (target.startsWith('info:')) {
              setInfoSection(target.slice(5));
            } else {
              setInfoSection(null);
              setActiveTab(target);
              if (target === 'friends' && user?.id) refreshFriends(user.id);
              if (target === 'groups' && user?.id) refreshRooms(user.id);
              if (target === 'ai') refreshAi(user?.id);
            }
          }}
          onOpenPolicy={() => setShowPolicy(true)}
          onOpenFeedback={() => setModal('feedback')}
          onApplyQuizResult={handleApplyQuizResult}
          onClose={() => setInfoSection(null)}
        />
      )}

      {!analyticsConsent && ageVerified && !match && !modal && !infoSection && (
        <div className="fixed inset-x-3 bottom-20 z-30 mx-auto flex max-w-xl items-center justify-between gap-2 rounded-2xl border border-white/15 bg-[#0e101c]/95 px-3.5 py-2.5 text-[11px] text-slate-300 shadow-2xl backdrop-blur-xl sm:bottom-4 sm:text-xs">
          <p className="min-w-0 leading-snug">
            Allow visit analytics to improve VibeMatch? It never reads your chats.{' '}
            <button
              type="button"
              onClick={() => setInfoSection('cookies')}
              className="font-semibold text-cyan-300 underline decoration-cyan-400/30 underline-offset-2"
            >
              Details
            </button>
          </p>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSetAnalyticsConsent('deny')}
              className="rounded-full border border-white/20 px-3 py-1 text-[11px] font-bold text-slate-200 hover:bg-white/10"
            >
              No
            </button>
            <button
              type="button"
              onClick={() => handleSetAnalyticsConsent('allow')}
              className="rounded-full bg-white px-3.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-slate-200"
            >
              Allow
            </button>
          </div>
        </div>
      )}

      {!ageVerified && (
        <AgeGateModal
          onConfirm={() => {
            localStorage.setItem('vibematch_age_verified_v1', 'true');
            setAgeVerified(true);
          }}
          onOpenPolicy={() => setShowPolicy(true)}
        />
      )}

      {showPolicy && <PolicyModal onClose={() => setShowPolicy(false)} />}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 left-3 right-3 z-50 mx-auto max-w-sm rounded-2xl border border-white/15 bg-[#121222]/95 px-4 py-3 text-xs font-semibold text-white shadow-2xl backdrop-blur-xl sm:bottom-5 sm:left-auto sm:right-5">
          <span
            className={`mr-2 inline-block h-2 w-2 rounded-full ${
              toast.tone === 'error'
                ? 'bg-rose-400'
                : toast.tone === 'success'
                  ? 'bg-emerald-400'
                  : 'bg-violet-400'
            }`}
          />
          {toast.text}
        </div>
      )}
    </div>
  );
}
