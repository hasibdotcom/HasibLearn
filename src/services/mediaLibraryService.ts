/**
 * HasibLearn Universal Media Library Service
 * Manages images, banners, icons, PDFs, and document assets with metadata & persistence
 */

export interface MediaAsset {
  id: string;
  name: string;
  url: string;
  type: 'image' | 'video' | 'pdf' | 'icon';
  mimeType?: string;
  sizeBytes?: number;
  sizeFormatted?: string;
  width?: number;
  height?: number;
  uploadedAt: string;
  uploadedBy?: string;
  altText?: string;
  tags?: string[];
  referenceCount?: number;
}

const STORAGE_KEY = 'hasiblearn_media_assets_v1';

// Seed authentic learning media assets
const SEED_MEDIA: MediaAsset[] = [
  {
    id: 'media_01',
    name: 'HasibLearn Official Logo',
    url: 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=400&auto=format&fit=crop&q=80',
    type: 'image',
    sizeFormatted: '45 KB',
    uploadedAt: '2026-01-10T10:00:00.000Z',
    altText: 'HasibLearn Logo',
    tags: ['branding', 'logo'],
    referenceCount: 4,
  },
  {
    id: 'media_02',
    name: 'BCS Preliminary Mastercourse Banner',
    url: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800&auto=format&fit=crop&q=80',
    type: 'image',
    sizeFormatted: '180 KB',
    uploadedAt: '2026-02-15T12:30:00.000Z',
    altText: 'BCS Exam Preparation Banner',
    tags: ['banner', 'course', 'bcs'],
    referenceCount: 2,
  },
  {
    id: 'media_03',
    name: 'HSC Higher Math Lecture Sheet (PDF)',
    url: 'https://example.com/materials/hsc_math_calculus.pdf',
    type: 'pdf',
    sizeFormatted: '৩.৪ MB',
    uploadedAt: '2026-03-01T08:00:00.000Z',
    altText: 'Calculus Handnote',
    tags: ['hsc', 'pdf', 'notes'],
    referenceCount: 1,
  },
  {
    id: 'media_04',
    name: 'Live Classroom Studio Thumbnail',
    url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80',
    type: 'image',
    sizeFormatted: '210 KB',
    uploadedAt: '2026-03-12T14:20:00.000Z',
    altText: 'Classroom Studio',
    tags: ['studio', 'live'],
    referenceCount: 3,
  },
];

class MediaLibraryService {
  private assets: MediaAsset[] = [];
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.loadAssets();
  }

  private loadAssets() {
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem(STORAGE_KEY);
        this.assets = stored ? JSON.parse(stored) : [...SEED_MEDIA];
      } else {
        this.assets = [...SEED_MEDIA];
      }
    } catch {
      this.assets = [...SEED_MEDIA];
    }
  }

  private saveAssets() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.assets));
      }
    } catch {}
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((cb) => {
      try {
        cb();
      } catch (err) {
        console.error('[MediaLibraryService notify error]', err);
      }
    });
  }

  public getAllAssets(): MediaAsset[] {
    return [...this.assets];
  }

  public addAsset(asset: Omit<MediaAsset, 'id' | 'uploadedAt'>): MediaAsset {
    const newAsset: MediaAsset = {
      ...asset,
      id: `media_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      uploadedAt: new Date().toISOString(),
      referenceCount: 0,
    };
    this.assets.unshift(newAsset);
    this.saveAssets();
    return newAsset;
  }

  public deleteAsset(id: string): { success: boolean; message?: string } {
    const asset = this.assets.find((a) => a.id === id);
    if (!asset) return { success: false, message: 'মিডিয়া খুঁজে পাওয়া যায়নি' };

    if (asset.referenceCount && asset.referenceCount > 0) {
      return {
        success: false,
        message: `এই ফাইলটি বর্তমানে ${asset.referenceCount} টি পেজে ব্যবহৃত হচ্ছে। ডিলিট করার আগে রেফারেন্স সরান।`,
      };
    }

    this.assets = this.assets.filter((a) => a.id !== id);
    this.saveAssets();
    return { success: true };
  }
}

export const mediaLibraryService = new MediaLibraryService();
