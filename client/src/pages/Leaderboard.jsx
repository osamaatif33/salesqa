import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import ScoreBadge from '../components/ScoreBadge.jsx';

export default function Leaderboard() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.employees().then((d) => setEmployees([...d].sort((a, b) => (b.avgScore || 0) - (a.avgScore || 0))))
      .catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center text-slate-400 py-16">جاري التحميل...</div>;

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold text-slate-800">ترتيب الموظفين حسب جودة المحادثات</h2>
      {employees.map((e, i) => (
        <div key={e._id} className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 text-center text-lg font-bold text-slate-300">#{i + 1}</div>
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold" style={{ background: e.color }}>
                {e.name[0]}
              </div>
              <div>
                <div className="font-semibold text-slate-800">{e.name}</div>
                <div className="text-xs text-slate-400">{e.role} · {e.conversations} محادثة{e.alerts > 0 && <span className="text-red-500"> · {e.alerts} تنبيه</span>}</div>
              </div>
            </div>
            {e.avgScore !== null && <ScoreBadge score={e.avgScore} grade={e.avgScore >= 85 ? 'ممتاز' : e.avgScore >= 75 ? 'جيد جدا' : e.avgScore >= 60 ? 'جيد' : 'يحتاج تحسين'} />}
          </div>
          {e.avgScore !== null && (
            <div className="mt-3 h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className={`h-full rounded-full ${e.avgScore >= 75 ? 'bg-emerald-500' : e.avgScore >= 60 ? 'bg-amber-400' : 'bg-red-500'}`}
                style={{ width: `${e.avgScore}%` }} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
