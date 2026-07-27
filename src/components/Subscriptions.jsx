import React, { useState } from 'react';

export default function Subscriptions({
  state,
  onPaySubscription,
  onAddSubscription,
  onDeleteSubscription,
  onExportIcsCalendar
}) {
  const [filter, setFilter] = useState('all'); // 'all' | 'due' | 'monthly' | 'quarterly' | 'yearly'
  const [currentMonthDate, setCurrentMonthDate] = useState(new Date());

  const inr = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN');

  const subscriptions = state?.subscriptions || [];
  const today = new Date();
  const currentDay = today.getDate();

  // Helper to check payment status
  const getSubStatus = (sub) => {
    if (!sub.lastPaidDate) return 'due';
    const lastPaid = new Date(sub.lastPaidDate + 'T00:00:00');
    const diffDays = Math.floor((today - lastPaid) / (1000 * 60 * 60 * 24));

    if (sub.frequency === 'yearly') {
      return diffDays > 365 ? 'due' : 'paid';
    } else if (sub.frequency === 'quarterly') {
      return diffDays > 90 ? 'due' : 'paid';
    } else {
      // Monthly
      return lastPaid.getMonth() === today.getMonth() && lastPaid.getFullYear() === today.getFullYear()
        ? 'paid'
        : 'due';
    }
  };

  // Helper to build 1-click Google Calendar Link
  const buildGoogleCalendarUrl = (sub) => {
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(sub.billingDay || 15).padStart(2, '0');
    const dtStart = `${year}${month}${day}T090000Z`;
    const dtEnd = `${year}${month}${day}T100000Z`;
    const title = encodeURIComponent(`${sub.name} Due (${inr(sub.amount)})`);
    const details = encodeURIComponent(
      `Recurring ${sub.frequency} subscription renewal for ${sub.name} (${inr(sub.amount)}). Log payment on Personal Ledger.`
    );
    let recur = 'RRULE:FREQ=MONTHLY';
    if (sub.frequency === 'yearly') recur = 'RRULE:FREQ=YEARLY';
    else if (sub.frequency === 'quarterly') recur = 'RRULE:FREQ=MONTHLY;INTERVAL=3';

    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dtStart}/${dtEnd}&details=${details}&recur=${recur}`;
  };

  const monthlyTotal = subscriptions.reduce((sum, s) => {
    if (s.frequency === 'yearly') return sum + Math.round((s.amount || 0) / 12);
    if (s.frequency === 'quarterly') return sum + Math.round((s.amount || 0) / 3);
    return sum + (s.amount || 0);
  }, 0);

  const dueCount = subscriptions.filter((s) => getSubStatus(s) === 'due').length;

  const filteredSubs = subscriptions.filter((s) => {
    if (filter === 'due') return getSubStatus(s) === 'due';
    if (filter === 'monthly') return s.frequency === 'monthly';
    if (filter === 'quarterly') return s.frequency === 'quarterly';
    if (filter === 'yearly') return s.frequency === 'yearly';
    return true;
  });

  const year = currentMonthDate.getFullYear();
  const month = currentMonthDate.getMonth();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthName = currentMonthDate.toLocaleString('en-IN', { month: 'long', year: 'numeric' });

  const dueByDay = {};
  subscriptions.forEach((s) => {
    const day = s.billingDay || 1;
    if (!dueByDay[day]) dueByDay[day] = [];
    dueByDay[day].push(s);
  });

  return (
    <section>
      {/* Top Hero Summary */}
      <div class="hero" style={{ background: 'var(--paper)', marginBottom: '16px' }}>
        <div class="month">Subscriptions & Recurring Bills</div>
        <div class="hero-grid" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
          <div class="hero-stat expense">
            <div class="label">Monthly Outflow Equivalent</div>
            <div class="value">{inr(monthlyTotal)}/mo</div>
          </div>
          <div class="hero-stat saved">
            <div class="label">Active Services</div>
            <div class="value" style={{ color: 'var(--brass)' }}>{subscriptions.length} Services</div>
          </div>
          <div class="hero-stat">
            <div class="label">Pending Payment This Cycle</div>
            <div class="value" style={{ color: dueCount > 0 ? 'var(--expense)' : 'var(--income)' }}>
              {dueCount > 0 ? `${dueCount} Due` : 'All Paid'}
            </div>
          </div>
        </div>
      </div>

      {/* Calendar Grid Card */}
      <div class="card" style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ margin: 0 }}>Payment Calendar: {monthName}</h2>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              onClick={() => setCurrentMonthDate(new Date(year, month - 1, 1))}
              class="btn-secondary"
              style={{ width: 'auto', padding: '4px 10px', marginTop: 0, color: 'var(--ink)' }}
            >
              ◀ Prev
            </button>
            <button
              onClick={() => setCurrentMonthDate(new Date())}
              class="btn-secondary"
              style={{ width: 'auto', padding: '4px 10px', marginTop: 0, color: 'var(--ink)' }}
            >
              Today
            </button>
            <button
              onClick={() => setCurrentMonthDate(new Date(year, month + 1, 1))}
              class="btn-secondary"
              style={{ width: 'auto', padding: '4px 10px', marginTop: 0, color: 'var(--ink)' }}
            >
              Next ▶
            </button>
          </div>
        </div>

        {/* 7-Day Header */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'var(--muted)', marginBottom: '6px' }}>
          <div>SUN</div><div>MON</div><div>TUE</div><div>WED</div><div>THU</div><div>FRI</div><div>SAT</div>
        </div>

        {/* Calendar Days Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
          {Array.from({ length: firstDayOfMonth }).map((_, i) => (
            <div key={`empty-${i}`} style={{ height: '52px', background: 'transparent' }}></div>
          ))}

          {Array.from({ length: daysInMonth }).map((_, i) => {
            const d = i + 1;
            const isToday = d === currentDay && month === today.getMonth() && year === today.getFullYear();
            const subsOnDay = dueByDay[d] || [];

            return (
              <div
                key={`day-${d}`}
                style={{
                  minHeight: '52px',
                  minWidth: 0,
                  background: isToday ? 'rgba(169, 129, 43, 0.15)' : 'var(--paper-2)',
                  border: isToday ? '1.5px solid var(--brass)' : '1px solid var(--line)',
                  borderRadius: '8px',
                  padding: '4px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}
              >
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: isToday ? 'bold' : 'normal', color: isToday ? 'var(--brass)' : 'var(--ink-soft)' }}>
                  {d}
                </div>

                {subsOnDay.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    {subsOnDay.map((s) => {
                      const isPaid = getSubStatus(s) === 'paid';
                      return (
                        <div
                          key={s.id}
                          title={`${s.name} (${inr(s.amount)} - ${s.frequency})`}
                          style={{
                            fontSize: '9.5px',
                            background: isPaid ? 'var(--income)' : 'var(--expense)',
                            color: '#ffffff',
                            padding: '1px 3px',
                            borderRadius: '4px',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            fontFamily: 'var(--font-body)'
                          }}
                        >
                          {s.name}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Actions & Filters */}
      <div class="card" style={{ padding: '14px 18px', marginBottom: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div class="toggle-row" style={{ marginBottom: 0, flexWrap: 'wrap' }}>
            <button type="button" class={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
              All ({subscriptions.length})
            </button>
            <button type="button" class={filter === 'due' ? 'active' : ''} onClick={() => setFilter('due')}>
              Due Soon ({dueCount})
            </button>
            <button type="button" class={filter === 'monthly' ? 'active' : ''} onClick={() => setFilter('monthly')}>
              Monthly
            </button>
            <button type="button" class={filter === 'quarterly' ? 'active' : ''} onClick={() => setFilter('quarterly')}>
              Quarterly (3 Mo)
            </button>
            <button type="button" class={filter === 'yearly' ? 'active' : ''} onClick={() => setFilter('yearly')}>
              Yearly
            </button>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              class="btn-secondary"
              onClick={onExportIcsCalendar}
              style={{ width: 'auto', padding: '8px 14px', fontSize: '12.5px', marginTop: 0, color: 'var(--ink)' }}
              title="Download .ics file to sync with iPhone iCal or Apple Calendar"
            >
              Download iCal File (.ics)
            </button>

            <button
              type="button"
              class="btn-primary"
              onClick={onAddSubscription}
              style={{ width: 'auto', padding: '8px 16px', fontSize: '13px' }}
            >
              + Add Subscription
            </button>
          </div>
        </div>
      </div>

      {/* Subscription Cards */}
      {filteredSubs.length === 0 ? (
        <div class="card">
          <div class="empty-note">No subscriptions found for this filter. Tap + Add Subscription to add your services.</div>
        </div>
      ) : (
        filteredSubs.map((sub) => {
          const status = getSubStatus(sub);
          const isPaid = status === 'paid';
          const gcalUrl = buildGoogleCalendarUrl(sub);

          const cycleLabel =
            sub.frequency === 'yearly'
              ? 'Yearly Renewal'
              : sub.frequency === 'quarterly'
              ? 'Quarterly Pack (Every 3 Months)'
              : 'Monthly Bill';

          return (
            <div key={sub.id} class="card goal-card">
              <div class="stamp" style={{ borderColor: isPaid ? 'var(--income)' : 'var(--expense)' }}>
                <span style={{ color: isPaid ? 'var(--income)' : 'var(--expense)' }}>
                  {isPaid ? (
                    <>PAID<br />THIS CYCLE</>
                  ) : (
                    <>DUE<br />SOON</>
                  )}
                </span>
              </div>

              <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingRight: '70px' }}>
                <button class="goal-del" onClick={() => onDeleteSubscription(sub.id, sub.name)} title="Delete subscription">✕</button>
                <span>{sub.name}</span>
              </h2>

              <div class="goal-sub">
                Billing Cycle: <strong>{cycleLabel}</strong> &nbsp;·&nbsp; Due Day: <strong>Every {sub.billingDay}{sub.billingDay === 1 ? 'st' : sub.billingDay === 2 ? 'nd' : sub.billingDay === 3 ? 'rd' : 'th'}</strong>
              </div>

              <div class="goal-figures" style={{ marginBottom: '12px', marginTop: '6px' }}>
                <span>Amount: <strong style={{ color: 'var(--ink)', fontSize: '15px' }}>{inr(sub.amount)}</strong> / {sub.frequency}</span>
                <span>{sub.lastPaidDate ? `Last Paid: ${sub.lastPaidDate}` : 'Not paid yet'}</span>
              </div>

              <div class="goal-actions" style={{ gap: '8px' }}>
                {!isPaid ? (
                  <button onClick={() => onPaySubscription(sub)} style={{ flex: 2, background: 'var(--brass)', color: 'var(--ink)', border: 'none', fontWeight: 600 }}>
                    Pay & Log Expense ({inr(sub.amount)})
                  </button>
                ) : (
                  <div class="price-note" style={{ flex: 2, color: 'var(--income)', fontWeight: 600, borderTop: 'none', paddingTop: 0 }}>
                    Paid for this cycle! Next renewal due on day {sub.billingDay}.
                  </div>
                )}

                {/* 1-Click Add to Google Calendar Button */}
                <a
                  href={gcalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    flex: 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '9px 12px',
                    borderRadius: '9px',
                    border: '1px solid var(--ink)',
                    background: 'var(--paper-2)',
                    color: 'var(--ink)',
                    fontSize: '12px',
                    fontFamily: 'var(--font-body)',
                    fontWeight: 600,
                    textDecoration: 'none'
                  }}
                  title={`Add ${sub.name} recurring event to Google Calendar`}
                >
                  Add to Google Calendar
                </a>
              </div>
            </div>
          );
        })
      )}
    </section>
  );
}
