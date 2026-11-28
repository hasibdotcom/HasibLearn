import React, { useState, useEffect } from 'react';
import {
  Image as ImageIcon,
  Search,
  Upload,
  X,
  Check,
  Trash2,
  FileText,
  Video,
  Layers,
  Sparkles,
} from 'lucide-react';
import { MediaAsset, mediaLibraryService } from '../../services/mediaLibraryService';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { AutoPositionSelect } from '../common/AutoPositionSelect';

interface MediaLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectMedia: (url: string, asset?: MediaAsset) => void;
  filterType?: 'image' | 'video' | 'pdf' | 'all';
}

export const MediaLibraryModal: React.FC<MediaLibraryModalProps> = ({
  isOpen,
  onClose,
  onSelectMedia,
  filterType = 'all',
}) => {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'browse' | 'upload'>('browse');

  // New Upload Form State
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newType, setNewType] = useState<'image' | 'video' | 'pdf'>('image');
  const [newAlt, setNewAlt] = useState('');

  const loadData = () => {
    setAssets(mediaLibraryService.getAllAssets());
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newUrl.trim()) {
      alert('ফাইলের নাম এবং সরাসরি লিঙ্ক (URL) আবশ্যক');
      return;
    }

    const created = mediaLibraryService.addAsset({
      name: newName.trim(),
      url: newUrl.trim(),
      type: newType,
      sizeFormatted: '১২০ KB',
      altText: newAlt.trim() || newName.trim(),
    });

    onSelectMedia(created.url, created);
    onClose();
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('আপনি কি এই মিডিয়া ফাইলটি মুছে ফেলতে চান?')) return;
    const res = mediaLibraryService.deleteAsset(id);
    if (!res.success) {
      alert(res.message);
    } else {
      loadData();
    }
  };

  const filteredAssets = assets.filter((a) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      a.name.toLowerCase().includes(q) ||
      (a.altText && a.altText.toLowerCase().includes(q)) ||
      (a.tags && a.tags.some((t) => t.toLowerCase().includes(q)));
    const matchesType = filterType === 'all' || a.type === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <AdaptiveModalPortal isOpen={isOpen} onClose={onClose} baseZIndex={90} bottomSheetOnMobile>
      <div className="bg-white sm:rounded-3xl rounded-t-3xl max-w-2xl w-full h-[min(580px,100%)] max-h-full shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
        {/* Top Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 font-bangla">মিডিয়া লাইব্রেরি</h3>
              <p className="text-[11px] text-slate-400">ছবি, ব্যানার, ভিডিও এবং হ্যান্ডনোট পরিচালনা</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                onClick={() => setActiveTab('browse')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'browse' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                ব্রাউজ
              </button>
              <button
                onClick={() => setActiveTab('upload')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'upload' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                নতুন ফাইল যোগ
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab 1: Browse Assets */}
        {activeTab === 'browse' ? (
          <div className="flex-1 flex flex-col p-4 sm:p-5 overflow-hidden space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ফাইলের নাম বা ট্যাগ দিয়ে খুঁজুন..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:border-blue-500 font-bangla"
              />
            </div>

            {/* Asset Grid */}
            <div className="flex-1 overflow-y-auto pr-1">
              {filteredAssets.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs space-y-2">
                  <ImageIcon className="w-8 h-8 opacity-40" />
                  <p>কোনো মিডিয়া ফাইল পাওয়া যায়নি</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {filteredAssets.map((asset) => (
                    <div
                      key={asset.id}
                      onClick={() => {
                        onSelectMedia(asset.url, asset);
                        onClose();
                      }}
                      className="group relative p-2 rounded-2xl border border-slate-200/90 bg-white hover:border-blue-500 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
                    >
                      <div className="w-full h-24 rounded-xl bg-slate-100 overflow-hidden relative flex items-center justify-center">
                        {asset.type === 'image' ? (
                          <img
                            src={asset.url}
                            alt={asset.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        ) : asset.type === 'pdf' ? (
                          <FileText className="w-8 h-8 text-rose-500" />
                        ) : (
                          <Video className="w-8 h-8 text-blue-500" />
                        )}

                        <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-black/60 text-white backdrop-blur-xs">
                          {asset.type}
                        </span>

                        <button
                          onClick={(e) => handleDelete(asset.id, e)}
                          className="absolute top-1.5 right-1.5 p-1 rounded-md bg-rose-600 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-700"
                          title="মুছে ফেলুন"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="pt-2">
                        <p className="font-bold text-slate-800 text-xs truncate">{asset.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          {asset.sizeFormatted || '১০০ KB'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Tab 2: Upload / Add Asset */
          <form onSubmit={handleUploadSubmit} className="flex-1 p-5 space-y-4 overflow-y-auto text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">ফাইলের নাম *</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="যেমন: বিসিএস কোর্স প্রধান ব্যানার"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 font-bangla"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">সরাসরি লিঙ্ক (Image / PDF URL) *</label>
              <input
                type="url"
                required
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="https://images.unsplash.com/... অথবা স্টোরেজ লিঙ্ক"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-[11px] focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">ফাইলের ধরন</label>
                <AutoPositionSelect
                  value={newType}
                  onChange={(val) => setNewType(val as any)}
                  options={[
                    { value: 'image', label: 'ছবি (Image / Thumbnail)' },
                    { value: 'pdf', label: 'পিডিএফ হ্যান্ডনোট (PDF Document)' },
                    { value: 'video', label: 'ভিডিও (Video Stream)' },
                  ]}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 font-bangla"
                  ariaLabel="ফাইলের ধরন"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Alt Text / বিবরণ</label>
                <input
                  type="text"
                  value={newAlt}
                  onChange={(e) => setNewAlt(e.target.value)}
                  placeholder="দৃষ্টিপ্রতিবন্ধী ও এসইও ট্যাগ"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 font-bangla"
                />
              </div>
            </div>

            <div className="pt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('browse')}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black shadow-md cursor-pointer"
              >
                যুক্ত ও নির্বাচন করুন
              </button>
            </div>
          </form>
        )}
      </div>
    </AdaptiveModalPortal>
  );
};
