import React, { useState, useEffect } from 'react';
import { Server, Wifi, RefreshCw, CheckCircle2, AlertTriangle, X, ShieldCheck } from 'lucide-react';
import {
  getApiBaseUrl,
  getCustomApiUrl,
  setCustomApiUrl,
  clearCustomApiUrl,
  testApiConnection,
} from '../../services/apiConfig';
import { AdaptiveModalPortal } from './AdaptiveModalPortal';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';
import { readDraft } from '../../utils/draftStorage';

interface ApiServerSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: (newUrl: string) => void;
}

export const ApiServerSettingsModal: React.FC<ApiServerSettingsModalProps> = ({
  isOpen,
  onClose,
  onSaved,
}) => {
  const [inputUrl, setInputUrl, clearInputUrlDraft] = usePersistentDraft<string>(
    'api_server_url_draft',
    () => getCustomApiUrl() || getApiBaseUrl()
  );
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    tested: boolean;
    success: boolean;
    message: string;
    latencyMs?: number;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      const existingDraft = readDraft<string>('api_server_url_draft');
      if (!existingDraft.found) {
        const current = getCustomApiUrl() || getApiBaseUrl();
        setInputUrl(current);
      }
      setTestResult(null);
    }
  }, [isOpen, setInputUrl]);

  if (!isOpen) return null;

  const handleTest = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await testApiConnection(inputUrl.trim());
      setTestResult({
        tested: true,
        success: res.success,
        message: res.message,
        latencyMs: res.latencyMs,
      });
    } catch (e: any) {
      setTestResult({
        tested: true,
        success: false,
        message: e?.message || 'কানেকশন টেস্ট ব্যর্থ হয়েছে',
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = () => {
    const clean = inputUrl.trim();
    if (clean) {
      setCustomApiUrl(clean);
    } else {
      clearCustomApiUrl();
    }
    clearInputUrlDraft();
    if (onSaved) {
      onSaved(clean);
    }
    onClose();
  };

  const handleReset = () => {
    clearCustomApiUrl();
    clearInputUrlDraft('');
    setTestResult(null);
  };

  const setPreset = (presetUrl: string) => {
    setInputUrl(presetUrl);
    setTestResult(null);
  };

  return (
    <AdaptiveModalPortal isOpen={isOpen} onClose={onClose} baseZIndex={90} backdropClassName="bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-md max-h-full bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-5 text-slate-200 animate-in fade-in duration-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">API সার্ভার সংযোগ সেটিংস</h3>
              <p className="text-xs text-slate-400">Android APK ও ব্যাকএন্ড সংযোগ ব্যবস্থাপনা</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              ব্যাকএন্ড সার্ভার URL
            </label>
            <input
              type="text"
              value={inputUrl}
              onChange={(e) => setInputUrl(e.target.value)}
              placeholder="https://api.hasiblearn.com অথবা http://192.168.x.x:3000"
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-cyan-300 focus:outline-none focus:border-cyan-500 font-mono"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              ফোন ও পিসি একই Wi-Fi তে থাকলে পিসির IP দিন (যেমন: <code className="text-cyan-400">http://192.168.1.100:3000</code>)
            </p>
          </div>

          {/* Quick presets */}
          <div>
            <span className="text-[11px] font-semibold text-slate-400 block mb-1.5">দ্রুত প্রিসেট:</span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setPreset('http://10.0.2.2:3000')}
                className="px-2.5 py-1.5 bg-slate-800/80 hover:bg-slate-800 border border-slate-700 rounded-lg text-left truncate text-slate-300 transition-colors"
                title="Android Emulator"
              >
                Emulator (10.0.2.2)
              </button>
              <button
                type="button"
                onClick={() => setPreset('http://localhost:3000')}
                className="px-2.5 py-1.5 bg-slate-800/80 hover:bg-slate-800 border border-slate-700 rounded-lg text-left truncate text-slate-300 transition-colors"
                title="USB adb reverse"
              >
                USB adb (localhost:3000)
              </button>
            </div>
          </div>

          {/* Test connection result */}
          {testResult && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                testResult.success
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}
            >
              {testResult.success ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <p className="font-semibold">{testResult.message}</p>
                {testResult.latencyMs !== undefined && (
                  <p className="text-[11px] opacity-80">রেসপন্স সময়: {testResult.latencyMs}ms</p>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-800 gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTest}
              disabled={isTesting}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-cyan-300 rounded-xl border border-slate-700 disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
              <span>{isTesting ? 'পরীক্ষা হচ্ছে...' : 'টেস্ট করুন'}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-2.5 py-2 text-xs text-slate-400 hover:text-slate-200 transition-colors"
            >
              রিসেট
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 rounded-xl transition-colors"
            >
              বাতিল
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-xs font-bold text-white rounded-xl shadow-lg shadow-cyan-600/20 transition-all"
            >
              সংরক্ষণ করুন
            </button>
          </div>
        </div>
      </div>
    </AdaptiveModalPortal>
  );
};
