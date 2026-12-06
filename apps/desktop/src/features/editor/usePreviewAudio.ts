import { useEffect, useRef, useState } from 'react';
import type { AppLang, Scene } from '@histomap/core';
import {
  PiperVoiceProvider,
  VieneuVoiceProvider,
  computeVoiceCacheKey,
  type VoiceProvider,
} from '@histomap/providers';
import type { TtsProviderId } from '../../store/settingsStore.js';

export type PreviewVoiceSource = 'idle' | 'loading' | 'tts' | 'browser' | 'no-vi-voice' | 'muted';

interface UsePreviewAudioParams {
  activeScene: Scene | undefined;
  currentTime: number;
  isPlaying: boolean;
  playbackRate: number;
  enabled: boolean;
  lang: AppLang;
  ttsProvider: TtsProviderId;
  ttsBaseUrl: string;
  ttsVoice: string;
  ttsApiKey: string;
  musicUrl: string | null;
}

function createPreviewProvider(
  ttsProvider: TtsProviderId,
  baseUrl: string,
  apiKey: string,
): VoiceProvider | null {
  if (ttsProvider === 'none') return null;
  if (ttsProvider === 'piper') {
    return new PiperVoiceProvider({ baseUrl });
  }
  return new VieneuVoiceProvider({ baseUrl, apiKey, maxRetries: 0 });
}

function speakWithBrowser(text: string, lang: AppLang, rate: number, onEnd: () => void): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  try {
    const synth = window.speechSynthesis;
    const voices = synth.getVoices();
    const prefix = lang === 'vi' ? 'vi' : 'en';
    const match = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
    // Do not read Vietnamese text using an English OS voice
    if (lang === 'vi' && !match) {
      return false;
    }

    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'vi' ? 'vi-VN' : 'en-US';
    utterance.rate = Math.min(2, Math.max(0.5, rate));
    if (match) {
      utterance.voice = match;
    }
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
    synth.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

function stopBrowserSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser speech errors in restricted contexts
    }
  }
}

