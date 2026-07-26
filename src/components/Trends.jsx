import React, { useState, useMemo } from 'react';

export default function Trends({ state }) {
  const [granularity, setGranularity] = useState('monthly'); // weekly | monthly | yearly
  const [viewMode, setViewMode] = useState('graph'); // graph | bars
  const [selectedCaptionIndex, setSelectedCaptionIndex] = useState(null);

  const inr = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN');

  const isoWeekStart = (d) => {
    const date = new Date(d);
    const day = (date.getDay() + 6) % 7;
    date.setDate(date.getDate() - day);
    date.setHours(0, 0, 0, 0);
    return date;
  };

  const periodInfo = (dateStr, gran) => {
    const d = new Date(dateStr + 'T00:00:00');
    if (gran === 'weekly') {
      const start = isoWeekStart(d);
      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      const key = start.toISOString().slice(0, 10);
      const label =
        start.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) +
        ' to ' +
        end.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      return { key, label };
    }
    if (gran === 'yearly') {
      const key = String(d.getFullYear());
      return { key, label: key };
    }
    const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    const label = d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
    return { key, label };
  };

  const { buckets, shownKeys } = useMemo(() => {
    const b = {};
    (state?.transactions || []).forEach((t) => {
      const { key, label } = periodInfo(t.date, granularity);
      if (!b[key]) b[key] = { label, income: 0, expense: 0, saved: 0 };
      if (t.type === 'income') b[key].income += t.amount;
      else if (t.type === 'expense') b[key].expense += t.amount;
      else if (t.type === 'goal') b[key].saved += t.amount;
    });

    const limit = granularity === 'weekly' ? 8 : granularity === 'monthly' ? 6 : 5;
    const sorted = Object.keys(b).sort();
    return { buckets: b, shownKeys: sorted.slice(-limit) };
  }, [state, granularity]);

  const chartData = useMemo(() => shownKeys.map((k) => buckets[k]), [shownKeys, buckets]);

  const maxVal = useMemo(
    () => Math.max(1, ...chartData.map((d) => Math.max(d.income, d.expense, d.saved))),
    [chartData]
  );

  const n = chartData.length;
  const W = 320, H = 178, padTop = 14, padBottom = 26, padX = 8;
  const chartW = W - padX * 2;
  const chartH = H - padTop - padBottom;
  const xFor = (i) => (n === 1 ? padX + chartW / 2 : padX + i * (chartW / (n - 1)));
  const yFor = (v) => padTop + (1 - v / maxVal) * chartH;
  const COLORS = { income: '#2F6F4E', expense: '#AB4A34', saved: '#A9812B' };

  const pathFor = (key) =>
    chartData
      .map((d, i) => (i === 0 ? 'M' : 'L') + xFor(i).toFixed(1) + ',' + yFor(d[key]).toFixed(1))
      .join(' ');

  const activeIndex = selectedCaptionIndex !== null && selectedCaptionIndex < n ? selectedCaptionIndex : n - 1;
  const activeData = chartData[activeIndex] || { label: '', income: 0, expense: 0, saved: 0 };
  const netAmount = activeData.income - activeData.expense - activeData.saved;

  return (
    <section class="tab active">
      <div class="card">
        <h2>Compare over time</h2>
        
        {/* Toggle Graph vs Bars */}
        <div class="toggle-row">
          <button
            type="button"
            class={viewMode === 'graph' ? 'active' : ''}
            onClick={() => setViewMode('graph')}
          >
            Graph
          </button>
          <button
            type="button"
            class={viewMode === 'bars' ? 'active' : ''}
            onClick={() => setViewMode('bars')}
          >
            Bars
          </button>
        </div>

        {/* Toggle Granularity */}
        <div class="toggle-row">
          {['weekly', 'monthly', 'yearly'].map((g) => (
            <button
              key={g}
              type="button"
              class={granularity === g ? 'active' : ''}
              onClick={() => { setGranularity(g); setSelectedCaptionIndex(null); }}
            >
              {g.charAt(0).toUpperCase() + g.slice(1)}
            </button>
          ))}
        </div>

        {chartData.length === 0 ? (
          <div class="empty-note">Log a few transactions to see trends here.</div>
        ) : viewMode === 'graph' ? (
          <div style={{ marginTop: '14px' }}>
            <div class="tchart-legend">
              <div class="tchart-leg-item"><span class="dot" style={{ background: COLORS.income }}></span>Income</div>
              <div class="tchart-leg-item"><span class="dot" style={{ background: COLORS.expense }}></span>Spent</div>
              <div class="tchart-leg-item"><span class="dot" style={{ background: COLORS.saved }}></span>Saved</div>
            </div>

            <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ overflow: 'visible', display: 'block' }}>
              <line x1={padX} y1={padTop + chartH} x2={W - padX} y2={padTop + chartH} stroke="#C9B98A" strokeWidth="1" strokeDasharray="3,3" />
              <path d={pathFor('expense')} fill="none" stroke={COLORS.expense} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />
              <path d={pathFor('saved')} fill="none" stroke={COLORS.saved} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />
              <path d={pathFor('income')} fill="none" stroke={COLORS.income} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />

              {['expense', 'saved', 'income'].map((typeKey) =>
                chartData.map((d, i) => (
                  <circle
                    key={`${typeKey}-${i}`}
                    class="tchart-dot"
                    cx={xFor(i).toFixed(1)}
                    cy={yFor(d[typeKey]).toFixed(1)}
                    r="4"
                    fill={COLORS[typeKey]}
                    stroke="#EFE6C9"
                    strokeWidth="1.2"
                    style={{ cursor: 'pointer' }}
                    onClick={() => setSelectedCaptionIndex(i)}
                  />
                ))
              )}

              {chartData.map((d, i) => {
                const showEvery = n > 6 ? 2 : 1;
                if (i % showEvery === 0 || i === n - 1) {
                  return (
                    <text
                      key={i}
                      x={xFor(i).toFixed(1)}
                      y={H - 8}
                      fontSize="8.5"
                      textAnchor="middle"
                      fill="#7A7259"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {d.label}
                    </text>
                  );
                }
                return null;
              })}
            </svg>

            {/* Interactive Data Caption */}
            <div class="tchart-caption">
              <strong>{activeData.label}</strong> &nbsp; In {inr(activeData.income)} &nbsp; Out {inr(activeData.expense)} &nbsp; Saved {inr(activeData.saved)} &nbsp;
              <span style={{ color: netAmount < 0 ? '#AB4A34' : '#2F6F4E' }}>
                {netAmount < 0 ? '-' : ''}{inr(Math.abs(netAmount))} net
              </span>
            </div>
          </div>
        ) : (
          /* Bars View */
          <div style={{ marginTop: '14px' }}>
            {shownKeys.slice().reverse().map((k) => {
              const b = buckets[k];
              const net = b.income - b.expense - b.saved;
              return (
                <div key={k} class="timeline-period">
                  <div class="tp-head">
                    <div class="tp-label">{b.label}</div>
                    <div class="tp-net" style={{ color: net < 0 ? 'var(--expense)' : 'var(--ink)' }}>
                      {net < 0 ? '-' : ''}{inr(Math.abs(net))} net
                    </div>
                  </div>
                  <div class="tbar-row">
                    <div class="tbar-tag">In</div>
                    <div class="tbar-track"><div class="tbar-fill income" style={{ width: `${((b.income / maxVal) * 100).toFixed(1)}%` }}></div></div>
                    <div class="tbar-val">{inr(b.income)}</div>
                  </div>
                  <div class="tbar-row">
                    <div class="tbar-tag">Out</div>
                    <div class="tbar-track"><div class="tbar-fill expense" style={{ width: `${((b.expense / maxVal) * 100).toFixed(1)}%` }}></div></div>
                    <div class="tbar-val">{inr(b.expense)}</div>
                  </div>
                  <div class="tbar-row">
                    <div class="tbar-tag">Saved</div>
                    <div class="tbar-track"><div class="tbar-fill saved" style={{ width: `${((b.saved / maxVal) * 100).toFixed(1)}%` }}></div></div>
                    <div class="tbar-val">{inr(b.saved)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
