import React, { useState } from 'react';
import { Lock, Eye, EyeOff, X, CheckCircle, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '../../common/Button';
import { authService } from '../../../services/authService';
import { EditableElement } from '../../cms/EditableElement';
import { AdaptiveModalPortal } from '../../common/AdaptiveModalPortal';
import { getPasswordStrengthChecks, validateStrongPassword } from '../../../utils/authValidation';
import { usePersistentDraft } from '../../../hooks/usePersistentDraft';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail?: string;
  onOpenResetFlow?: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  isOpen,
  onClose,
  onOpenResetFlow,
}) => {
  const [currentPassword, setCurrentPassword, clearCurrentPw] = usePersistentDraft<string>(
    'change_pw_current',
    '',
    { storage: 'session' }
  );
  const [newPassword, setNewPassword, clearNewPw] = usePersistentDraft<string>(
    'change_pw_new',
    '',
    { storage: 'session' }
  );
  const [confirmPassword, setConfirmPassword, clearConfirmPw] = usePersistentDraft<string>(
    'change_pw_confirm',
    '',
    { storage: 'session' }
  );
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const pwChecks = getPasswordStrengthChecks(newPassword);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!currentPassword.trim()) {
      setError('বর্তমান পাসওয়ার্ড প্রদান করুন');
      return;
    }
    const pwdCheck = validateStrongPassword(newPassword);
    if (!pwdCheck.valid) {
      setError(
        pwdCheck.error ||
          'নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের (বড় হাতের, ছোট হাতের অক্ষর, সংখ্যা ও চিহ্নসহ) হতে হবে'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('নতুন পাসওয়ার্ড ও নিশ্চিতকরণ পাসওয়ার্ড মিলছে না');
      return;
    }
    if (currentPassword.trim() === newPassword.trim()) {
      setError('নতুন পাসওয়ার্ড বর্তমান পাসওয়ার্ডের চেয়ে আলাদা হতে হবে');
      return;
    }

    try {
      setIsLoading(true);
      const res = await authService.changePassword(currentPassword, newPassword);
      setSuccess(res.message);
      clearCurrentPw('');
      clearNewPw('');
      clearConfirmPw('');
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err: any) {
      setError(err?.message || 'পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AdaptiveModalPortal isOpen={isOpen} onClose={onClose} baseZIndex={100} bottomSheetOnMobile backdropClassName="bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#131C31] w-full max-w-md max-h-full rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#27354F] shadow-2xl overflow-hidden flex flex-col min-h-0 transition-colors animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-[#27354F] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">পাসওয়ার্ড পরিবর্তন</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">অ্যাকাউন্টের নিরাপত্তা নিশ্চিত করুন</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
          {error && (
            <div className="flex items-start gap-2 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 rounded-xl text-emerald-700 dark:text-emerald-300 text-xs">
              <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          {/* Current Password */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              বর্তমান পাসওয়ার্ড
            </label>
            <div className="relative">
              <input
                type={showCurrent ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="আপনার বর্তমান পাসওয়ার্ড লিখুন"
                className="w-full px-3 py-2.5 pr-10 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)
            </label>
            <div className="relative">
              <input
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="যেমন: Hasib@1234"
                className="w-full px-3 py-2.5 pr-10 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
                minLength={8}
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="grid grid-cols-5 gap-1 px-2 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0C1428] border border-slate-200/80 dark:border-[#27354F]">
              {[
                { ok: pwChecks.minLength, label: '৮+ অক্ষর' },
                { ok: pwChecks.hasUpper, label: 'A-Z' },
                { ok: pwChecks.hasLower, label: 'a-z' },
                { ok: pwChecks.hasDigit, label: '0-9' },
                { ok: pwChecks.hasSpecial, label: 'চিহ্ন' },
              ].map((item) => (
                <div
                  key={item.label}
                  className={`flex items-center justify-center gap-0.5 text-[10px] font-semibold ${
                    item.ok
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  <CheckCircle2 className={`w-3 h-3 shrink-0 ${item.ok ? '' : 'opacity-50'}`} />
                  <span className="truncate">{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Confirm Password */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              নতুন পাসওয়ার্ড নিশ্চিত করুন
            </label>
            <div className="relative">
              <input
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="নতুন পাসওয়ার্ডটি পুনরায় লিখুন"
                className="w-full px-3 py-2.5 pr-10 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
                minLength={8}
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Quick Help / Forgot Link */}
          <div className="pt-1 flex items-center justify-between gap-2 text-xs">
            <EditableElement
              elementKey="change_password_security_note"
              titleBn="পাসওয়ার্ড পরিবর্তন সুরক্ষা বার্তা"
              type="card"
            >
              <span className="text-slate-400 dark:text-slate-500 text-[11px]">
                🔒 পাসওয়ার্ড নিরাপদে এনক্রিপ্টেড থাকে
              </span>
            </EditableElement>
            {onOpenResetFlow && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenResetFlow();
                }}
                className="text-blue-600 dark:text-blue-400 hover:underline font-semibold text-[11px] shrink-0 cursor-pointer"
              >
                পাসওয়ার্ড ভুলে গেছেন?
              </button>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              fullWidth
              onClick={onClose}
              disabled={isLoading}
              className="text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#27354F]"
            >
              বাতিল
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              fullWidth
              isLoading={isLoading}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold"
            >
              পাসওয়ার্ড আপডেট করুন
            </Button>
          </div>
        </form>
      </div>
    </AdaptiveModalPortal>
  );
};
