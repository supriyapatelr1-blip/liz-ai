import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'sidebar';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'sidebar' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [platformTab, setPlatformTab] = useState<'android' | 'ios'>(isIOS ? 'ios' : 'android');
  const [copiedLink, setCopiedLink] = useState(false);
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const appUrl =
    typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';

  useEffect(() => {
    if (!showGuide || !qrCanvasRef.current || !appUrl) return;
    QRCode.toCanvas(
      qrCanvasRef.current,
      appUrl,
      {
        width: 156,
        margin: 1,
        color: {
          dark: '#0A0D18',
          light: '#FFFFFF',
        },
        errorCorrectionLevel: 'M',
      },
      () => {
        // Rendered cleanly onto canvas
      }
    );
  }, [showGuide, appUrl]);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setPlatformTab(isIOS ? 'ios' : 'android');
    setShowGuide(true);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <>
      {variant === 'header' ? (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/14 px-3 text-xs font-semibold text-[#DDD6FE] transition-all duration-150 hover:border-[#8B5CF6]/60 hover:bg-[#8B5CF6]/24 hover:text-white whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
          aria-label="Add LIZ AI to home screen"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Install App</span>
          <span className="sm:hidden">Install</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#8B5CF6]/30 bg-[#12162A] px-3.5 py-2.5 text-xs font-semibold text-[#DDD6FE] transition-all duration-150 hover:border-[#8B5CF6]/55 hover:bg-[#181E38] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
        >
          <Smartphone className="h-3.5 w-3.5 text-[#A78BFA]" />
          <span>Add to Home Screen</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-liz-fade"
          onClick={() => setShowGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
        >
          <div
            className="w-full max-w-sm max-h-[90dvh] overflow-y-auto liz-scroll rounded-2xl border border-slate-400/18 bg-[#0D1120] p-5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9),0_0_40px_-18px_rgba(139,92,246,0.45)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="LIZ AI app icon"
                  className="h-11 w-11 rounded-xl border border-[#8B5CF6]/35 object-cover"
                />
                <div>
                  <h3 id="install-guide-title" className="font-display text-base font-semibold text-white">
                    Install LIZ AI
                  </h3>
                  <p className="text-xs text-[#8E98B7]">Open it right from your home screen</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#8D98B8] hover:bg-white/8 hover:text-white"
                aria-label="Close guide"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scannable QR Code for instant phone open */}
            <div className="mt-4 flex flex-col items-center rounded-xl border border-slate-400/12 bg-[#080B14] p-4">
              <div className="rounded-xl bg-white p-2 shadow-[0_0_24px_-6px_rgba(139,92,246,0.45)]">
                <canvas
                  ref={qrCanvasRef}
                  className="block h-[156px] w-[156px]"
                  aria-label="QR code to open LIZ AI on your phone"
                />
              </div>
              <p className="mt-2.5 text-center text-xs text-[#9DA8C8]">
                Scan with your phone camera to open without typing
              </p>
              <button
                type="button"
                onClick={handleCopyLink}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-400/16 bg-[#12162A] px-3 py-1.5 text-xs font-medium text-[#D6DCED] transition-colors hover:border-[#8B5CF6]/45 hover:text-white"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#60A5FA]" />
                    <span className="text-[#60A5FA]">Link copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy link</span>
                  </>
                )}
              </button>
            </div>

            {/* Platform switcher */}
            <div className="mt-4 flex items-center gap-1 rounded-xl bg-[#070A14] p-1 border border-slate-400/10">
              <button
                type="button"
                onClick={() => setPlatformTab('android')}
                className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  platformTab === 'android'
                    ? 'bg-gradient-to-r from-[#7C3AED]/85 to-[#2563EB]/85 text-white'
                    : 'text-[#8F99B8] hover:text-white'
                }`}
              >
                Android (Chrome)
              </button>
              <button
                type="button"
                onClick={() => setPlatformTab('ios')}
                className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  platformTab === 'ios'
                    ? 'bg-gradient-to-r from-[#7C3AED]/85 to-[#2563EB]/85 text-white'
                    : 'text-[#8F99B8] hover:text-white'
                }`}
              >
                iPhone (Safari)
              </button>
            </div>

            {platformTab === 'android' ? (
              <ol className="mt-3.5 space-y-2 text-[13px] leading-relaxed text-[#D4DCF0]">
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#8B5CF6]/20 font-mono text-[11px] font-semibold text-[#C4B5FD]">
                    1
                  </span>
                  <span>Open the link in <strong>Chrome</strong>.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#8B5CF6]/20 font-mono text-[11px] font-semibold text-[#C4B5FD]">
                    2
                  </span>
                  <span className="inline-flex flex-wrap items-center gap-1">
                    Tap the menu icon <MoreVertical className="inline h-3.5 w-3.5 text-[#A78BFA]" /> in the top right.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#8B5CF6]/20 font-mono text-[11px] font-semibold text-[#C4B5FD]">
                    3
                  </span>
                  <span>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</span>
                </li>
              </ol>
            ) : (
              <ol className="mt-3.5 space-y-2 text-[13px] leading-relaxed text-[#D4DCF0]">
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#3B82F6]/20 font-mono text-[11px] font-semibold text-[#93C5FD]">
                    1
                  </span>
                  <span>Open the link in <strong>Safari</strong>.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#3B82F6]/20 font-mono text-[11px] font-semibold text-[#93C5FD]">
                    2
                  </span>
                  <span className="inline-flex flex-wrap items-center gap-1">
                    Tap <strong>Share</strong> <Share className="inline h-3.5 w-3.5 text-[#60A5FA]" /> at the bottom of Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#3B82F6]/20 font-mono text-[11px] font-semibold text-[#93C5FD]">
                    3
                  </span>
                  <span>Tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.</span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-xl bg-white/8 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/14"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
