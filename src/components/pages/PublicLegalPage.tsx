import React, { useEffect } from 'react';
import { ArrowLeft, Mail, ShieldCheck, Trash2 } from 'lucide-react';
import { HasibLearnLogo } from '../common/HasibLearnLogo';

export type PublicLegalKind = 'data-deletion' | 'privacy-policy' | 'terms';

export function resolvePublicLegalKindFromPath(pathname: string): PublicLegalKind | null {
  const clean = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  if (
    clean === '/data-deletion' ||
    clean === '/data-deletion.html' ||
    clean === '/user-data-deletion'
  ) {
    return 'data-deletion';
  }
  if (
    clean === '/privacy-policy' ||
    clean === '/privacy' ||
    clean === '/privacy-policy.html'
  ) {
    return 'privacy-policy';
  }
  if (clean === '/terms' || clean === '/terms-of-service') {
    return 'terms';
  }
  return null;
}

interface PublicLegalPageProps {
  kind: PublicLegalKind;
  onNavigateApp: () => void;
}

export const PublicLegalPage: React.FC<PublicLegalPageProps> = ({ kind, onNavigateApp }) => {
  useEffect(() => {
    try {
      document.getElementById('hl-boot-curtain')?.remove();
      document.documentElement.style.backgroundColor = '#F8FAFC';
      document.body.style.backgroundColor = '#F8FAFC';
    } catch {}
    const titleMap: Record<PublicLegalKind, string> = {
      'data-deletion': 'User Data Deletion Instructions | HasibLearn',
      'privacy-policy': 'Privacy Policy | HasibLearn',
      terms: 'Terms of Service | HasibLearn',
    };
    document.title = titleMap[kind];
  }, [kind]);

  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-900 py-8 px-4 sm:px-6">
      <main className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <HasibLearnLogo variant="icon" size="sm" />
            <span className="text-lg font-extrabold tracking-tight text-emerald-700 font-english">
              HasibLearn
            </span>
          </div>
          <button
            type="button"
            onClick={onNavigateApp}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Open HasibLearn App</span>
          </button>
        </div>

        {kind === 'data-deletion' && (
          <section className="space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900 font-english">
                  User Data Deletion Instructions
                </h1>
                <p className="text-xs text-slate-500 mt-0.5 font-english">
                  HasibLearn &middot; Facebook Login &amp; Personal Account Data Removal (English &amp; বাংলা)
                </p>
              </div>
            </div>

            <div className="space-y-3 text-sm text-slate-700 leading-relaxed font-english">
              <h2 className="text-base font-bold text-emerald-800">
                English Instructions: How to Delete Your Data
              </h2>
              <ol className="list-decimal pl-5 space-y-2">
                <li>
                  <strong>Remove Facebook Login Access (Optional):</strong> Open your Facebook account and go to{' '}
                  <strong>Settings &amp; Privacy &rarr; Settings &rarr; Apps and Websites</strong>. Select{' '}
                  <strong>HasibLearn</strong> and click <strong>Remove</strong>.
                </li>
                <li>
                  <strong>Request Permanent Account &amp; Data Deletion:</strong> Email{' '}
                  <a
                    href="mailto:hasibdotcom2025@gmail.com?subject=Account%20%26%20Data%20Deletion%20Request"
                    className="text-emerald-700 font-semibold underline"
                  >
                    hasibdotcom2025@gmail.com
                  </a>{' '}
                  with subject{' '}
                  <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs">
                    Account &amp; Data Deletion Request
                  </code>{' '}
                  from your registered email address (or include your registered phone number and Student Roll Number such as{' '}
                  <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs">HL-xxxxxx</code>).
                </li>
                <li>
                  <strong>Data Removed:</strong> Full name, email address, phone number, profile picture, linked Facebook/Google/GitHub credentials, saved bookmarks, and exam history.
                </li>
                <li>
                  <strong>Completion Timeline:</strong> All verified deletion requests are permanently completed within{' '}
                  <strong>7 business days</strong> with email confirmation.
                </li>
              </ol>
            </div>

            <div className="p-4 sm:p-5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-3 text-sm text-slate-800 leading-relaxed">
              <h2 className="text-base font-bold text-emerald-900">
                বাংলা নির্দেশনা: অ্যাকাউন্ট ও ব্যক্তিগত ডেটা মুছে ফেলার নিয়ম
              </h2>
              <p>
                HasibLearn-এ আপনার Facebook, Google, GitHub অথবা ইমেইল দিয়ে তৈরি অ্যাকাউন্ট ও সকল ব্যক্তিগত তথ্য স্থায়ীভাবে মুছে ফেলতে নিচের ধাপগুলো অনুসরণ করুন:
              </p>
              <ol className="list-decimal pl-5 space-y-2">
                <li>
                  <strong>Facebook সংযোগ বিচ্ছিন্ন করতে চাইলে:</strong> আপনার Facebook অ্যাপ বা ওয়েবসাইট থেকে{' '}
                  <strong>Settings &amp; Privacy &rarr; Settings &rarr; Apps and Websites</strong> মেনুতে যান,{' '}
                  <strong>HasibLearn</strong> নির্বাচন করে <strong>Remove</strong> বাটনে ক্লিক করুন।
                </li>
                <li>
                  <strong>HasibLearn সার্ভার থেকে সকল তথ্য স্থায়ীভাবে মুছতে:</strong> আপনার নিবন্ধিত ইমেইল ঠিকানা থেকে (অথবা নিবন্ধিত মোবাইল নম্বর ও স্টুডেন্ট রোল নম্বর যেমন{' '}
                  <code className="px-1.5 py-0.5 bg-white rounded text-xs border border-emerald-200">
                    HL-xxxxxx
                  </code>{' '}
                  উল্লেখ করে){' '}
                  <a
                    href="mailto:hasibdotcom2025@gmail.com?subject=Account%20%26%20Data%20Deletion%20Request"
                    className="text-emerald-700 font-semibold underline"
                  >
                    hasibdotcom2025@gmail.com
                  </a>{' '}
                  ঠিকানায় <strong>Account &amp; Data Deletion Request</strong> লিখে ইমেইল পাঠান।
                </li>
                <li>
                  <strong>যেসব তথ্য মুছে ফেলা হবে:</strong> আপনার নাম, ইমেইল, মোবাইল নম্বর, প্রোফাইল ছবি, Facebook/Google/GitHub লিংকড তথ্য, বুকমার্ক এবং পরীক্ষার ফলাফল ও ইতিহাস।
                </li>
                <li>
                  <strong>সময়সীমা:</strong> আপনার অনুরোধ যাচাইয়ের পর সর্বোচ্চ <strong>৭ কর্মদিবসের (7 business days)</strong> মধ্যে সকল ব্যক্তিগত তথ্য স্থায়ীভাবে মুছে ফেলা হবে এবং ইমেইলে নিশ্চিত করা হবে।
                </li>
              </ol>
            </div>
          </section>
        )}

        {kind === 'privacy-policy' && (
          <section className="space-y-4 text-sm text-slate-700 leading-relaxed font-english">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900">Privacy Policy</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Last Updated: December 2026 &middot; HasibLearn Educational Platform
                </p>
              </div>
            </div>
            <p>
              HasibLearn collects only essential student account details (full name, email address, profile avatar, gender, study category, and permanent roll number) plus learning progress needed to provide exams, rankings, and study tools.
            </p>
            <p>
              When using Facebook Login (<code>email</code> and <code>public_profile</code> scopes), Google Login, GitHub Login, or Email OTP, authentication is verified server-side and personal data is never sold or shared with advertisers.
            </p>
            <p>
              To request deletion of your personal data, visit{' '}
              <a href="/data-deletion" className="text-emerald-700 font-semibold underline">
                /data-deletion
              </a>{' '}
              or email{' '}
              <a href="mailto:hasibdotcom2025@gmail.com" className="text-emerald-700 font-semibold underline">
                hasibdotcom2025@gmail.com
              </a>
              .
            </p>
          </section>
        )}

        {kind === 'terms' && (
          <section className="space-y-4 text-sm text-slate-700 leading-relaxed font-english">
            <h1 className="text-2xl font-extrabold text-slate-900">Terms of Service</h1>
            <p className="text-xs text-slate-500">
              Last Updated: December 2026 &middot; HasibLearn Educational Platform
            </p>
            <p>
              By accessing or creating an account on HasibLearn, you agree to use the platform solely for lawful educational and exam preparation purposes and to keep your login credentials and OTP codes secure.
            </p>
          </section>
        )}

        <footer className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 font-english">
          <div className="inline-flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-emerald-600" />
            <span>Support:</span>
            <a href="mailto:hasibdotcom2025@gmail.com" className="text-emerald-700 font-semibold hover:underline">
              hasibdotcom2025@gmail.com
            </a>
          </div>
          <div className="flex items-center gap-3">
            <a href="/privacy-policy" className="text-emerald-700 font-semibold hover:underline">
              Privacy Policy
            </a>
            <a href="/terms" className="text-emerald-700 font-semibold hover:underline">
              Terms
            </a>
            <a href="/data-deletion" className="text-emerald-700 font-semibold hover:underline">
              Data Deletion
            </a>
          </div>
        </footer>
      </main>
    </div>
  );
};
