import React, { useEffect, useState } from 'react';
import {
  X,
  ShieldCheck,
  MapPin,
  Building2,
  Calendar,
  ExternalLink,
  Copy,
  Check,
  Facebook,
  Youtube,
  Instagram,
  Send,
  MessageCircle,
  Linkedin,
  Twitter,
  Share2,
  Globe,
  Mail,
  Sparkles,
  Settings,
} from 'lucide-react';
import { AdaptiveModalPortal } from './AdaptiveModalPortal';
import {
  PublicAdminProfile,
  SocialPlatform,
  settingsService,
} from '../../services/settingsService';
import { sanitizeAvatarSrc } from '../../constants/defaultAvatars';
import { SafeAvatar } from './SafeAvatar';
import { StudentAdminChatModal } from './StudentAdminChatModal';

interface PublicAdminProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin?: boolean;
  onOpenSettings?: () => void;
  onOpenOwnProfile?: () => void;
}

export function getSocialPlatformMeta(platform: SocialPlatform): {
  label: string;
  colorClass: string;
  badgeClass: string;
} {
  switch (platform) {
    case 'facebook':
      return {
        label: 'Facebook',
        colorClass: 'bg-[#1877F2] text-white shadow-xs shadow-blue-600/25',
        badgeClass: 'hover:border-blue-400 dark:hover:border-blue-500',
      };
    case 'youtube':
      return {
        label: 'YouTube',
        colorClass: 'bg-[#E11D48] text-white shadow-xs shadow-rose-600/25',
        badgeClass: 'hover:border-rose-400 dark:hover:border-rose-500',
      };
    case 'instagram':
      return {
        label: 'Instagram',
        colorClass: 'bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white shadow-xs shadow-pink-600/25',
        badgeClass: 'hover:border-pink-400 dark:hover:border-pink-500',
      };
    case 'telegram':
      return {
        label: 'Telegram',
        colorClass: 'bg-[#0284C7] text-white shadow-xs shadow-sky-600/25',
        badgeClass: 'hover:border-sky-400 dark:hover:border-sky-500',
      };
    case 'whatsapp':
      return {
        label: 'WhatsApp',
        colorClass: 'bg-[#16A34A] text-white shadow-xs shadow-emerald-600/25',
        badgeClass: 'hover:border-emerald-400 dark:hover:border-emerald-500',
      };
    case 'messenger':
      return {
        label: 'Messenger',
        colorClass: 'bg-gradient-to-tr from-[#006AFF] to-[#A033FF] text-white shadow-xs shadow-indigo-600/25',
        badgeClass: 'hover:border-indigo-400 dark:hover:border-indigo-500',
      };
    case 'linkedin':
      return {
        label: 'LinkedIn',
        colorClass: 'bg-[#0A66C2] text-white shadow-xs shadow-blue-700/25',
        badgeClass: 'hover:border-blue-400 dark:hover:border-blue-500',
      };
    case 'twitter':
      return {
        label: 'X (Twitter)',
        colorClass: 'bg-slate-900 text-white dark:bg-slate-700 shadow-xs',
        badgeClass: 'hover:border-slate-400 dark:hover:border-slate-500',
      };
    case 'tiktok':
      return {
        label: 'TikTok',
        colorClass: 'bg-slate-800 text-white dark:bg-slate-700 shadow-xs',
        badgeClass: 'hover:border-slate-400 dark:hover:border-slate-500',
      };
    case 'email':
      return {
        label: 'Email',
        colorClass: 'bg-[#D97706] text-white shadow-xs shadow-amber-600/25',
        badgeClass: 'hover:border-amber-400 dark:hover:border-amber-500',
      };
    case 'website':
    default:
      return {
        label: 'Website',
        colorClass: 'bg-[#0D9488] text-white shadow-xs shadow-teal-600/25',
        badgeClass: 'hover:border-teal-400 dark:hover:border-teal-500',
      };
  }
}

export function renderSocialPlatformIcon(platform: SocialPlatform, className = 'w-4 h-4') {
  switch (platform) {
    case 'facebook':
      return <Facebook className={className} />;
    case 'youtube':
      return <Youtube className={className} />;
    case 'instagram':
      return <Instagram className={className} />;
    case 'telegram':
      return <Send className={className} />;
    case 'whatsapp':
    case 'messenger':
      return <MessageCircle className={className} />;
    case 'linkedin':
      return <Linkedin className={className} />;
    case 'twitter':
      return <Twitter className={className} />;
    case 'tiktok':
      return <Share2 className={className} />;
    case 'email':
      return <Mail className={className} />;
    case 'website':
    default:
      return <Globe className={className} />;
  }
}

export function sanitizeExternalSocialHref(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '#';
  if (/^(mailto:|tel:)/i.test(trimmed)) return trimmed;
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProto);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {}
  return '#';
}