export function usePreviewAudio({
  activeScene,
  currentTime,
  isPlaying,
  playbackRate,
  enabled,
  lang,
  ttsProvider,
  ttsBaseUrl,
  ttsVoice,
  ttsApiKey,
  musicUrl,
}: UsePreviewAudioParams): { voiceSource: PreviewVoiceSource } {
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const blobCacheRef = useRef<Map<string, string>>(new Map());
  const ttsFailedEndpointRef = useRef<string | null>(null);
  const lastSpokenKeyRef = useRef<string>('');
  const currentTimeRef = useRef<number>(currentTime);
  currentTimeRef.current = currentTime;

  const [isVoiceSpeaking, setIsVoiceSpeaking] = useState<boolean>(false);
  const [voiceSource, setVoiceSource] = useState<PreviewVoiceSource>('idle');

  const endpointSig = `${ttsProvider}|${ttsBaseUrl}|${ttsApiKey}`;
  const sceneId = activeScene?.id ?? '';
  const sceneStart = activeScene?.start ?? 0;
  const sceneText = activeScene?.narration.text.trim() ?? '';

  // Reset unreachable flag when user updates TTS settings or restarts playback
  useEffect(() => {
    ttsFailedEndpointRef.current = null;
  }, [endpointSig, isPlaying]);

  // Cleanup blob URLs and audio on unmount
  useEffect(() => {
    const cache = blobCacheRef.current;
    return () => {
      stopBrowserSpeech();
      voiceAudioRef.current?.pause();
      musicAudioRef.current?.pause();
      for (const url of cache.values()) {
        URL.revokeObjectURL(url);
      }
      cache.clear();
    };
  }, []);

  // Voiceover playback synced to scene transitions (does NOT re-run on every frame tick)
  useEffect(() => {
    if (!enabled) {
      stopBrowserSpeech();
      voiceAudioRef.current?.pause();
      lastSpokenKeyRef.current = '';
      setIsVoiceSpeaking(false);
      setVoiceSource('muted');
      return;
    }

    if (!isPlaying || playbackRate <= 0 || !sceneId) {
      stopBrowserSpeech();
      voiceAudioRef.current?.pause();
      lastSpokenKeyRef.current = '';
      setIsVoiceSpeaking(false);
      setVoiceSource('idle');
      return;
    }

    if (!sceneText) {
      stopBrowserSpeech();
      voiceAudioRef.current?.pause();
      setIsVoiceSpeaking(false);
      setVoiceSource('idle');
      return;
    }

    const triggerKey = `${sceneId}:${sceneText}:${ttsProvider}:${ttsVoice}`;
    if (lastSpokenKeyRef.current === triggerKey) {
      return;
    }
    lastSpokenKeyRef.current = triggerKey;

    const controller = new AbortController();

    const playAudioUrl = (url: string) => {
      if (controller.signal.aborted) return;
      stopBrowserSpeech();
      let audio = voiceAudioRef.current;
      if (!audio) {
        audio = new Audio();
        voiceAudioRef.current = audio;
      }
      audio.src = url;
      audio.playbackRate = Math.min(2, Math.max(0.5, playbackRate));
      const offset = Math.max(0, currentTimeRef.current - sceneStart);
      audio.currentTime = offset > 1.2 ? offset : 0;
      audio.onended = () => {
        setIsVoiceSpeaking(false);
      };
      audio.onerror = () => {
        setIsVoiceSpeaking(false);
      };
      setIsVoiceSpeaking(true);
      setVoiceSource('tts');
      void audio.play().catch((err: unknown) => {
        console.warn('[HistoMap Audio play failed]', err);
        setIsVoiceSpeaking(false);
      });
    };

    const fallbackToBrowser = () => {
      if (controller.signal.aborted) return;
      voiceAudioRef.current?.pause();
      const started = speakWithBrowser(sceneText, lang, playbackRate, () => {
        setIsVoiceSpeaking(false);
      });
      setIsVoiceSpeaking(started);
      if (started) {
        setVoiceSource('browser');
      } else {
        setVoiceSource(lang === 'vi' ? 'no-vi-voice' : 'idle');
      }
    };

    const cacheKey = computeVoiceCacheKey(ttsProvider, ttsVoice, sceneText);
    const cachedUrl = blobCacheRef.current.get(cacheKey);
    if (cachedUrl) {
      playAudioUrl(cachedUrl);
      return () => {
        controller.abort();
      };
    }

    const provider = createPreviewProvider(ttsProvider, ttsBaseUrl, ttsApiKey);
    if (!provider || ttsFailedEndpointRef.current === endpointSig) {
      fallbackToBrowser();
      return () => {
        controller.abort();
      };
    }

    setVoiceSource('loading');
    void provider
      .synthesize(sceneText, ttsVoice, { signal: controller.signal, timeoutMs: 30_000 })
      .then((res) => {
        if (controller.signal.aborted) return;
        const mime = res.format === 'mp3' ? 'audio/mpeg' : 'audio/wav';
        const byteCopy = new Uint8Array(res.audioBytes.byteLength);
        byteCopy.set(res.audioBytes);
        const url = URL.createObjectURL(new Blob([byteCopy], { type: mime }));
        blobCacheRef.current.set(cacheKey, url);
        playAudioUrl(url);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        console.warn('[HistoMap TTS preview failed]', err);
        ttsFailedEndpointRef.current = endpointSig;
        fallbackToBrowser();
      });

    return () => {
      controller.abort();
    };
  }, [
    enabled,
    endpointSig,
    isPlaying,
    lang,
    playbackRate,
    sceneId,
    sceneStart,
    sceneText,
    ttsApiKey,
    ttsBaseUrl,
    ttsProvider,
    ttsVoice,
  ]);

  // Background music playback synced with ducking
  useEffect(() => {
    if (!musicUrl) {
      if (musicAudioRef.current) {
        musicAudioRef.current.pause();
        musicAudioRef.current.removeAttribute('src');
      }
      return;
    }

    let music = musicAudioRef.current;
    if (!music) {
      music = new Audio();
      music.loop = true;
      musicAudioRef.current = music;
    }

    if (music.src !== musicUrl) {
      music.src = musicUrl;
    }

    music.volume = isVoiceSpeaking ? 0.08 : 0.25;
    music.playbackRate = Math.min(2, Math.max(0.5, playbackRate));

    if (!enabled || !isPlaying || playbackRate <= 0) {
      music.pause();
      return;
    }

    const dur = Number.isFinite(music.duration) && music.duration > 0 ? music.duration : 0;
    if (dur > 0) {
      const targetPos = currentTime % dur;
      if (Math.abs(music.currentTime - targetPos) > 0.35) {
        music.currentTime = targetPos;
      }
    }

    if (music.paused) {
      void music.play().catch(() => undefined);
    }
  }, [currentTime, enabled, isPlaying, isVoiceSpeaking, musicUrl, playbackRate]);

  return { voiceSource };
}
