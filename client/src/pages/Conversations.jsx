import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import ScoreBadge from '../components/ScoreBadge.jsx';
import ConversationDetail from '../components/ConversationDetail.jsx';

export default function Conversations() {
  const [convs, setConvs] = useState([]);
  const [selected, setSelected] = useState(() => new URLSearchParams(window.location.search).get('conv'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.conversations().then(setConvs).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (selected) url.searchParams.set('conv', selected); else url.searchParams.delete('conv');
    window.history.replaceState(null, '', url);
  }, [selected]);

  if (loading) return <div className="text-center text-slate-400 py-16">جاري التحميل...</div>;

  if (selected) {
    return <ConversationDetail id={selected} onBack={() => setSelected(null)} />;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-800">المحادثات الواردة وتقييماتها</h2>
        <span className="text-xs text-slate-400">تصل المحادثات من واتساب وماسنجر والموقع عبر Webhook → تقييم فوري</span>
      </div>
      {convs.map((c) => (
        <button key={c._id} onClick={() => setSelected(c._id)}
          className="w-full text-right bg-white rounded-xl border border-slate-200 p-4 hover:border-sky-300 hover:shadow-sm transition-all">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center font-bold shrink-0">
                {c.customerName?.[0] || 'ع'}
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-slate-800 truncate">{c.customerName}</div>
                <div className="text-xs text-slate-400">
                  {c.channel} · {c.employeeName || 'غير محدد'} · {c.messages?.length || 0} رسالة
                  {c.source === 'webhook' && <span className="mr-1 text-emerald-600 font-medium"> · واردة مباشرة</span>}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {c.evaluation?.alerted && <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">تنبيه</span>}
              {c.evaluation
                ? <ScoreBadge score={c.evaluation.totalScore} grade={c.evaluation.grade} />
                : <span className="text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded-full">بانتظار التقييم</span>}
            </div>
          </div>
          <div className="text-xs text-slate-500 mt-2 truncate">{c.messages?.[0]?.text}</div>
        </button>
      ))}
    </div>
  );
}