export const PublicAdminProfileModal: React.FC<PublicAdminProfileModalProps> = ({
  isOpen,
  onClose,
  isAdmin = false,
  onOpenSettings,
  onOpenOwnProfile,
}) => {
  const [profile, setProfile] = useState<PublicAdminProfile>(() =>
    settingsService.getPublicAdminProfileSync()
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);

  useEffect(() => {
    const unsub = settingsService.subscribePublicAdminProfile(setProfile);
    if (isOpen) {
      settingsService.fetchPublicAdminProfile().catch(() => {});
    }
    return () => unsub();
  }, [isOpen]);

  const avatarSrc = sanitizeAvatarSrc(profile.avatarUrl);
  const initial = (profile.name || 'H').trim().charAt(0).toUpperCase();
  const activeLinks = (profile.socialLinks || []).filter((l) => l.enabled !== false && l.url);

  const handleCopy = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
    } catch {}
  };

  return (
    <AdaptiveModalPortal
      isOpen={isOpen}
      onClose={onClose}
      baseZIndex={80}
      bottomSheetOnMobile
      backdropClassName="bg-slate-900/65 backdrop-blur-xs"
    >
      <div className="bg-white dark:bg-[#0D1520] border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto overscroll-contain shadow-2xl">
        {/* Top Gradient Founder Banner */}
        <div className="relative z-0 bg-gradient-to-br from-[#064E3B] via-[#059669] to-[#10B981] px-4 sm:px-5 pt-4 pb-12 text-white">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/15 backdrop-blur-xs text-[11px] font-bold tracking-wide">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-100" />
              <span>প্রতিষ্ঠাতা ও অ্যাডমিন প্রোফাইল</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Profile Identity Block */}
        <div className="relative z-10 px-4 sm:px-5 pb-5 -mt-10 space-y-4">
          <div className="flex items-end gap-3.5">
            <div className="relative z-10 w-20 h-20 rounded-2xl p-1 bg-white dark:bg-[#0D1520] shadow-xl ring-1 ring-slate-200/80 dark:ring-slate-700/80 shrink-0">
              <SafeAvatar
                name={profile.name}
                src={avatarSrc}
                className="w-full h-full rounded-xl"
                fallbackClassName="bg-gradient-to-br from-[#0A5363] to-[#059669] text-white font-black text-2xl"
              />
            </div>

            <div className="min-w-0 flex-1 pt-11">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-tight break-words">
                  {profile.name}
                </h3>
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-700/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold shrink-0">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Verified</span>
                </span>
              </div>
              <p className="text-xs font-bold text-[#059669] dark:text-emerald-400 mt-0.5 leading-snug">
                {profile.titleBn}
              </p>
            </div>
          </div>

          {/* Info Metadata Strip */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
            {profile.institution && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 font-medium">
                <Building2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{profile.institution}</span>
              </span>
            )}
            {(profile.district || profile.country) && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 font-medium">
                <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  {[profile.district, profile.country].filter(Boolean).join(', ')}
                </span>
              </span>
            )}
            {profile.joinedDate && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 font-medium">
                <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>সদস্য: {profile.joinedDate}</span>
              </span>
            )}
          </div>

          {/* Bio */}
          {profile.bio && (
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#111A2E] border border-slate-200/80 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {profile.bio}
            </div>
          )}

          {/* Social Media Links Grid */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>সরাসরি যুক্ত হোন (Social Media)</span>
              </h4>
              <span className="text-[10.5px] font-semibold text-slate-400">
                {activeLinks.length}টি লিংক
              </span>
            </div>

            {activeLinks.length === 0 ? (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#111A2E] border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-1.5">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  এখনো কোনো সোশ্যাল মিডিয়া লিংক যুক্ত করা হয়নি।
                </p>
                {isAdmin && onOpenSettings && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSettings();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>সেটিংস থেকে লিংক যোগ করুন</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeLinks.map((link) => {
                  const meta = getSocialPlatformMeta(link.platform);
                  const safeHref = sanitizeExternalSocialHref(link.url);
                  const isCopied = copiedId === link.id;

                  return (
                    <div
                      key={link.id}
                      className={`flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 shadow-xs transition-all ${meta.badgeClass}`}
                    >
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2.5 min-w-0 flex-1 group"
                      >
                        <span
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${meta.colorClass}`}
                        >
                          {renderSocialPlatformIcon(link.platform)}
                        </span>
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-slate-900 dark:text-white block truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                            {link.labelBn || meta.label}
                          </span>
                          <span className="text-[10.5px] text-slate-500 dark:text-slate-400 block truncate">
                            {link.handleOrDescBn || meta.label}
                          </span>
                        </div>
                      </a>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopy(link.id, link.url)}
                          title="লিংক কপি করুন"
                          className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors cursor-pointer"
                        >
                          {isCopied ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <a
                          href={safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="লিংক খুলুন"
                          className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Direct Messaging Shortcut for Students / Users */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setChatOpen(true)}
              className="flex-1 min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>অ্যাডমিনকে সরাসরি মেসেজ পাঠান</span>
            </button>

            {isAdmin && (onOpenSettings || onOpenOwnProfile) && (
              <div className="flex flex-wrap items-center gap-2">
                {onOpenOwnProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenOwnProfile();
                    }}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer"
                  >
                    প্রোফাইল তথ্য এডিট
                  </button>
                )}
                {onOpenSettings && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSettings();
                    }}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer"
                  >
                    সোশ্যাল লিংক
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <StudentAdminChatModal
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        adminName={profile.name || 'অ্যাডমিন'}
      />
    </AdaptiveModalPortal>
  );
};
