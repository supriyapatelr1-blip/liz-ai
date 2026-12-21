import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { StarterPrompt } from '../types/chat';
import { STARTER_PROMPTS } from '../lib/lizEngine';
import { LizLogoMark } from './LizLogo';

interface WelcomeScreenProps {
  onSelectPrompt: (prompt: string) => void;
}

const BACKDROP_IMAGE = '/src/assets/images/liz_ambient_backdrop_1797859603330.jpg';

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onSelectPrompt }) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section className="relative flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-8 sm:px-8 sm:py-12">
      {/* Subtle atmospheric visual artwork behind hero */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {!imgFailed ? (
          <img
            src={BACKDROP_IMAGE}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="animate-liz-backdrop h-full w-full object-cover object-center opacity-[0.34]"
          />
        ) : (
          <div
            className="h-full w-full"
            style={{
              background:
                'radial-gradient(ellipse 68% 48% at 50% 42%, rgba(139,92,246,0.22), rgba(59,130,246,0.12) 45%, transparent 72%)',
            }}
          />
        )}
        {/* Edge vignette scrim to blend cleanly into obsidian canvas */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 65% at 50% 46%, rgba(6,7,13,0.18) 0%, rgba(6,7,13,0.82) 66%, #06070D 100%)',
          }}
        />
      </div>

      <div className="relative z-10 flex w-full max-w-[780px] flex-col items-center text-center">
        {/* Animated glowing centerpiece emblem */}
        <div className="animate-liz-rise mb-6">
          <LizLogoMark size={78} animated />
        </div>

        {/* Display headline */}
        <h1
          className="animate-liz-rise text-balance font-display text-[clamp(2rem,4.6vw,3.35rem)] font-semibold leading-[1.1] tracking-[-0.02em] text-[#F5F7FF]"
          style={{ animationDelay: '60ms' }}
        >
          Meet <span className="liz-text-gradient">LIZ AI</span>.
          <br />
          How can I help today?
        </h1>

        <p
          className="animate-liz-rise mt-3.5 max-w-[500px] text-[15px] leading-relaxed text-[#A1ABC7] sm:text-[16px]"
          style={{ animationDelay: '120ms' }}
        >
          Type a prompt or tap the microphone to speak. Everything runs smoothly in your browser with saved local history.
        </p>

        {/* Clean 2x2 starter prompt grid */}
        <div
          className="animate-liz-rise mt-9 grid w-full grid-cols-1 gap-3 sm:mt-11 sm:grid-cols-2 sm:gap-3.5"
          style={{ animationDelay: '180ms' }}
        >
          {STARTER_PROMPTS.map((item: StarterPrompt) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPrompt(item.prompt)}
              className="group flex min-h-[76px] items-start justify-between gap-3 rounded-2xl border border-slate-400/14 bg-[#0D1120]/76 p-4 text-left backdrop-blur-md transition-all duration-180 hover:-translate-y-[2px] hover:border-[#8B5CF6]/45 hover:bg-[#12172B]/88 hover:shadow-[0_14px_34px_-18px_rgba(139,92,246,0.55)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
            >
              <div className="min-w-0">
                <p className="text-[14.5px] font-semibold text-[#EEF1FA] transition-colors group-hover:text-white">
                  {item.title}
                </p>
                <p className="mt-1 text-[13px] leading-snug text-[#8E98B7] group-hover:text-[#B1BBD7]">
                  {item.subtitle}
                </p>
              </div>
              <ArrowUpRight
                className="mt-0.5 h-4 w-4 shrink-0 text-[#6F7998] transition-all duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#A78BFA]"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
