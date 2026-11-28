import React, { useState, useEffect } from 'react';
import {
  Award,
  Search,
  Plus,
  ShieldCheck,
  XCircle,
  RotateCcw,
  User,
  Hash,
  Calendar,
  Eye,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';
import { Certificate, CertificateType, UserProfile } from '../../types';
import { certificateService } from '../../services/certificateService';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { AutoPositionSelect } from '../common/AutoPositionSelect';

interface AdminCertificatesTabProps {
  currentUser: UserProfile | null;
  onViewCertificate?: (code: string) => void;
}

export const AdminCertificatesTab: React.FC<AdminCertificatesTabProps> = ({
  currentUser,
  onViewCertificate,
}) => {
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [revokeModalCert, setRevokeModalCert] = useState<Certificate | null>(null);
  const [revokeReason, setRevokeReason] = useState('');

  // New Issue Form State
  const [studentName, setStudentName] = useState('');
  const [studentRoll, setStudentRoll] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [certType, setCertType] = useState<CertificateType>('course_completion');
  const [grade, setGrade] = useState('A+');
  const [scorePercentage, setScorePercentage] = useState<number>(95);

  const loadData = () => {
    setCertificates(certificateService.getAllCertificates());
  };

  useEffect(() => {
    loadData();
    const unsub = certificateService.subscribe(loadData);
    return unsub;
  }, []);

  const handleIssueSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !studentRoll.trim() || !titleBn.trim()) {
      alert('শিক্ষার্থীর নাম, রোল নম্বর এবং সনদের শিরোনাম আবশ্যক।');
      return;
    }

    certificateService.issueCertificate({
      userId: `usr_manual_${Date.now()}`,
      studentName: studentName.trim(),
      studentRollNumber: studentRoll.trim().toUpperCase(),
      type: certType,
      titleBn: titleBn.trim(),
      grade,
      scorePercentage: Number(scorePercentage) || 100,
      adminId: currentUser?.id || 'admin_hl',
    });

    // Reset Form
    setStudentName('');
    setStudentRoll('');
    setTitleBn('');
    setShowIssueModal(false);
  };

  const handleConfirmRevoke = () => {
    if (!revokeModalCert) return;
    if (!revokeReason.trim()) {
      alert('বাতিলের কারণ উল্লেখ করুন');
      return;
    }
    certificateService.revokeCertificate(revokeModalCert.id, revokeReason.trim());
    setRevokeModalCert(null);
    setRevokeReason('');
  };

  const filteredCerts = certificates.filter((c) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      c.certificateNumber.toLowerCase().includes(q) ||
      c.studentName.toLowerCase().includes(q) ||
      c.studentRollNumber.toLowerCase().includes(q) ||
      c.titleBn.toLowerCase().includes(q);

    const matchesType = filterType === 'all' || c.type === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner & Stats */}
      <div className="bg-gradient-to-r from-amber-600 via-amber-700 to-yellow-700 rounded-3xl p-6 text-white shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-2 bg-white/10 rounded-xl backdrop-blur-md">
                <Award className="w-5 h-5 text-amber-200" />
              </span>
              <h2 className="text-xl font-black font-bangla">সনদপত্র (Certificates) ব্যবস্থাপনা</h2>
            </div>
            <p className="text-xs text-amber-100/90 font-medium max-w-xl">
              কোর্স ও পরীক্ষা সমাপ্তকারী শিক্ষার্থীদের অফিসিয়াল সার্টিফিকেট ইস্যু, বাতিল, সংরক্ষণ এবং স্থায়ী রোল নম্বরের সাথে অনলাইন ভেরিফিকেশন পরিচালনা করুন।
            </p>
          </div>

          <button
            onClick={() => setShowIssueModal(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-white text-amber-900 hover:bg-amber-50 rounded-2xl font-black text-xs sm:text-sm shadow-md transition-all active:scale-95 cursor-pointer shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন সনদপত্র ইস্যু করুন</span>
          </button>
        </div>

        {/* Counters */}
        <div className="grid grid-cols-3 gap-3 pt-2">
          <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-xs">
            <span className="text-[10px] text-amber-200 font-bold">মোট ইস্যুকৃত সনদ</span>
            <div className="text-xl font-black">{certificates.length}</div>
          </div>
          <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-xs">
            <span className="text-[10px] text-emerald-300 font-bold">সক্রিয় / ভেরিফাইড</span>
            <div className="text-xl font-black">
              {certificates.filter((c) => c.status === 'valid').length}
            </div>
          </div>
          <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-xs">
            <span className="text-[10px] text-rose-300 font-bold">বাতিলকৃত (Revoked)</span>
            <div className="text-xl font-black">
              {certificates.filter((c) => c.status === 'revoked').length}
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="রোল নম্বর, শিক্ষার্থীর নাম বা সনদ নম্বর দিয়ে খুঁজুন..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:border-amber-500 font-bangla"
          />
        </div>

        <div className="sm:w-48 shrink-0">
          <AutoPositionSelect
            value={filterType}
            onChange={(val) => setFilterType(val)}
            options={[
              { value: 'all', label: 'সকল ধরন' },
              { value: 'course_completion', label: 'কোর্স সমাপ্তি' },
              { value: 'exam_achievement', label: 'পরীক্ষায় সাফল্য' },
              { value: 'merit_award', label: 'মেধা স্বীকৃতি' },
            ]}
            className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:border-amber-500"
            ariaLabel="সনদের ধরন ফিল্টার"
          />
        </div>
      </div>

      {/* Certificates Table / Cards */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold">
                <th className="p-3.5 pl-5">সনদ নম্বর ও কোড</th>
                <th className="p-3.5">শিক্ষার্থী ও স্থায়ী রোল</th>
                <th className="p-3.5">কোর্স / পরীক্ষার নাম</th>
                <th className="p-3.5">গ্রেড</th>
                <th className="p-3.5">ইস্যুর তারিখ</th>
                <th className="p-3.5">স্ট্যাটাস</th>
                <th className="p-3.5 pr-5 text-right">কার্যক্রম</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCerts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400 font-medium">
                    কোনো সনদপত্র পাওয়া যায়নি।
                  </td>
                </tr>
              ) : (
                filteredCerts.map((cert) => (
                  <tr key={cert.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-3.5 pl-5">
                      <div className="font-mono font-bold text-slate-900">
                        {cert.certificateNumber}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">
                        কোড: {cert.verificationCode}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-bold text-slate-800">{cert.studentName}</div>
                      <div className="font-mono text-[11px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md inline-block mt-0.5">
                        {cert.studentRollNumber}
                      </div>
                    </td>
                    <td className="p-3.5 max-w-xs">
                      <div className="font-bold text-slate-700 truncate">{cert.titleBn}</div>
                      <div className="text-[10px] text-slate-400 capitalize">
                        {cert.type.replace('_', ' ')}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 bg-amber-50 text-amber-700 font-bold rounded-md">
                        {cert.grade || 'A+'} ({cert.scorePercentage}%)
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-500">
                      {new Date(cert.issueDate).toLocaleDateString('bn-BD')}
                    </td>
                    <td className="p-3.5">
                      {cert.status === 'valid' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle className="w-3 h-3 text-emerald-600" />
                          <span>ভেরিফাইড</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200">
                          <XCircle className="w-3 h-3 text-rose-600" />
                          <span>বাতিলকৃত</span>
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 pr-5 text-right space-x-1">
                      {onViewCertificate && (
                        <button
                          onClick={() => onViewCertificate(cert.certificateNumber)}
                          className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors cursor-pointer"
                          title="সনদপত্র প্রিভিউ দেখুন"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      )}

                      {cert.status === 'valid' ? (
                        <button
                          onClick={() => setRevokeModalCert(cert)}
                          className="p-1.5 hover:bg-rose-50 text-rose-600 rounded-lg transition-colors cursor-pointer"
                          title="সনদপত্র বাতিল করুন"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          onClick={() => certificateService.reinstateCertificate(cert.id)}
                          className="p-1.5 hover:bg-emerald-50 text-emerald-600 rounded-lg transition-colors cursor-pointer"
                          title="পুনর্বহাল করুন"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Issue Certificate Modal */}
      <AdaptiveModalPortal
        isOpen={showIssueModal}
        onClose={() => setShowIssueModal(false)}
        baseZIndex={70}
        bottomSheetOnMobile
        backdropClassName="bg-slate-950/60 backdrop-blur-xs"
      >
        <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-full overflow-y-auto overscroll-contain animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900 font-bangla flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-500" />
                <span>নতুন সনদপত্র ইস্যু ফর্ম</span>
              </h3>
              <button
                onClick={() => setShowIssueModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleIssueSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">শিক্ষার্থীর পূর্ণ নাম *</label>
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="যেমন: হাসিবুল হাসান"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">স্থায়ী রোল নম্বর *</label>
                <input
                  type="text"
                  required
                  value={studentRoll}
                  onChange={(e) => setStudentRoll(e.target.value)}
                  placeholder="যেমন: HL-100002"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono focus:outline-none focus:border-amber-500 uppercase"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">সনদের শিরোনাম *</label>
                <input
                  type="text"
                  required
                  value={titleBn}
                  onChange={(e) => setTitleBn(e.target.value)}
                  placeholder="যেমন: বিসিএস প্রিলিমিনারি পূর্ণাঙ্গ প্রস্তুতি কোর্স"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">ধরন</label>
                  <AutoPositionSelect
                    value={certType}
                    onChange={(val) => setCertType(val as CertificateType)}
                    options={[
                      { value: 'course_completion', label: 'কোর্স সমাপ্তি' },
                      { value: 'exam_achievement', label: 'পরীক্ষায় সাফল্য' },
                      { value: 'merit_award', label: 'মেধা স্বীকৃতি' },
                    ]}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:border-amber-500"
                    ariaLabel="সনদের ধরন"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">গ্রেড / ফলাফল</label>
                  <input
                    type="text"
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    placeholder="যেমন: A+ (৯৫%)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowIssueModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black shadow-md transition-all cursor-pointer"
                >
                  ইস্যু নিশ্চিত করুন
                </button>
              </div>
            </form>
          </div>
      </AdaptiveModalPortal>

      {/* Revoke Modal */}
      <AdaptiveModalPortal
        isOpen={Boolean(revokeModalCert)}
        onClose={() => setRevokeModalCert(null)}
        baseZIndex={70}
        backdropClassName="bg-slate-950/60 backdrop-blur-xs"
      >
        {revokeModalCert && (
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-full overflow-y-auto overscroll-contain animate-in fade-in zoom-in-95">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-black text-slate-900">সনদপত্র বাতিল করতে চান?</h3>
              <p className="text-xs text-slate-500">
                আইডি: <strong className="font-mono">{revokeModalCert.certificateNumber}</strong> ({revokeModalCert.studentName})
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">বাতিলের কারণ লিখুন *</label>
              <textarea
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                placeholder="যেমন: অনৈতিক উপায় অবলম্বন বা ভুল তথ্যের কারণে বাতিল করা হল"
                className="w-full p-3 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-rose-500 h-20"
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setRevokeModalCert(null)}
                className="flex-1 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50"
              >
                না, ফিরে যান
              </button>
              <button
                onClick={handleConfirmRevoke}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-sm"
              >
                হ্যাঁ, বাতিল করুন
              </button>
            </div>
          </div>
        )}
      </AdaptiveModalPortal>
    </div>
  );
};
