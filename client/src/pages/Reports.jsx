import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import ScoreBadge from '../components/ScoreBadge.jsx';

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.reports().then(setReports).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center text-slate-400 py-16">جاري التحميل...</div>;

  if (reports.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-400">
        لا توجد تقارير بعد. يولّد سير العمل المجدول في n8n تقريرا أسبوعيا تلقائيا.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-slate-800">تقارير جودة المبيعات الدورية</h2>
      {reports.map((r) => (
        <div key={r._id} className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-bold text-slate-800">{r.title}</div>
              <div className="text-xs text-slate-400 mt-1">
                {new Date(r.createdAt).toLocaleDateString('ar-EG', { dateStyle: 'long' })}
                {r.source === 'n8n-schedule' && <span className="mr-2 text-sky-600 font-medium">· ولّده n8n تلقائيا</span>}
              </div>
            </div>
            <ScoreBadge score={r.overallAvg} grade="المتوسط العام" />
          </div>
          <p className="text-sm text-slate-600 mt-3">{r.summary}</p>

          {r.employees?.length > 0 && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-right text-xs text-slate-400 border-b border-slate-100">
                    <th className="py-2 font-medium">الموظف</th>
                    <th className="font-medium">محادثات</th>
                    <th className="font-medium">المتوسط</th>
                    <th className="font-medium">التقدير</th>
                    <th className="font-medium">أضعف معيار</th>
                  </tr>
                </thead>
                <tbody>
                  {r.employees.map((e) => (
                    <tr key={e.name} className="border-b border-slate-50 text-center">
                      <td className="py-2 text-right font-medium text-slate-700">{e.name}</td>
                      <td className="text-slate-500">{e.conversations}</td>
                      <td className="font-bold text-slate-800">{e.avgScore}</td>
                      <td><span className={`text-xs px-2 py-0.5 rounded-full ${e.avgScore >= 75 ? 'bg-emerald-100 text-emerald-700' : e.avgScore >= 60 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>{e.grade}</span></td>
                      <td className="text-xs text-slate-500">{e.weakestCriterion || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {r.topIssues?.length > 0 && (
            <div className="mt-4">
              <div className="text-xs font-semibold text-slate-500 mb-1">أكثر المشاكل تكرارا</div>
              <div className="flex flex-wrap gap-2">
                {r.topIssues.map((i) => <span key={i} className="text-xs bg-red-50 text-red-600 px-2 py-1 rounded-full">{i}</span>)}
              </div>
            </div>
          )}
          {r.recommendations?.length > 0 && (
            <div className="mt-3">
              <div className="text-xs font-semibold text-slate-500 mb-1">التوصيات</div>
              <ul className="list-disc pr-5 text-sm text-slate-600 space-y-0.5">
                {r.recommendations.map((rec) => <li key={rec}>{rec}</li>)}
              </ul>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
