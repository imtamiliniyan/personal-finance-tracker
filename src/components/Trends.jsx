import React, { useState, useMemo } from 'react';

// Desert Dusk base — first 10 categories get these exact earthy hex colours
const DESERT_DUSK_BASE = [
  '#A0522D', // rust red
  '#C8972B', // turmeric
  '#7A9E7E', // sage green
  '#C2A46A', // sand
  '#C47A5A', // adobe
  '#8B9B6A', // dried herb
  '#B09070', // warm taupe
  '#C8820A', // amber
  '#A0722A', // caramel
  '#5A8C7A', // muted teal
];

// Earthy hue stops (degrees) used when more than 10 categories exist.
// Covers warm reds/browns (15-45°), golds (48-58°), olive/sage (80-115°), muted teal (162°).
const EXTRA_HUE_STOPS = [22, 40, 55, 88, 108, 162, 30, 50, 72, 120, 175, 18];

// Returns a colour for slice index i.
// 0–9  → exact Desert Dusk hex values (no computation).
// 10+  → derived HSL colour from earthy hue stops, lightness shifts each full cycle
//         so colours stay distinct even with 30+ categories.
function getSliceColor(index) {
  if (index < DESERT_DUSK_BASE.length) return DESERT_DUSK_BASE[index];
  const extra = index - DESERT_DUSK_BASE.length;
  const hue = EXTRA_HUE_STOPS[extra % EXTRA_HUE_STOPS.length];
  const cycle = Math.floor(extra / EXTRA_HUE_STOPS.length);
  // Each cycle shifts lightness up by 9% and saturation down slightly
  // so the palette stays earthy and no two colours in the same cycle clash
  const lightness = 36 + (cycle % 3) * 9; // 36 → 45 → 54
  const saturation = 46 - (cycle % 2) * 9; // 46 → 37
  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}


// Compute SVG arc path for a donut slice
// cx, cy = center; r = outer radius; ri = inner (cutout) radius
// startAngle, endAngle in radians
function donutSlicePath(cx, cy, r, ri, startAngle, endAngle) {
  const cos = Math.cos, sin = Math.sin;
  const x1 = cx + r * cos(startAngle);
  const y1 = cy + r * sin(startAngle);
  const x2 = cx + r * cos(endAngle);
  const y2 = cy + r * sin(endAngle);
  const x3 = cx + ri * cos(endAngle);
  const y3 = cy + ri * sin(endAngle);
  const x4 = cx + ri * cos(startAngle);
  const y4 = cy + ri * sin(startAngle);
  const large = endAngle - startAngle > Math.PI ? 1 : 0;
  return [
    `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
    `A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    `L ${x3.toFixed(2)} ${y3.toFixed(2)}`,
    `A ${ri} ${ri} 0 ${large} 0 ${x4.toFixed(2)} ${y4.toFixed(2)}`,
    'Z'
  ].join(' ');
}

