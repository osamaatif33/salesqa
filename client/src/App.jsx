import React, { useEffect, useState } from 'react';
import { api } from './api.js';
import Conversations from './pages/Conversations.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Reports from './pages/Reports.jsx';

const TABS = [
  { key: 'conversations', label: 'المحادثات والتقييمات' },
  { key: 'leaderboard', label: 'أداء الموظفين' },
  { key: 'reports', label: 'التقارير' },
];

export default function App() {
  const [tab, setTab] = useState(() => new URLSearchParams(window.location.search).get('tab') || 'conversations');
  const [stats, setStats] = useState({ convs: 0, avg: 0, alerts: 0 });

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    window.history.replaceState(null, '', url);
  }, [tab]);

  useEffect(() => {
    Promise.all([api.conversations(), api.alerts()]).then(([convs, alerts]) => {
      const evaluated = convs.filter((c) => c.evaluation);
      const avg = evaluated.length
        ? Math.round(evaluated.reduce((a, c) => a + c.evaluation.totalScore, 0) / evaluated.length)
        : 0;
      setStats({ convs: convs.length, avg, alerts: alerts.length });
    }).catch(() => {});
  }, [tab]);

  return (
    <div className="min-h-screen">
      <header className="bg-gradient-to-l from-sky-700 to-indigo-800 text-white">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center text-2xl">📊</div>
            <div>
              <h1 className="text-2xl font-bold">SalesQA</h1>
              <p className="text-sky-100 text-sm">تقييم جودة محادثات المبيعات تلقائيا عبر n8n والذكاء الاصطناعي</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 mt-6 max-w-xl">
            <div className="bg-white/10 rounded-xl p-3 text-center">
              <div className="text-2xl font-bold">{stats.convs}</div>
              <div className="text-xs text-sky-100">محادثة مقيّمة</div>
            </div>
            <div className="bg-white/10 rounded-xl p-3 text-center">
              <div className="text-2xl font-bold">{stats.avg}<span className="text-sm">/100</span></div>
              <div className="text-xs text-sky-100">متوسط الجودة</div>
            </div>
            <div className="bg-white/10 rounded-xl p-3 text-center">
              <div className="text-2xl font-bold">{stats.alerts}</div>
              <div className="text-xs text-sky-100">تنبيه أداء منخفض</div>
            </div>
          </div>
        </div>
      </header>

      <nav className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 flex gap-1">
          {TABS.map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${tab === t.key ? 'border-sky-600 text-sky-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {tab === 'conversations' && <Conversations />}
        {tab === 'leaderboard' && <Leaderboard />}
        {tab === 'reports' && <Reports />}
      </main>

      <footer className="text-center text-xs text-slate-400 py-6">
        نموذج عملي (Demo) — خطوط n8n الأربعة + لوحة متابعة مباشرة. بيانات تجريبية تُعاد تهيئتها عند إعادة التشغيل.
      </footer>
    </div>
  );
}
