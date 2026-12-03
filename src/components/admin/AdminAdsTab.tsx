import React, { useState, useEffect } from 'react';
import {
  Megaphone,
  Plus,
  Edit3,
  Trash2,
  Play,
  Pause,
  Upload,
  ExternalLink,
  CheckCircle,
  AlertTriangle,
  X,
  Eye,
  MousePointerClick,
} from 'lucide-react';
import { AdvertisementCampaign } from '../../types';
import { adminService } from '../../services/adminService';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';

export const AdminAdsTab: React.FC = () => {
  const [ads, setAds] = useState<AdvertisementCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok?: string; err?: string }>({});

  const [form, setForm] = useState({
    titleBn: '',
    imageUrl: '',
    targetUrl: '',
    placement: 'home_banner' as AdvertisementCampaign['placement'],
    startAt: new Date().toISOString().slice(0, 16),
    endAt: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16),
    status: 'active' as AdvertisementCampaign['status'],
  });

  const loadAds = async () => {
    setLoading(true);
    try {
      const list = await adminService.fetchAds();
      setAds(list);
    } catch (err: any) {
      setFeedback({ err: err?.message || 'বিজ্ঞাপন তালিকা লোড হয়নি।' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAds();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      titleBn: '',
      imageUrl: '',
      targetUrl: '',
      placement: 'home_banner',
      startAt: new Date().toISOString().slice(0, 16),
      endAt: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16),
      status: 'active',
    });
    setModalOpen(true);
  };

  const openEdit = (ad: AdvertisementCampaign) => {
    setEditingId(ad.id);
    setForm({
      titleBn: ad.titleBn,
      imageUrl: ad.imageUrl || '',
      targetUrl: ad.targetUrl || '',
      placement: ad.placement,
      startAt: ad.startAt ? ad.startAt.slice(0, 16) : '',
      endAt: ad.endAt ? ad.endAt.slice(0, 16) : '',
      status: ad.status,
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await adminService.uploadAdminMedia(file, 'image');
      setForm((prev) => ({ ...prev, imageUrl: url }));
    } catch (err: any) {
      setFeedback({ err: err?.message || 'ছবি আপলোড ব্যর্থ হয়েছে।' });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({});
    try {
      await adminService.saveAd({
        ...(editingId ? { id: editingId } : {}),
        ...form,
      });
      setFeedback({ ok: editingId ? 'ক্যাম্পেইন আপডেট হয়েছে।' : 'নতুন বিজ্ঞাপন ক্যাম্পেইন তৈরি হয়েছে।' });
      setModalOpen(false);
      await loadAds();
    } catch (err: any) {
      setFeedback({ err: err?.message || 'সংরক্ষণ ব্যর্থ হয়েছে।' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (ad: AdvertisementCampaign) => {
    const nextStatus = ad.status === 'active' ? 'paused' : 'active';
    try {
      await adminService.saveAd({ ...ad, status: nextStatus });
      await loadAds();
    } catch (err: any) {
      setFeedback({ err: err?.message || 'স্ট্যাটাস পরিবর্তন ব্যর্থ হয়েছে।' });
    }
  };

  const handleDelete = async (ad: AdvertisementCampaign) => {
    if (!window.confirm(`"${ad.titleBn}" বিজ্ঞাপনটি মুছে ফেলবেন?`)) return;
    try {
      await adminService.deleteAd(ad.id);
      setFeedback({ ok: 'বিজ্ঞাপনটি মুছে ফেলা হয়েছে।' });
      await loadAds();
    } catch (err: any) {
      setFeedback({ err: err?.message || 'মুছে ফেলা ব্যর্থ হয়েছে।' });
    }
  };

  const totalImpressions = ads.reduce((s, a) => s + (a.impressionsCount || 0), 0);
  const totalClicks = ads.reduce((s, a) => s + (a.clicksCount || 0), 0);

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-indigo-600" />
            <span>বিজ্ঞাপন ও ক্যাম্পেইন ম্যানেজমেন্ট</span>
          </h2>
          <p className="text-xs text-slate-500">
            ব্যানার আপলোড, প্লেসমেন্ট, শিডিউল ও রিয়েল ইম্প্রেশন/ক্লিক ট্র্যাকিং।
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>নতুন বিজ্ঞাপন</span>
        </button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-3 gap-3 tabular-nums">
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <span className="text-[11px] text-slate-500 block">সক্রিয় ক্যাম্পেইন</span>
          <span className="text-xl font-bold text-emerald-600">
            {ads.filter((a) => a.status === 'active').length} / {ads.length}
          </span>
        </div>
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <span className="text-[11px] text-slate-500 flex items-center gap-1"><Eye className="w-3 h-3" /> মোট ইম্প্রেশন</span>
          <span className="text-xl font-bold text-slate-900 dark:text-white">{totalImpressions}</span>
        </div>
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <span className="text-[11px] text-slate-500 flex items-center gap-1"><MousePointerClick className="w-3 h-3" /> মোট ক্লিক</span>
          <span className="text-xl font-bold text-indigo-600">{totalClicks}</span>
        </div>
      </div>

      {feedback.ok && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 rounded-xl text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
          <span className="flex items-center gap-2"><CheckCircle className="w-4 h-4" />{feedback.ok}</span>
          <button onClick={() => setFeedback({})} className="cursor-pointer"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}
      {feedback.err && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 rounded-xl text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between">
          <span className="flex items-center gap-2"><AlertTriangle className="w-4 h-4" />{feedback.err}</span>
          <button onClick={() => setFeedback({})} className="cursor-pointer"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {loading ? (
        <div className="p-10 text-center text-xs text-slate-400">বিজ্ঞাপন লোড হচ্ছে...</div>
      ) : ads.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-2">
          <Megaphone className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-xs font-semibold text-slate-500">এখনো কোনো বিজ্ঞাপন ক্যাম্পেইন তৈরি হয়নি।</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ads.map((ad) => (
            <div key={ad.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs flex flex-col">
              {ad.imageUrl && (
                <div className="h-36 bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <img
                    src={ad.imageUrl}
                    alt={ad.titleBn}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3 text-xs">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold">
                      {ad.placement}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        ad.status === 'active'
                          ? 'bg-emerald-100 text-emerald-800'
                          : ad.status === 'paused'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {ad.status}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">{ad.titleBn}</h3>
                  {ad.targetUrl && (
                    <a
                      href={ad.targetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-indigo-600 hover:underline inline-flex items-center gap-1 mt-1 truncate max-w-full"
                    >
                      <ExternalLink className="w-3 h-3 shrink-0" />
                      <span className="truncate">{ad.targetUrl}</span>
                    </a>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    Views: {ad.impressionsCount || 0} • Clicks: {ad.clicksCount || 0}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(ad)}
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 cursor-pointer"
                      title={ad.status === 'active' ? 'বিরতি দিন' : 'চালু করুন'}
                    >
                      {ad.status === 'active' ? <Pause className="w-3.5 h-3.5 text-amber-600" /> : <Play className="w-3.5 h-3.5 text-emerald-600" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(ad)}
                      className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 cursor-pointer"
                      title="সম্পাদনা"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(ad)}
                      className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 cursor-pointer"
                      title="মুছুন"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <AdaptiveModalPortal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        baseZIndex={75}
        backdropClassName="bg-slate-900/60 backdrop-blur-xs"
      >
        <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-5 sm:p-6 shadow-xl space-y-4 max-h-full overflow-y-auto overscroll-contain touch-pan-y">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingId ? 'বিজ্ঞাপন সম্পাদনা' : 'নতুন বিজ্ঞাপন ক্যাম্পেইন'}
            </h3>
            <button onClick={() => setModalOpen(false)} className="p-1 text-slate-400 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSave} className="space-y-3 text-xs">
            <div>
              <label className="block font-bold mb-1">ক্যাম্পেইন শিরোনাম *</label>
              <input
                type="text"
                required
                value={form.titleBn}
                onChange={(e) => setForm({ ...form, titleBn: e.target.value })}
                placeholder="যেমন: HSC 2026 ফাইনাল মডেল টেস্ট ক্যাম্পেইন"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <div>
              <label className="block font-bold mb-1">ব্যানার ইমেজ URL অথবা ফাইল আপলোড</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="/uploads/... বা https://..."
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
                <label className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer flex items-center gap-1 whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? '...' : 'আপলোড'}</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </div>
            </div>

            <div>
              <label className="block font-bold mb-1">টার্গেট লিংক (https:// বা screen:...)</label>
              <input
                type="text"
                value={form.targetUrl}
                onChange={(e) => setForm({ ...form, targetUrl: e.target.value })}
                placeholder="https://hasiblearn.com অথবা screen:exam_hub"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1">প্লেসমেন্ট</label>
                <select
                  value={form.placement}
                  onChange={(e) => setForm({ ...form, placement: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                >
                  <option value="home_banner">Home Banner</option>
                  <option value="exam_banner">Exam Banner</option>
                  <option value="study_banner">Study Banner</option>
                  <option value="popup_card">Popup Card</option>
                  <option value="sidebar_card">Sidebar Card</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">স্ট্যাটাস</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                >
                  <option value="active">সক্রিয় (Active)</option>
                  <option value="paused">বিরতি (Paused)</option>
                  <option value="scheduled">নির্ধারিত (Scheduled)</option>
                  <option value="ended">সমাপ্ত (Ended)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">শুরুর সময়</label>
                <input
                  type="datetime-local"
                  value={form.startAt}
                  onChange={(e) => setForm({ ...form, startAt: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">শেষ হওয়ার সময়</label>
                <input
                  type="datetime-local"
                  value={form.endAt}
                  onChange={(e) => setForm({ ...form, endAt: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer">
                বাতিল
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer disabled:opacity-50">
                {saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
              </button>
            </div>
          </form>
        </div>
      </AdaptiveModalPortal>
    </div>
  );
};
