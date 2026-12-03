export interface DefaultCharacterAvatar {
  id: string;
  url: string;
  gender: 'male' | 'female';
  labelBn: string;
  tagBn: string;
}

export const BOY_CHARACTER_AVATARS: DefaultCharacterAvatar[] = [
  {
    id: 'boy-1',
    url: '/assets/avatars/boy-1.jpg',
    gender: 'male',
    labelBn: 'আরিফ',
    tagBn: 'বিসিএস ও জব',
  },
  {
    id: 'boy-2',
    url: '/assets/avatars/boy-2.jpg',
    gender: 'male',
    labelBn: 'তানভীর',
    tagBn: 'প্রকৌশল ও বিজ্ঞান',
  },
  {
    id: 'boy-3',
    url: '/assets/avatars/boy-3.jpg',
    gender: 'male',
    labelBn: 'রাফি',
    tagBn: 'গণিত ও আইসিটি',
  },
  {
    id: 'boy-4',
    url: '/assets/avatars/boy-4.jpg',
    gender: 'male',
    labelBn: 'সাকিব',
    tagBn: 'প্রশাসন ক্যাডার',
  },
  {
    id: 'boy-5',
    url: '/assets/avatars/boy-5.jpg',
    gender: 'male',
    labelBn: 'নাবিল',
    tagBn: 'মেডিকেল ও রিসার্চ',
  },
];

export const GIRL_CHARACTER_AVATARS: DefaultCharacterAvatar[] = [
  {
    id: 'girl-1',
    url: '/assets/avatars/girl-1.jpg',
    gender: 'female',
    labelBn: 'নুসরাত',
    tagBn: 'বিসিএস ও কর্পোরেট',
  },
  {
    id: 'girl-2',
    url: '/assets/avatars/girl-2.jpg',
    gender: 'female',
    labelBn: 'তাসনিম',
    tagBn: 'মেডিকেল স্কলার',
  },
  {
    id: 'girl-3',
    url: '/assets/avatars/girl-3.jpg',
    gender: 'female',
    labelBn: 'মিম',
    tagBn: 'সাহিত্য ও মানবিক',
  },
  {
    id: 'girl-4',
    url: '/assets/avatars/girl-4.jpg',
    gender: 'female',
    labelBn: 'সাদিয়া',
    tagBn: 'অনার্স ও ভর্তি',
  },
  {
    id: 'girl-5',
    url: '/assets/avatars/girl-5.jpg',
    gender: 'female',
    labelBn: 'ফারহানা',
    tagBn: 'আইসিটি ও বিজ্ঞান',
  },
];

export const DEFAULT_CHARACTER_AVATARS: DefaultCharacterAvatar[] = [
  ...BOY_CHARACTER_AVATARS,
  ...GIRL_CHARACTER_AVATARS,
];

/**
 * Validates that an avatar URL is actually renderable inside an <img> tag.
 * Rejects legacy placeholder emoji strings like "🎓" or empty whitespace,
 * and seamlessly upgrades legacy default .svg avatar paths to the new .jpg portraits.
 */
export function sanitizeAvatarSrc(raw?: string | null): string {
  const val = typeof raw === 'string' ? raw.trim() : '';
  if (!val) return '';
  const legacyMatch = val.match(/^\/assets\/avatars\/(boy|girl)-([1-5])\.svg(?:\?.*)?$/i);
  if (legacyMatch) {
    return `/assets/avatars/${legacyMatch[1].toLowerCase()}-${legacyMatch[2]}.jpg`;
  }
  if (
    val.startsWith('/') ||
    val.startsWith('http://') ||
    val.startsWith('https://') ||
    val.startsWith('data:image/') ||
    val.startsWith('blob:')
  ) {
    return val;
  }
  return '';
}

/**
 * Picks a deterministic default character avatar matching gender when provided.
 */
export function getDefaultAvatarForUser(gender?: string | null, seed?: string | null): string {
  const g = (gender || '').trim().toLowerCase();
  const isFemale =
    g.includes('মহিলা') || g.includes('মেয়ে') || g.includes('female') || g.includes('girl');
  const isMale =
    !isFemale && (g.includes('পুরুষ') || g.includes('ছেলে') || g.includes('male') || g.includes('boy'));

  const pool = isFemale
    ? GIRL_CHARACTER_AVATARS
    : isMale
    ? BOY_CHARACTER_AVATARS
    : DEFAULT_CHARACTER_AVATARS;

  const s = (seed || 'hasiblearn').trim();
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  return pool[hash % pool.length].url;
}

/**
 * Client-side canvas compression for uploaded profile photos so images stay lightweight (<90KB)
 * and reliably persist across server API & Firestore without hitting document size limits.
 */
export function compressAvatarImageFile(file: File, maxSize = 320): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('শুধুমাত্র ছবির ফাইল (PNG, JPG, WebP) নির্বাচন করুন।'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('ছবির সাইজ ৫ MB-এর কম হতে হবে।'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ছবিটি পড়া যায়নি। অন্য একটি ছবি চেষ্টা করুন।'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('ছবির ডাটা পাওয়া যায়নি।'));
        return;
      }
      // Small SVG/GIF/data URLs under 180KB can be used directly
      if (file.type === 'image/svg+xml' && dataUrl.length < 180 * 1024) {
        resolve(dataUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => {
        if (dataUrl.length <= 350 * 1024) {
          resolve(dataUrl);
        } else {
          reject(new Error('ছবি প্রসেস করা যায়নি।'));
        }
      };
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const ratio = Math.min(maxSize / Math.max(1, img.width), maxSize / Math.max(1, img.height), 1);
          const w = Math.max(1, Math.round(img.width * ratio));
          const h = Math.max(1, Math.round(img.height * ratio));
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(dataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          const compressed = canvas.toDataURL('image/jpeg', 0.84);
          resolve(compressed.length < dataUrl.length ? compressed : dataUrl);
        } catch {
          resolve(dataUrl);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
