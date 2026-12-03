import React from 'react';

export default function ScoreBadge({ score, grade }) {
  const tone = score >= 85 ? 'bg-emerald-100 text-emerald-700' : score >= 75 ? 'bg-sky-100 text-sky-700' : score >= 60 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700';
  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${tone}`}>
      <span className="font-bold">{score}</span>
      <span className="text-xs">{grade}</span>
    </div>
  );
}
