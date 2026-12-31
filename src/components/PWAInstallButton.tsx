import React, { useEffect, useState } from 'react';
import { Smartphone } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PWAInstallButtonProps {
  variant?: 'drawer' | 'compact';
  onShowToast?: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'drawer',
  onShowToast,
}) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSTip, setShowIOSTip] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      onShowToast?.('PrashnPatra installed on your device!', 'success');
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, [onShowToast]);

  if (isInstalled) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
      return;
    }
    if (isIOS) {
      setShowIOSTip((v) => !v);
      return;
    }
    setShowIOSTip((v) => !v);
  };

  if (variant === 'compact') {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={handleInstallClick}
          title="Install PrashnPatra App on your phone or desktop"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold bg-[#13284c]/90 backdrop-blur-xl border border-[#8fd5f1]/16 text-zinc-100 hover:border-[#B8893A]/60 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] whitespace-nowrap cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5 accent-text" />
          <span>Install</span>
        </button>
        {showIOSTip && (
          <div className="absolute right-0 top-full mt-2 w-64 p-2.5 rounded-xl bg-[#13284c]/90 text-zinc-100 text-[11px] leading-snug shadow-xl border border-[#B8893A]/40 z-50">
            {isIOS
              ? 'Tap Share → Add to Home Screen'
              : 'Open browser menu (⋮) → Install App / Add to Home Screen'}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        onClick={handleInstallClick}
        className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-zinc-100 bg-white/[0.06] border border-[#B8893A]/45 hover:bg-white/[0.10] transition-colors cursor-pointer"
      >
        <Smartphone className="w-4 h-4 accent-text" />
        <span>📲 Install App on Phone</span>
      </button>
      {showIOSTip && (
        <p className="text-[11px] text-slate-300 bg-[#13284c]/90 border border-[#8fd5f1]/16 rounded-lg px-2.5 py-1.5 text-center leading-snug">
          {isIOS
            ? 'Tap Share → Add to Home Screen'
            : 'Use browser menu (⋮) → Add to Home Screen / Install'}
        </p>
      )}
    </div>
  );
};
