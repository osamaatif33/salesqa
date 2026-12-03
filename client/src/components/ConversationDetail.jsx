import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import ScoreBadge from './ScoreBadge.jsx';

export default function ConversationDetail({ id, onBack }) {
  const [conv, setConv] = useState(null);

  useEffect(() => {
    api.conversation(id).then(setConv).catch(() => {});
  }, [id]);

  if (!conv) return <div className="text-center text-slate-400 py-16">جاري التحميل...</div>;
  const ev = conv.evaluation;

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="text-sm text-sky-600 hover:underline">→ عودة للمحادثات</button>

      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <div className="font-bold text-slate-800">{conv.customerName}</div>
            <div className="text-xs text-slate-400">{conv.channel} · الموظف: {conv.employeeName || 'غير محدد'} · {new Date(conv.createdAt).toLocaleDateString('ar-EG')}</div>
          </div>
          {ev && <ScoreBadge score={ev.totalScore} grade={ev.grade} />}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4 items-start">
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
          <div className="text-sm font-semibold text-slate-500 mb-2">نص المحادثة</div>
          {conv.messages.map((m, i) => (
            <div key={i} className={`flex ${m.sender === 'agent' ? 'justify-start' : 'justify-end'}`}>
              <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${m.sender === 'agent' ? 'bg-sky-600 text-white rounded-tr-sm' : 'bg-slate-100 text-slate-700 rounded-tl-sm'}`}>
                <div>{m.text}</div>
                <div className={`text-[10px] mt-1 ${m.sender === 'agent' ? 'text-sky-200' : 'text-slate-400'}`}>
                  {m.sender === 'agent' ? conv.employeeName : conv.customerName} · {new Date(m.at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))}
        </div>

        {ev && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-sm font-semibold text-slate-500 mb-3">تقييم المعايير الستة</div>
              <div className="space-y-3">
                {ev.criteria.map((c) => (
                  <div key={c.key}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-700">{c.label}</span>
                      <span className="text-slate-500">{c.score}/{c.max}</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
                      <div className={`h-full rounded-full ${c.score >= c.max * 0.75 ? 'bg-emerald-500' : c.score >= c.max * 0.5 ? 'bg-amber-400' : 'bg-red-500'}`}
                        style={{ width: `${(c.score / c.max) * 100}%` }} />
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">{c.notes}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-sm font-semibold text-slate-500 mb-2">الملخص</div>
              <p className="text-sm text-slate-600">{ev.summary}</p>
              {ev.issues?.length > 0 && (
                <div className="mt-3">
                  <div className="text-xs font-semibold text-red-500 mb-1">نقاط تحتاج تحسين</div>
                  <ul className="list-disc pr-5 text-sm text-slate-600 space-y-0.5">{ev.issues.map((i) => <li key={i}>{i}</li>)}</ul>
                </div>
              )}
              {ev.recommendations?.length > 0 && (
                <div className="mt-3">
                  <div className="text-xs font-semibold text-emerald-600 mb-1">توصيات التدريب</div>
                  <ul className="list-disc pr-5 text-sm text-slate-600 space-y-0.5">{ev.recommendations.map((r) => <li key={r}>{r}</li>)}</ul>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
