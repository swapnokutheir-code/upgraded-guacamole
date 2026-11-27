import React, { useEffect, useState } from 'react';
import { Download, CheckCircle2, Smartphone } from 'lucide-react';
import type { Lang } from '../data/i18n';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PWAInstallButton({
  lang = 'bn',
  compact = false,
}: {
  lang?: Lang;
  compact?: boolean;
}) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [iosTipOpen, setIosTipOpen] = useState(false);

  useEffect(() => {
    const checkStandalone = () => {
      const mql = window.matchMedia?.('(display-mode: standalone)');
      const navStandalone = Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
      setIsInstalled(Boolean(mql?.matches || navStandalone));
    };
    checkStandalone();

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (isInstalled) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded border border-[#D8C6A5]/35 bg-[#1B1B1E] px-3 py-1.5 text-[11px] font-medium text-[#D8C6A5]">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {lang === 'bn' ? 'অ্যাপ ইনস্টলড' : 'App Installed'}
      </span>
    );
  }

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }
    setIosTipOpen((prev) => !prev);
  };

  return (
    <div className="inline-flex flex-col items-start gap-1.5">
      <button
        type="button"
        onClick={() => void handleInstall()}
        className={`inline-flex items-center justify-center gap-2 rounded-md border border-[#D8C6A5]/45 bg-[#1B1B1E] text-xs font-medium text-[#F5F0E7] hover:border-[#D8C6A5] hover:bg-[#26262B] transition-colors cursor-pointer whitespace-nowrap ${
          compact ? 'min-h-[36px] px-3 py-1.5' : 'min-h-[40px] px-4 py-2'
        }`}
      >
        {deferredPrompt ? <Download className="h-3.5 w-3.5 text-[#D8C6A5]" /> : <Smartphone className="h-3.5 w-3.5 text-[#D8C6A5]" />}
        <span>
          {lang === 'bn' ? 'মোবাইল অ্যাপ ইনস্টল (PWA)' : 'Install Mobile App (PWA)'}
        </span>
      </button>
      {iosTipOpen && !deferredPrompt && (
        <p className="max-w-xs rounded border border-white/12 bg-[#111113] px-3 py-2 text-[11px] leading-relaxed text-[#C8B69E]">
          {lang === 'bn'
            ? 'Android Chrome মেনু থেকে "Install app / Add to Home screen" অথবা iOS Safari Share → "Add to Home Screen" ব্যবহার করুন। APK বিল্ডের জন্য MOBILE_APK_BUILD.md দেখুন।'
            : 'Use Chrome menu "Install app" or iOS Safari Share → "Add to Home Screen". Native Android .apk instructions are ready in MOBILE_APK_BUILD.md.'}
        </p>
      )}
    </div>
  );
}
