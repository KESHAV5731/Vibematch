import { useCallback, useEffect, useRef, useState } from 'react';

const RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function useWebRTC(socket) {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [mediaError, setMediaError] = useState('');

  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const pendingCandidatesRef = useRef([]);

  const cleanupPeer = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    pendingCandidatesRef.current = [];
    setRemoteStream(null);
  }, []);

  const stopAllMedia = useCallback(() => {
    cleanupPeer();
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
      setLocalStream(null);
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    setIsScreenSharing(false);
    setMicMuted(false);
    setCamOff(false);
    setMediaError('');
  }, [cleanupPeer]);

  const startLocalMedia = useCallback(async (mode) => {
    if (mode === 'text') return null;
    setMediaError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: mode === 'video',
      });
      localStreamRef.current = stream;
      setLocalStream(stream);
      return stream;
    } catch (err) {
      setMediaError('Camera/Mic permission unavailable — continuing with text chat.');
      return null;
    }
  }, []);

  const createPeer = useCallback(
    (stream) => {
      cleanupPeer();
      const pc = new RTCPeerConnection(RTC_CONFIG);

      if (stream) {
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      }

      pc.onicecandidate = (event) => {
        if (event.candidate && socket) {
          socket.emit('webrtc:signal', { type: 'ice', data: event.candidate });
        }
      };

      pc.ontrack = (event) => {
        const [inbound] = event.streams;
        if (inbound) {
          setRemoteStream(inbound);
        } else {
          setRemoteStream((prev) => {
            const next = prev ? new MediaStream(prev.getTracks()) : new MediaStream();
            next.addTrack(event.track);
            return next;
          });
        }
      };

      pcRef.current = pc;
      return pc;
    },
    [cleanupPeer, socket]
  );

  const startCall = useCallback(
    async ({ mode, isInitiator }) => {
      if (mode === 'text') {
        cleanupPeer();
        return;
      }
      const stream = await startLocalMedia(mode);
      const pc = createPeer(stream);

      if (isInitiator && socket) {
        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: mode === 'video',
        });
        await pc.setLocalDescription(offer);
        socket.emit('webrtc:signal', { type: 'offer', data: offer });
      }
    },
    [cleanupPeer, createPeer, socket, startLocalMedia]
  );

  useEffect(() => {
    if (!socket) return undefined;

    const onSignal = async ({ type, data }) => {
      try {
        if (type === 'offer') {
          let pc = pcRef.current;
          if (!pc) {
            pc = createPeer(localStreamRef.current);
          }
          await pc.setRemoteDescription(new RTCSessionDescription(data));
          for (const candidate of pendingCandidatesRef.current) {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
          }
          pendingCandidatesRef.current = [];
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('webrtc:signal', { type: 'answer', data: answer });
        } else if (type === 'answer' && pcRef.current) {
          await pcRef.current.setRemoteDescription(new RTCSessionDescription(data));
          for (const candidate of pendingCandidatesRef.current) {
            await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
          }
          pendingCandidatesRef.current = [];
        } else if (type === 'ice' && data) {
          if (pcRef.current && pcRef.current.remoteDescription) {
            await pcRef.current.addIceCandidate(new RTCIceCandidate(data));
          } else {
            pendingCandidatesRef.current.push(data);
          }
        }
      } catch {
        // Ignore transient signaling race during fast skips
      }
    };

    socket.on('webrtc:signal', onSignal);
    return () => socket.off('webrtc:signal', onSignal);
  }, [createPeer, socket]);

  const toggleMic = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !micMuted;
    stream.getAudioTracks().forEach((t) => {
      t.enabled = !next;
    });
    setMicMuted(next);
  }, [micMuted]);

  const toggleCam = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !camOff;
    stream.getVideoTracks().forEach((t) => {
      t.enabled = !next;
    });
    setCamOff(next);
  }, [camOff]);

  const toggleScreenWatchParty = useCallback(async () => {
    if (isScreenSharing) {
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((t) => t.stop());
        screenStreamRef.current = null;
      }
      const camTrack = localStreamRef.current?.getVideoTracks()?.[0];
      const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === 'video');
      if (sender && camTrack) {
        await sender.replaceTrack(camTrack);
      }
      setIsScreenSharing(false);
      return false;
    }

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });
      screenStreamRef.current = displayStream;
      const screenTrack = displayStream.getVideoTracks()[0];

      if (pcRef.current && socket) {
        const sender = pcRef.current.getSenders().find((s) => s.track?.kind === 'video');
        if (sender) {
          await sender.replaceTrack(screenTrack);
        } else {
          pcRef.current.addTrack(screenTrack, displayStream);
          const offer = await pcRef.current.createOffer();
          await pcRef.current.setLocalDescription(offer);
          socket.emit('webrtc:signal', { type: 'offer', data: offer });
        }
      }

      screenTrack.onended = () => {
        setIsScreenSharing(false);
      };
      setIsScreenSharing(true);
      return true;
    } catch {
      return false;
    }
  }, [isScreenSharing, socket]);

  return {
    localStream,
    remoteStream,
    micMuted,
    camOff,
    isScreenSharing,
    mediaError,
    startCall,
    stopAllMedia,
    toggleMic,
    toggleCam,
    toggleScreenWatchParty,
  };
}