export default function Trends({ state, selectedMonth, onStepMonth }) {
  const [granularity, setGranularity] = useState('monthly'); // weekly | monthly | yearly
  const [viewMode, setViewMode] = useState('graph'); // graph | bars | category
  const [selectedCaptionIndex, setSelectedCaptionIndex] = useState(null);
  const [highlightedCategory, setHighlightedCategory] = useState(null);

  const inr = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN');

  const monthLabel = selectedMonth
    ? new Date(selectedMonth + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
    : '';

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

  // --- Category donut data ---
  // Uses selected month or year if custom selected, or last 8 weeks for weekly
  const categoryData = useMemo(() => {
    const catTotals = {};
    const txs = state?.transactions || [];

    txs.forEach((t) => {
      if (t.type !== 'expense') return;

      if (granularity === 'weekly') {
        const limit = 8;
        const sorted = Object.keys(buckets).sort();
        const windowKeys = new Set(sorted.slice(-limit));
        const { key } = periodInfo(t.date, 'weekly');
        if (!windowKeys.has(key)) return;
        catTotals[t.category] = (catTotals[t.category] || 0) + (t.amount || 0);
      } else if (granularity === 'monthly') {
        if ((t.date || '').slice(0, 7) !== selectedMonth) return;
        catTotals[t.category] = (catTotals[t.category] || 0) + (t.amount || 0);
      } else if (granularity === 'yearly') {
        const selectedYear = selectedMonth.slice(0, 4);
        if ((t.date || '').slice(0, 4) !== selectedYear) return;
        catTotals[t.category] = (catTotals[t.category] || 0) + (t.amount || 0);
      }
    });

    const entries = Object.entries(catTotals)
      .map(([category, total]) => ({ category, total }))
      .filter((e) => e.total > 0)
      .sort((a, b) => b.total - a.total);

    const grandTotal = entries.reduce((s, e) => s + e.total, 0);
    return { entries, grandTotal };
  }, [state, granularity, buckets, selectedMonth]);

  // --- SVG donut chart ---
  const donutSvg = useMemo(() => {
    const { entries, grandTotal } = categoryData;
    if (entries.length === 0 || grandTotal === 0) return null;

    const cx = 120, cy = 120, r = 100, ri = 58;
    const GAP_DEG = 1.5;
    const GAP_RAD = (GAP_DEG * Math.PI) / 180;
    // Label sits at 78% of the way from center to outer edge (between ring & cutout)
    const labelR = ri + (r - ri) * 0.52;
    const slices = [];
    let startAngle = -Math.PI / 2;

    entries.forEach((entry, i) => {
      const sliceAngle = (entry.total / grandTotal) * (2 * Math.PI) - GAP_RAD;
      const endAngle = startAngle + sliceAngle;
      const midAngle = startAngle + sliceAngle / 2;
      const pct = Math.round((entry.total / grandTotal) * 100);
      slices.push({
        path: donutSlicePath(cx, cy, r, ri, startAngle, endAngle),
        color: getSliceColor(i),
        category: entry.category,
        total: entry.total,
        pct,
        // Position for the % label — only render if slice is big enough
        labelX: cx + labelR * Math.cos(midAngle),
        labelY: cy + labelR * Math.sin(midAngle),
        showLabel: pct >= 5
      });
      startAngle = endAngle + GAP_RAD;
    });

    return { slices, cx, cy };
  }, [categoryData]);

  const n = chartData.length;
  const W = 320, H = 178, padTop = 14, padBottom = 26, padX = 8;
  const chartW = W - padX * 2;
  const chartH = H - padTop - padBottom;
  const xFor = (i) => (n === 1 ? padX + chartW / 2 : padX + i * (chartW / (n - 1)));
  const yFor = (v) => padTop + (1 - v / maxVal) * chartH;
  const COLORS = { income: 'var(--income)', expense: 'var(--expense)', saved: 'var(--brass)' };

  const pathFor = (key) =>
    chartData
      .map((d, i) => (i === 0 ? 'M' : 'L') + xFor(i).toFixed(1) + ',' + yFor(d[key]).toFixed(1))
      .join(' ');

  const activeIndex = selectedCaptionIndex !== null && selectedCaptionIndex < n ? selectedCaptionIndex : n - 1;
  const activeData = chartData[activeIndex] || { label: '', income: 0, expense: 0, saved: 0 };
  const netAmount = activeData.income - activeData.expense - activeData.saved;

  const granularityLabel = granularity === 'weekly' ? 'last 8 weeks' : granularity === 'monthly' ? 'last 6 months' : 'last 5 years';

  return (
    <section>
      <div class="card">
        <h2>Compare over time</h2>

        {/* Toggle Graph / Bars / Category */}
        <div class="toggle-row">
          <button type="button" class={viewMode === 'graph' ? 'active' : ''} onClick={() => setViewMode('graph')}>Graph</button>
          <button type="button" class={viewMode === 'bars' ? 'active' : ''} onClick={() => setViewMode('bars')}>Bars</button>
          <button type="button" class={viewMode === 'category' ? 'active' : ''} onClick={() => { setViewMode('category'); setHighlightedCategory(null); }}>By Category</button>
        </div>

        {/* Toggle Granularity */}
        <div class="toggle-row">
          {['weekly', 'monthly', 'yearly'].map((g) => (
            <button
              key={g}
              type="button"
              class={granularity === g ? 'active' : ''}
              onClick={() => { setGranularity(g); setSelectedCaptionIndex(null); setHighlightedCategory(null); }}
            >
              {g.charAt(0).toUpperCase() + g.slice(1)}
            </button>
          ))}
        </div>

        {/* =================== CATEGORY / DONUT VIEW =================== */}
        {viewMode === 'category' ? (
          <div style={{ marginTop: '14px' }}>
            {granularity === 'weekly' ? (
              <div style={{ fontSize: '11.5px', color: 'var(--muted)', marginBottom: '12px', fontFamily: 'var(--font-mono)', textAlign: 'center' }}>
                Expenses · last 8 weeks
              </div>
            ) : granularity === 'monthly' ? (
              <div style={{ display: 'flex', justifyContent: 'center', width: '100%', marginBottom: '14px' }}>
                <div class="month-nav">
                  <button type="button" class="month-nav-arrow" onClick={() => onStepMonth(-1)} title="Previous month" aria-label="Previous month">‹</button>
                  <span class="month-nav-label">{monthLabel}</span>
                  <button type="button" class="month-nav-arrow" onClick={() => onStepMonth(1)} title="Next month" aria-label="Next month">›</button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'center', width: '100%', marginBottom: '14px' }}>
                <div class="month-nav">
                  <button type="button" class="month-nav-arrow" onClick={() => onStepMonth(-12)} title="Previous year" aria-label="Previous year">‹</button>
                  <span class="month-nav-label">{selectedMonth.slice(0, 4)}</span>
                  <button type="button" class="month-nav-arrow" onClick={() => onStepMonth(12)} title="Next year" aria-label="Next year">›</button>
                </div>
              </div>
            )}

            {categoryData.entries.length === 0 ? (
              <div class="empty-note" style={{ marginTop: '20px' }}>
                {granularity === 'weekly'
                  ? 'No expense transactions in the last 8 weeks.'
                  : granularity === 'monthly'
                    ? `No expense transactions in ${monthLabel}.`
                    : `No expense transactions in ${selectedMonth.slice(0, 4)}.`}
              </div>
            ) : (
              <div>
                {/* SVG Donut */}
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
                  <svg viewBox="0 0 240 240" width="220" height="220" style={{ overflow: 'visible' }}>
                    {/* Slice paths */}
                    {donutSvg && donutSvg.slices.map((slice, i) => (
                      <path
                        key={i}
                        d={slice.path}
                        fill={slice.color}
                        opacity={highlightedCategory === null || highlightedCategory === slice.category ? 1 : 0.25}
                        style={{ cursor: 'pointer', transition: 'opacity 0.2s' }}
                        onClick={() => setHighlightedCategory(
                          highlightedCategory === slice.category ? null : slice.category
                        )}
                      >
                        <title>{slice.category}: {inr(slice.total)} ({slice.pct}%)</title>
                      </path>
                    ))}

                    {/* Center text */}
                    {donutSvg && (
                      <>
                        <text
                          x={donutSvg.cx}
                          y={donutSvg.cy - 8}
                          textAnchor="middle"
                          fontSize="11"
                          fill="var(--muted)"
                          fontFamily="IBM Plex Mono, monospace"
                          fontWeight="500"
                        >
                          {highlightedCategory
                            ? (highlightedCategory.length > 14 ? highlightedCategory.slice(0, 13) + '…' : highlightedCategory)
                            : 'total spend'}
                        </text>
                        <text
                          x={donutSvg.cx}
                          y={donutSvg.cy + 10}
                          textAnchor="middle"
                          fontSize="17"
                          fontWeight="700"
                          fill="var(--ink)"
                          fontFamily="Fraunces, serif"
                        >
                          {highlightedCategory
                            ? inr(categoryData.entries.find(e => e.category === highlightedCategory)?.total || 0)
                            : inr(categoryData.grandTotal)}
                        </text>
                        {highlightedCategory && (
                          <text
                            x={donutSvg.cx}
                            y={donutSvg.cy + 26}
                            textAnchor="middle"
                            fontSize="10"
                            fill="var(--muted)"
                            fontFamily="IBM Plex Mono, monospace"
                          >
                            {categoryData.entries.find(e => e.category === highlightedCategory)
                              ? Math.round((categoryData.entries.find(e => e.category === highlightedCategory).total / categoryData.grandTotal) * 100) + '% of total'
                              : ''}
                          </text>
                        )}
                      </>
                    )}
                  </svg>
                </div>

                {/* Horizontal wrapping legend — colored square + name, like reference image */}
                <div class="donut-legend-grid">
                  {categoryData.entries.map((entry, i) => {
                    const color = getSliceColor(i);
                    const isHL = highlightedCategory === entry.category;
                    return (
                      <button
                        key={entry.category}
                        class="donut-leg-chip"
                        style={{
                          opacity: highlightedCategory === null || isHL ? 1 : 0.45,
                          fontWeight: isHL ? 700 : 400,
                        }}
                        onClick={() => setHighlightedCategory(isHL ? null : entry.category)}
                        title={inr(entry.total)}
                      >
                        <span class="donut-swatch" style={{ background: color }} />
                        <span class="donut-chip-name">
                          {entry.category}
                          <span class="donut-chip-pct"> · {Math.round((entry.total / categoryData.grandTotal) * 100)}%</span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {highlightedCategory && (
                  <div style={{ marginTop: '8px', fontSize: '11px', color: 'var(--muted)', textAlign: 'center' }}>
                    Tap again to deselect · {inr(categoryData.entries.find(e => e.category === highlightedCategory)?.total || 0)}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : chartData.length === 0 ? (
          <div class="empty-note">Log a few transactions to see trends here.</div>
        ) : viewMode === 'graph' ? (
          /* =================== GRAPH VIEW =================== */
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
                    <text key={i} x={xFor(i).toFixed(1)} y={H - 8} fontSize="8.5" textAnchor="middle" fill="#7A7259" fontFamily="IBM Plex Mono, monospace">
                      {d.label}
                    </text>
                  );
                }
                return null;
              })}
            </svg>

            <div class="tchart-caption">
              <strong>{activeData.label}</strong> &nbsp; In {inr(activeData.income)} &nbsp; Out {inr(activeData.expense)} &nbsp; Saved {inr(activeData.saved)} &nbsp;
              <span style={{ color: netAmount < 0 ? '#AB4A34' : '#2F6F4E' }}>
                {netAmount < 0 ? '-' : ''}{inr(Math.abs(netAmount))} net
              </span>
            </div>
          </div>
        ) : (
          /* =================== BARS VIEW =================== */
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
