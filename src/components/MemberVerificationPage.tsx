import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, QrCode, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { MembershipVerificationResult } from '../types/commerce';
import type { Lang } from '../data/i18n';
import { SkMonogramSvg } from './BrandMark';

interface MemberVerificationPageProps {
  initialToken: string;
  lang: Lang;
  onNavigateUrl: (url: string) => void;
}

export function MemberVerificationPage({
  initialToken,
  lang,
  onNavigateUrl,
}: MemberVerificationPageProps) {
  const [tokenInput, setTokenInput] = useState(initialToken);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<MembershipVerificationResult | null>(null);

  const runVerification = useCallback(async (tokenToCheck: string) => {
    const clean = tokenToCheck.trim();
    if (!clean) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/membership/verify?token=${encodeURIComponent(clean)}`);
      const data = (await res.json()) as MembershipVerificationResult;
      setResult(data);
    } catch {
      setResult({
        valid: false,
        outcome: 'invalid',
        verifiedAt: new Date().toISOString(),
        message: 'Network error communicating with SWAPNO KUTHEIR verification authority.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialToken) {
      setTokenInput(initialToken);
      void runVerification(initialToken);
    }
  }, [initialToken, runVerification]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runVerification(tokenInput);
  };

  return (
    <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6 space-y-6">
      <button
        type="button"
        onClick={() => onNavigateUrl('/')}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D8C29A] hover:underline cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{lang === 'bn' ? 'স্টোরফ্রন্টে ফিরে যান' : 'Back to Storefront'}</span>
      </button>

      <div className="rounded-2xl border border-[#D8C29A]/35 bg-[#0B1422] p-6 sm:p-8 text-[#F7F4ED] space-y-6 shadow-2xl">
        <div className="flex items-center gap-3 border-b border-white/10 pb-5">
          <SkMonogramSvg className="h-11 w-11 shrink-0" variant="navy" />
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D8C29A]">
              SWAPNO KUTHEIR · AUTHENTICITY AUTHORITY
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#F7F4ED]">
              {lang === 'bn' ? 'মেম্বারশিপ QR ভেরিফিকেশন' : 'Digital Membership Verification'}
            </h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <QrCode className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9B7950]" />
            <input
              required
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Paste verification token (skqr_...)"
              className="w-full rounded-md border border-white/15 bg-[#17191C] pl-9 pr-3 py-2.5 text-xs font-mono-tabular text-[#F7F4ED] placeholder:text-[#9B7950] focus:border-[#D8C29A] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#D8C29A] px-4 py-2.5 text-xs font-semibold text-[#0B1422] hover:bg-[#E7D5B3] disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Search className="h-3.5 w-3.5" />
            <span>{loading ? 'Verifying...' : 'Verify Token'}</span>
          </button>
        </form>

        {result && (
          <div
            className={`rounded-xl border p-5 space-y-4 ${
              result.valid
                ? 'border-[#32856A]/60 bg-[#172A43]/60'
                : 'border-[#E0736D]/60 bg-[#17191C]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {result.valid ? (
                  <CheckCircle2 className="h-6 w-6 text-[#4CC38A] shrink-0" />
                ) : (
                  <ShieldAlert className="h-6 w-6 text-[#E0736D] shrink-0" />
                )}
                <div>
                  <div className="text-sm font-semibold text-[#F7F4ED]">
                    {result.valid ? 'Verified Official Member' : `Verification ${result.outcome.toUpperCase()}`}
                  </div>
                  <div className="text-xs text-[#C8B69E]">{result.message}</div>
                </div>
              </div>
              <span
                className={`rounded border px-2.5 py-0.5 font-mono-tabular text-[11px] font-semibold uppercase ${
                  result.valid
                    ? 'border-[#32856A]/60 bg-[#32856A]/20 text-[#4CC38A]'
                    : 'border-[#E0736D]/50 bg-[#E0736D]/15 text-[#E0736D]'
                }`}
              >
                {result.outcome}
              </span>
            </div>

            {result.member && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-white/10 pt-4 text-xs">
                <div className="rounded-md border border-white/10 bg-[#0B1422] p-3">
                  <div className="text-[10px] uppercase text-[#9B7950]">Member Display Name</div>
                  <div className="mt-1 font-display text-lg font-semibold text-[#F7F4ED]">
                    {result.member.displayName}
                  </div>
                </div>
                <div className="rounded-md border border-white/10 bg-[#0B1422] p-3">
                  <div className="text-[10px] uppercase text-[#9B7950]">Member ID</div>
                  <div className="mt-1 font-mono-tabular text-sm font-bold text-[#D8C29A]">
                    {result.member.memberId}
                  </div>
                </div>
                <div className="rounded-md border border-white/10 bg-[#0B1422] p-3">
                  <div className="text-[10px] uppercase text-[#9B7950]">Membership Tier</div>
                  <div className="mt-1 font-semibold text-[#F7F4ED]">{result.member.tierNameEn}</div>
                </div>
                <div className="rounded-md border border-white/10 bg-[#0B1422] p-3">
                  <div className="text-[10px] uppercase text-[#9B7950]">Member Since</div>
                  <div className="mt-1 font-mono-tabular text-[#F7F4ED]">
                    {new Date(result.member.memberSince).toISOString().slice(0, 10)}
                  </div>
                </div>
              </div>
            )}

            {result.valid && result.member && result.member.benefits.length > 0 && (
              <div className="space-y-1.5 border-t border-white/10 pt-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#D8C29A]">
                  Verified Tier Privileges
                </div>
                <ul className="space-y-1 text-xs text-[#F7F4ED]/90">
                  {result.member.benefits.map((b, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#4CC38A] shrink-0" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="border-t border-white/10 pt-3 text-[11px] font-mono-tabular text-[#9B7950] flex flex-wrap justify-between gap-2">
              <span>Zero-PII Server Verification</span>
              <span>Checked: {new Date(result.verifiedAt).toLocaleString()}</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
