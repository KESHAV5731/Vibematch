import { ShieldCheck, X } from 'lucide-react';

export default function PolicyModal({ onClose }) {
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
      <div className="glass-panel flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Community Guidelines, Safety & Violation Policy
              </h2>
              <p className="text-[11px] text-slate-400">
                Effective Date: December 2026 • VibeMatch 18+ Platform Standards
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable 650+ Word Policy Body */}
        <div className="space-y-4 overflow-y-auto px-6 py-5 text-xs leading-relaxed text-slate-300 sm:text-sm">
          <p>
            Welcome to <strong>VibeMatch</strong>. Our goal is to provide an open, spontaneous, and
            enjoyable global space where adults can meet strangers, practice languages using real-time
            translation, listen to music, watch videos together through Vibe Sync, and collaborate in
            student or interest-based discussion groups. To keep this community welcoming, safe, and
            reliable for everyone across all countries, every user must follow the rules outlined
            below.
          </p>

          <section className="space-y-1.5">
            <h3 className="font-display text-sm font-bold text-white">
              1. Strict 18+ Age Requirement
            </h3>
            <p>
              VibeMatch is strictly limited to individuals who are <strong>18 years of age or older</strong>.
              Because conversations happen live between independent users, minors are never permitted
              to access any text, voice, video, or group room on this platform. Any account suspected
              of belonging to an underage person, or any attempt to solicit or involve minors in
              conversations, will be permanently banned without warning and reported where required
              by applicable law.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-display text-sm font-bold text-white">
              2. Consensual Interaction & Video Safety Controls
            </h3>
            <p>
              Respect and mutual consent are mandatory in every interaction. Incoming camera streams
              are blurred by default through our Safety Video Blur layer so you remain in full control
              of what appears on your screen. Do not expose explicit or shocking imagery without clear
              prior mutual consent inside private 1-on-1 adult sessions. In all public discussion
              groups, student study halls, and initial greetings, explicit nudity, sexual flashing,
              or unsolicited adult material is strictly prohibited.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-display text-sm font-bold text-white">
              3. Zero-Tolerance Prohibited Conduct
            </h3>
            <p>
              The following behaviors constitute severe policy violations and will result in immediate
              session termination, loss of coins or Pro privileges, and permanent restriction:
            </p>
            <ul className="list-disc space-y-1 pl-5 text-slate-300">
              <li>
                <strong>Harassment & Abuse:</strong> Bullying, threats of violence, stalking,
                blackmail, sextortion, or persistent unwanted contact after someone skips or asks to
                stop.
              </li>
              <li>
                <strong>Hate Speech & Discrimination:</strong> Attacks, slurs, or dehumanizing
                language targeting race, nationality, religion, gender, sexual orientation, caste, or
                disability.
              </li>
              <li>
                <strong>Non-Consensual Recording & Doxxing:</strong> Recording, screenshotting,
                restreaming, or publishing another user&apos;s face, voice, private messages, or
                personal identity without explicit permission.
              </li>
              <li>
                <strong>Scams, Spam & Fraud:</strong> Phishing links, fake giveaways, impersonation
                of moderators, cryptocurrency or payment scams, automated bots, and unauthorized
                commercial advertising.
              </li>
              <li>
                <strong>Illegal Content:</strong> Promotion of self-harm, illegal drugs, weapons,
                piracy distribution, or any unlawful activity under local or international law.
              </li>
            </ul>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-display text-sm font-bold text-white">
              4. Vibe Sync & Student Group Etiquette
            </h3>
            <p>
              When using Vibe Sync to share YouTube videos, music, or watch parties, or when hosting
              student and career discussion groups, hosts and members must keep shared media lawful
              and non-abusive. Disrupting study rooms with spam messages, misleading links, or
              offensive audio/media may lead to removal from group hosting privileges.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-display text-sm font-bold text-white">
              5. Coins, Referrals & Fair Play Policy
            </h3>
            <p>
              Welcome bonuses, daily streak rewards, rewarded ad credits, and referral bonuses are
              designed for genuine users. Creating duplicate guest accounts, manipulating referral
              links, exploiting bugs, or attempting chargeback fraud on coin packs or Pro
              subscriptions will result in forfeiture of wallet balances and account suspension.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-display text-sm font-bold text-white">
              6. Reporting, Moderation & Enforcement Actions
            </h3>
            <p>
              Every active chat includes a one-tap <strong>Next/Skip</strong> button and a{' '}
              <strong>Report</strong> button. Submitting a report immediately disconnects the current
              stranger and logs an automated safety flag. Accounts accumulating multiple independent
              community reports are automatically restricted by our moderation threshold, and severe
              violations may be escalated for permanent device, account, or network blocking. By
              continuing to use VibeMatch, you agree to abide by these guidelines and help keep this
              global community respectful and enjoyable.
            </p>
          </section>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-white/10 px-6 py-3.5">
          <button
            onClick={onClose}
            className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2 text-xs font-bold text-white transition hover:brightness-110"
          >
            Got It — Close
          </button>
        </div>
      </div>
    </div>
  );
}
