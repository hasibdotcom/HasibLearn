import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  Printer,
  RefreshCw,
  Calendar,
} from 'lucide-react';
import { adminService } from '../../services/adminService';

export const AdminAnalyticsReportsTab: React.FC = () => {
  const [range, setRange] = useState<'today' | '7d' | '30d' | 'this_month' | 'prev_month' | 'custom'>('30d');
  const [customFrom, setCustomFrom] = useState(() => new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10));
  const [customTo, setCustomTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeReportTab, setActiveReportTab] = useState<'exams' | 'subjects' | 'registrations' | 'activity'>('exams');

  const loadReport = async () => {
    setLoading(true);
    try {
      const data = await adminService.fetchAnalyticsReport(
        range,
        range === 'custom' ? customFrom : undefined,
        range === 'custom' ? customTo : undefined
      );
      setReport(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [range, customFrom, customTo]);

  const exportFile = (fmt: 'csv' | 'xlsx') => {
    if (!report) return;
    const wb = XLSX.utils.book_new();
    const examsSheet = XLSX.utils.json_to_sheet(report.examStats || []);
    const subSheet = XLSX.utils.json_to_sheet(report.subjectStats || []);
    const regSheet = XLSX.utils.json_to_sheet(report.registrationsByDay || []);
    XLSX.utils.book_append_sheet(wb, examsSheet, 'ExamStats');
    XLSX.utils.book_append_sheet(wb, subSheet, 'SubjectPerformance');
    XLSX.utils.book_append_sheet(wb, regSheet, 'Registrations');
    XLSX.writeFile(wb, `hasiblearn-analytics-${range}-${new Date().toISOString().slice(0, 10)}.${fmt}`);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-600" />
            <span>রিপোর্ট ও এনালিটিক্স সেন্টার</span>
          </h2>
          <p className="text-xs text-slate-500">
            দৈনিক/মাসিক নিবন্ধন, অধ্যয়ন অগ্রগতি, পরীক্ষা ও বিষয়ভিত্তিক রিপোর্ট এবং CSV/Excel/PDF এক্সপোর্ট।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={() => exportFile('csv')}
            className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportFile('xlsx')}
            className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Excel (.xlsx)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Date Range */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <div className="flex flex-wrap items-center gap-1.5">
          <Calendar className="w-4 h-4 text-slate-400 mr-1" />
          {(
            [
              { id: 'today', label: 'Today' },
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: 'this_month', label: 'This Month' },
              { id: 'prev_month', label: 'Previous Month' },
              { id: 'custom', label: 'Custom' },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                range === r.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <button type="button" onClick={loadReport} className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 cursor-pointer">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {range === 'custom' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 flex flex-wrap items-center gap-3 text-xs">
          <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
          <span>থেকে</span>
          <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
        </div>
      )}

      {/* Overview Totals */}
      {report?.totals && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 tabular-nums">
          <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
            <span className="text-[10px] text-slate-500 block">মোট শিক্ষার্থী</span>
            <span className="text-lg font-bold">{report.totals.totalStudents}</span>
          </div>
          <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
            <span className="text-[10px] text-slate-500 block">পিরিয়ডে নিবন্ধন</span>
            <span className="text-lg font-bold text-indigo-600">{report.totals.newStudentsInPeriod}</span>
          </div>
          <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
            <span className="text-[10px] text-slate-500 block">মোট পরীক্ষা</span>
            <span className="text-lg font-bold">{report.totals.totalExams}</span>
          </div>
          <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
            <span className="text-[10px] text-slate-500 block">পিরিয়ডে সাবমিশন</span>
            <span className="text-lg font-bold text-emerald-600">{report.totals.submissionsInPeriod}</span>
          </div>
          <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
            <span className="text-[10px] text-slate-500 block">স্টাডি ট্র্যাকার সক্রিয়</span>
            <span className="text-lg font-bold text-amber-600">{report.totals.activeStudyLearners}</span>
          </div>
          <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
            <span className="text-[10px] text-slate-500 block">মোট নোট/শিট</span>
            <span className="text-lg font-bold">{report.totals.totalNotes}</span>
          </div>
        </div>
      )}

      {/* Report Sub-Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'exams', label: 'পরীক্ষা পরিসংখ্যান' },
            { id: 'subjects', label: 'বিষয়ভিত্তিক পারফরম্যান্স' },
            { id: 'registrations', label: 'নিবন্ধন রিপোর্ট' },
            { id: 'activity', label: 'অ্যাক্টিভিটি লগ' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveReportTab(t.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
              activeReportTab === t.id ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Report Data Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          {activeReportTab === 'exams' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">পরীক্ষার নাম</th>
                  <th className="py-3 px-3">বিষয়</th>
                  <th className="py-3 px-3">অংশগ্রহণকারী</th>
                  <th className="py-3 px-3">গড় স্কোর</th>
                  <th className="py-3 px-3">সর্বোচ্চ</th>
                  <th className="py-3 px-4 text-right">পাস রেট</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {(report?.examStats || []).length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-slate-400">কোনো পরীক্ষার রিপোর্ট নেই।</td></tr>
                ) : (
                  report.examStats.map((e: any) => (
                    <tr key={e.examId}>
                      <td className="py-3 px-4 font-bold">{e.titleBn}</td>
                      <td className="py-3 px-3">{e.subjectNameBn}</td>
                      <td className="py-3 px-3">{e.participants}</td>
                      <td className="py-3 px-3">{e.avgScore}</td>
                      <td className="py-3 px-3">{e.highestScore}</td>
                      <td className="py-3 px-4 text-right font-bold text-emerald-600">{e.passRate}%</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeReportTab === 'subjects' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">বিষয়</th>
                  <th className="py-3 px-3">মোট প্রচেষ্টা</th>
                  <th className="py-3 px-4 text-right">গড় নির্ভুলতা</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {(report?.subjectStats || []).length === 0 ? (
                  <tr><td colSpan={3} className="py-8 text-center text-slate-400">কোনো বিষয়ভিত্তিক ডেটা নেই।</td></tr>
                ) : (
                  report.subjectStats.map((s: any) => (
                    <tr key={s.subjectNameBn}>
                      <td className="py-3 px-4 font-bold">{s.subjectNameBn}</td>
                      <td className="py-3 px-3">{s.attempts}</td>
                      <td className="py-3 px-4 text-right font-bold text-indigo-600">{s.avgAccuracy}%</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeReportTab === 'registrations' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">তারিখ</th>
                  <th className="py-3 px-4 text-right">নতুন শিক্ষার্থী</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {(report?.registrationsByDay || []).length === 0 ? (
                  <tr><td colSpan={2} className="py-8 text-center text-slate-400">নির্বাচিত সময়ে কোনো নিবন্ধন নেই।</td></tr>
                ) : (
                  report.registrationsByDay.map((r: any) => (
                    <tr key={r.date}>
                      <td className="py-3 px-4 font-bold">{r.date}</td>
                      <td className="py-3 px-4 text-right font-bold text-indigo-600">{r.count} জন</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeReportTab === 'activity' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">কার্যক্রম</th>
                  <th className="py-3 px-3">পরিচালনাকারী</th>
                  <th className="py-3 px-4 text-right">সময়</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(report?.recentActivities || []).length === 0 ? (
                  <tr><td colSpan={3} className="py-8 text-center text-slate-400">কোনো অ্যাক্টিভিটি পাওয়া যায়নি।</td></tr>
                ) : (
                  report.recentActivities.map((a: any) => (
                    <tr key={a.id}>
                      <td className="py-3 px-4 font-semibold">{a.detailsBn}</td>
                      <td className="py-3 px-3">{a.actorName || a.actorEmail || 'Admin'}</td>
                      <td className="py-3 px-4 text-right text-slate-500">
                        {a.timestamp ? new Date(a.timestamp).toLocaleString('bn-BD') : ''}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
