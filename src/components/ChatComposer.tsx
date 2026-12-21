import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Square, X } from 'lucide-react';
import { VOICE_DEMO_SAMPLES } from '../lib/lizEngine';

interface SpeechRecognitionEventLike {
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
  resultIndex: number;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

interface ChatComposerProps {
  onSend: (text: string, viaVoice?: boolean) => void;
  onStop: () => void;
  isGenerating: boolean;
  prefillValue?: string | null;
  onPrefillConsumed?: () => void;
}

const WAVE_DELAYS = ['0s', '0.12s', '0.24s', '0.08s', '0.32s', '0.18s', '0.06s'];

export const ChatComposer: React.FC<ChatComposerProps> = ({
  onSend,
  onStop,
  isGenerating,
  prefillValue,
  onPrefillConsumed,
}) => {
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [usedVoice, setUsedVoice] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [demoSampleIdx, setDemoSampleIdx] = useState(0);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const demoTimerRef = useRef<number | null>(null);
  const baseInputRef = useRef<string>('');

  // Auto-resize textarea height cleanly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [input]);

  // Apply external prefill if provided
  useEffect(() => {
    if (prefillValue) {
      setInput(prefillValue);
      textareaRef.current?.focus();
      onPrefillConsumed?.();
    }
  }, [prefillValue, onPrefillConsumed]);

  // Cleanup speech recognition on unmount
  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      if (demoTimerRef.current) window.clearInterval(demoTimerRef.current);
    };
  }, []);

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore already-stopped recognition
      }
      recognitionRef.current = null;
    }
    if (demoTimerRef.current) {
      window.clearInterval(demoTimerRef.current);
      demoTimerRef.current = null;
    }
    setIsListening(false);
  };

  const runDemoDictation = () => {
    setVoiceNotice('Live mic is unavailable in this browser — playing a quick voice preview.');
    const sample = VOICE_DEMO_SAMPLES[demoSampleIdx % VOICE_DEMO_SAMPLES.length];
    setDemoSampleIdx((prev) => prev + 1);
    const words = sample.split(' ');
    let i = 0;
    const prefix = input.trim() ? `${input.trim()} ` : '';
    setIsListening(true);
    setUsedVoice(true);

    demoTimerRef.current = window.setInterval(() => {
      i += 1;
      setInput(prefix + words.slice(0, i).join(' '));
      if (i >= words.length) {
        if (demoTimerRef.current) window.clearInterval(demoTimerRef.current);
        demoTimerRef.current = null;
        setIsListening(false);
        textareaRef.current?.focus();
      }
    }, 115);
  };

  const toggleMicrophone = () => {
    setVoiceNotice(null);

    if (isListening) {
      stopListening();
      return;
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      runDemoDictation();
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      baseInputRef.current = input.trim() ? `${input.trim()} ` : '';

      recognition.onstart = () => {
        setIsListening(true);
        setUsedVoice(true);
      };

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setInput(baseInputRef.current + transcript.trimStart());
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        stopListening();
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceNotice('Microphone permission was blocked. Allow mic access or type your message.');
        } else if (event.error === 'no-speech') {
          setVoiceNotice('No speech detected. Tap the microphone to try again.');
        } else {
          runDemoDictation();
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
        textareaRef.current?.focus();
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      runDemoDictation();
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isGenerating) {
      onStop();
      return;
    }
    const trimmed = input.trim();
    if (!trimmed) return;
    if (isListening) stopListening();
    onSend(trimmed, usedVoice);
    setInput('');
    setUsedVoice(false);
    setVoiceNotice(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const canSend = input.trim().length > 0;

  return (
    <div className="mx-auto w-full max-w-[820px] px-3 pb-3 pt-2 sm:px-6 sm:pb-5">
      {/* Dismissible voice status notice */}
      {voiceNotice && (
        <div
          role="status"
          className="animate-liz-fade mb-2.5 flex items-center justify-between gap-3 rounded-xl border border-[#8B5CF6]/25 bg-[#12162A]/95 px-3.5 py-2 text-xs text-[#C7D0EA]"
        >
          <span>{voiceNotice}</span>
          <button
            type="button"
            onClick={() => setVoiceNotice(null)}
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#8D98B8] hover:bg-white/8 hover:text-white"
            aria-label="Dismiss notice"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main luminous chat composer */}
      <form
        onSubmit={handleSubmit}
        className={`relative rounded-2xl border bg-[#0E1221]/92 p-2 backdrop-blur-xl transition-all duration-200 ${
          isListening
            ? 'border-[#8B5CF6]/75 shadow-[0_0_0_1px_rgba(139,92,246,0.45),0_0_36px_-8px_rgba(139,92,246,0.62),0_0_46px_-14px_rgba(59,130,246,0.48)]'
            : isFocused
            ? 'border-[#8B5CF6]/55 shadow-[0_0_0_1px_rgba(139,92,246,0.28),0_0_28px_-12px_rgba(139,92,246,0.52),0_0_36px_-16px_rgba(59,130,246,0.4)]'
            : 'border-slate-400/16 shadow-[0_14px_40px_-22px_rgba(0,0,0,0.85)]'
        }`}
      >
        {/* Active listening bar */}
        {isListening && (
          <div className="animate-liz-fade flex items-center justify-between border-b border-slate-400/10 px-2.5 pb-2 pt-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-5 items-center gap-[3px]" aria-hidden="true">
                {WAVE_DELAYS.map((delay, idx) => (
                  <span
                    key={idx}
                    className="liz-wave-bar h-4 w-[3px] rounded-full bg-gradient-to-t from-[#3B82F6] to-[#C4B5FD]"
                    style={{ animationDelay: delay }}
                  />
                ))}
              </div>
              <span className="text-xs font-medium text-[#C4B5FD]">Listening… speak now</span>
            </div>
            <button
              type="button"
              onClick={stopListening}
              className="rounded-md px-2 py-0.5 text-xs font-medium text-[#A3ADC9] hover:bg-white/8 hover:text-white"
            >
              Done
            </button>
          </div>
        )}

        <div className="flex items-end gap-2">
          {/* Microphone button */}
          <button
            type="button"
            onClick={toggleMicrophone}
            title={isListening ? 'Stop voice input' : 'Speak with microphone'}
            aria-label={isListening ? 'Stop microphone recording' : 'Start microphone recording'}
            aria-pressed={isListening}
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA] ${
              isListening
                ? 'bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6] text-white shadow-[0_0_22px_-4px_rgba(139,92,246,0.9)] scale-[1.03]'
                : 'text-[#9DA8C8] hover:bg-white/[0.07] hover:text-[#E8ECFA]'
            }`}
          >
            {isListening ? <MicOff className="h-[19px] w-[19px]" /> : <Mic className="h-[19px] w-[19px]" />}
          </button>

          {/* Auto-expanding chat box */}
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (usedVoice && !e.target.value.trim()) setUsedVoice(false);
            }}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onKeyDown={handleKeyDown}
            placeholder={isListening ? 'Transcribing your voice…' : 'Message LIZ AI…'}
            aria-label="Message input"
            className="liz-scroll max-h-[168px] min-h-[44px] flex-1 resize-none bg-transparent py-2.5 text-[15px] leading-relaxed text-[#F2F4FC] placeholder-[#737D9C] focus:outline-none"
          />

          {/* Send or Stop button */}
          {isGenerating ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop generating response"
              title="Stop generating"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition-all duration-150 hover:bg-white/18 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]"
            >
              <Square className="h-4 w-4 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canSend}
              aria-label="Send message"
              title="Send message"
              className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA] ${
                canSend
                  ? 'bg-gradient-to-br from-[#8B5CF6] via-[#6366F1] to-[#3B82F6] text-white shadow-[0_6px_22px_-6px_rgba(99,102,241,0.85)] hover:brightness-110 active:scale-95'
                  : 'cursor-not-allowed bg-white/[0.05] text-[#5C6582]'
              }`}
            >
              <Send className="h-[18px] w-[18px] -translate-x-[0.5px] translate-y-[0.5px]" />
            </button>
          )}
        </div>
      </form>

      {/* Quiet helper text below composer */}
      <div className="mt-2 flex items-center justify-center gap-2 text-[11.5px] text-[#697391]">
        <span>Enter to send</span>
        <span aria-hidden="true">·</span>
        <span>Shift + Enter for new line</span>
        <span className="hidden sm:inline" aria-hidden="true">·</span>
        <span className="hidden sm:inline">Frontend preview, no API keys needed</span>
      </div>
    </div>
  );
};
