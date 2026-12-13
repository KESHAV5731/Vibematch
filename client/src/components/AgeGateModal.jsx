import { useState } from 'react';
import { AlertTriangle, CheckSquare, ShieldCheck, Square } from 'lucide-react';

export default function AgeGateModal({ onConfirm, onOpenPolicy }) {
  const [checkedAge, setCheckedAge] = useState(false);
  const [checkedRules, setCheckedRules] = useState(false);
  const [underAgeBlocked, setUnderAgeBlocked] = useState(false);

  if (underAgeBlocked) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#05050a]/95 p-4 backdrop-blur-2xl">
        <div className="glass-panel w-full max-w-md rounded-3xl border border-rose-500/30 p-7 text-center shadow-2xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h2 className="font-display text-2xl font-bold text-white">18+ Access Only</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            VibeMatch is strictly restricted to adults aged <strong>18 and above</strong>. Please
            close this tab and return when you meet the age requirement.
          </p>
        </div>
      </div>
    );
  }

  const canEnter = checkedAge && checkedRules;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#05050a]/92 p-4 backdrop-blur-2xl">
      <div className="glass-panel w-full max-w-lg rounded-3xl border border-violet-400/25 p-6 shadow-2xl shadow-violet-950/50 sm:p-7">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-violet-600 font-display text-lg font-extrabold text-white shadow-lg">
            18+
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
              Age Verification Required
            </span>
            <h2 className="font-display text-xl font-bold text-white">
              Adults Only Community Gate
            </h2>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
          VibeMatch connects you with live strangers via text, voice, and camera. Because user
          conversations are live and unscripted, this platform is strictly for{' '}
          <strong className="text-white">18+ adults only</strong>.
        </p>

        <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 text-xs text-slate-300">
          <div className="flex items-center gap-2 font-semibold text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Built-in Safety Protections</span>
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-[11px] text-slate-400">
            <li>Incoming video starts blurred by default until you tap Unblur.</li>
            <li>Instant 1-tap Next/Skip and Report & Auto-Ban moderation.</li>
            <li>Zero tolerance for minors, harassment, or non-consensual content.</li>
          </ul>
        </div>

        <div className="mt-4 space-y-2.5">
          <button
            type="button"
            onClick={() => setCheckedAge(!checkedAge)}
            className="flex w-full items-start gap-2.5 rounded-xl border border-white/10 bg-black/35 p-3 text-left text-xs text-slate-200 transition hover:border-violet-400/40"
          >
            {checkedAge ? (
              <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            )}
            <span>
              I confirm that I am <strong>18 years of age or older</strong>.
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCheckedRules(!checkedRules)}
            className="flex w-full items-start gap-2.5 rounded-xl border border-white/10 bg-black/35 p-3 text-left text-xs text-slate-200 transition hover:border-violet-400/40"
          >
            {checkedRules ? (
              <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            )}
            <span>
              I agree to the{' '}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenPolicy?.();
                }}
                className="font-semibold text-cyan-300 underline hover:text-cyan-200"
              >
                Community Guidelines &amp; Safety Policy
              </button>{' '}
              and understand I can Skip or Report anyone immediately.
            </span>
          </button>
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-between">
          <button
            type="button"
            onClick={() => setUnderAgeBlocked(true)}
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-xs font-semibold text-slate-300 transition hover:bg-rose-500/15 hover:text-rose-200"
          >
            I am under 18 (Exit)
          </button>

          <button
            type="button"
            disabled={!canEnter}
            onClick={onConfirm}
            className="flex-1 rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-cyan-500 px-5 py-3 font-display text-sm font-bold text-white shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            I am 18+ & Agree — Enter VibeMatch
          </button>
        </div>
      </div>
    </div>
  );
}
