import React, { useState } from 'react';

export default function LandingPage({ onLaunchCloud, onLaunchLocal }) {
  const [activePolicyModal, setActivePolicyModal] = useState(null); // 'terms' | 'privacy' | 'acceptable-use'

  const closeModal = () => setActivePolicyModal(null);

  return (
    <div style={{ background: 'var(--ink)', minHeight: '100vh', color: 'var(--paper)', fontFamily: 'var(--font-body)', overflowX: 'hidden' }}>
      {/* Top Landing Navigation Header */}
      <nav style={{ padding: '24px 36px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(239, 230, 201, 0.12)', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '38px', height: '38px', border: '1.5px dashed var(--brass)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--brass)', fontFamily: 'var(--font-mono)', fontWeight: 'bold', fontSize: '18px', transform: 'rotate(-6deg)' }}>
            ₹
          </div>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 700, color: 'var(--paper)' }}>Personal Ledger</span>
        </div>

        <div style={{ display: 'flex', gap: '18px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={onLaunchCloud}
            class="btn-primary"
            style={{ width: 'auto', padding: '10px 20px', fontSize: '13.5px', margin: 0, cursor: 'pointer' }}
          >
            Launch Web App
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <header style={{ padding: '65px 20px 45px', textAlign: 'center', maxWidth: '880px', margin: '0 auto' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(34px, 5.2vw, 56px)', fontWeight: 700, lineHeight: 1.15, margin: '0 0 22px', color: 'var(--paper)', letterSpacing: '-0.02em' }}>
          Built by a Freelancer, for Freelancers who struggle with unpredictable income.
        </h1>

        <p style={{ fontSize: 'clamp(16px, 2.1vw, 20px)', color: '#C9BE9E', lineHeight: 1.6, margin: '0 auto 38px', maxWidth: '720px' }}>
          Take complete control of irregular retainer payouts, Bank Gold Pledges, vehicle EMIs, 84-day mobile recharges, and wealth SIPs: 100% private inside your browser.
        </p>

        <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={onLaunchLocal}
            class="btn-primary"
            style={{ width: 'auto', padding: '15px 36px', fontSize: '16px', borderRadius: '12px', boxShadow: '0 8px 24px rgba(169,129,43,0.35)', cursor: 'pointer' }}
          >
            Open Personal Ledger (100% Local)
          </button>
          <button
            onClick={() => window.open('https://github.com/imtamiliniyan/personal-finance-tracker', '_blank')}
            class="btn-secondary"
            style={{ width: 'auto', padding: '15px 28px', fontSize: '15px', borderRadius: '12px', marginTop: 0, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
          >
            <svg height="20" width="20" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
            </svg>
            Open GitHub
          </button>
        </div>
      </header>

      {/* Passbook Ledger Showcase Preview Card */}
      <section style={{ maxWidth: '980px', margin: '10px auto 60px', padding: '0 20px' }}>
        <div style={{ background: 'var(--paper)', borderRadius: '22px', padding: '32px', color: 'var(--ink)', boxShadow: '0 24px 64px rgba(0,0,0,0.55)', border: '2px solid var(--line)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px dashed var(--line)', paddingBottom: '16px', marginBottom: '22px', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Passbook Statement Preview</div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', margin: '4px 0 0', fontWeight: 700 }}>Tamil Iniyan: Personal Ledger</h2>
            </div>
            <div style={{ border: '2px dashed var(--brass)', borderRadius: '50%', width: '64px', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: 'var(--brass)', fontSize: '10.5px', textAlign: 'center', transform: 'rotate(-6deg)' }}>
              SOLO<br />LEDGER
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '16px', marginBottom: '22px' }}>
            <div style={{ background: 'var(--paper-2)', padding: '16px', borderRadius: '12px', border: '1px solid var(--line)' }}>
              <div style={{ fontSize: '11px', color: 'var(--muted)' }}>Monthly Retainer</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '20px', fontWeight: 600, color: 'var(--income)' }}>₹70,000</div>
            </div>
            <div style={{ background: 'var(--paper-2)', padding: '16px', borderRadius: '12px', border: '1px solid var(--line)' }}>
              <div style={{ fontSize: '11px', color: 'var(--muted)' }}>Expenses & Commitments</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '20px', fontWeight: 600, color: 'var(--expense)' }}>₹43,645</div>
            </div>
            <div style={{ background: 'var(--paper-2)', padding: '16px', borderRadius: '12px', border: '1px solid var(--line)' }}>
              <div style={{ fontSize: '11px', color: 'var(--muted)' }}>Pledged Gold Debt</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '20px', fontWeight: 600, color: 'var(--brass)' }}>₹1,50,000</div>
            </div>
            <div style={{ background: 'var(--paper-2)', padding: '16px', borderRadius: '12px', border: '1px solid var(--line)' }}>
              <div style={{ fontSize: '11px', color: 'var(--muted)' }}>Investments & Wealth</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '20px', fontWeight: 600, color: 'var(--ink)' }}>₹6,02,700</div>
            </div>
          </div>

          <div style={{ textAlign: 'center', fontSize: '13px', color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}>
            [✓] Printable Passbook PDF Statements &nbsp;·&nbsp; [✓] Markdown Exporter &nbsp;·&nbsp; [✓] Offline Local Storage
          </div>
        </div>
      </section>

      {/* Why Built (The Freelancer Financial Story) */}
      <section style={{ background: '#0E1A16', padding: '65px 20px', borderTop: '1px solid rgba(239, 230, 201, 0.1)', borderBottom: '1px solid rgba(239, 230, 201, 0.1)' }}>
        <div style={{ maxWidth: '860px', margin: '0 auto' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '34px', textAlign: 'center', margin: '0 0 32px', color: 'var(--paper)' }}>
            Why Traditional Budgeting Apps Collapse for Freelancers
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '26px' }}>
            <div style={{ background: 'rgba(171, 74, 52, 0.1)', border: '1px solid rgba(171, 74, 52, 0.3)', borderRadius: '18px', padding: '28px' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', color: '#E08669', margin: '0 0 12px' }}>
                Standard Salary Apps
              </h3>
              <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '14.5px', color: '#C9BE9E', lineHeight: 1.7 }}>
                <li>Assumes fixed 1st-of-the-month salary payouts.</li>
                <li>Treats wealth SIP investments as consumable spending.</li>
                <li>Cannot track Bank Gold Pledges or EMI tenures.</li>
                <li>Forces cloud signups and sells private financial records.</li>
              </ul>
            </div>

            <div style={{ background: 'rgba(47, 111, 78, 0.1)', border: '1px solid rgba(47, 111, 78, 0.3)', borderRadius: '18px', padding: '28px' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', color: '#68B98B', margin: '0 0 12px' }}>
                Personal Ledger (Built for You)
              </h3>
              <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '14.5px', color: '#C9BE9E', lineHeight: 1.7 }}>
                <li>Built for irregular retainer dates & foreign USD/EUR payouts.</li>
                <li>Tracks wealth SIPs separately from consumable expenses.</li>
                <li>Dedicated Gold Pledge tracker (principal repayments & interest).</li>
                <li>100% private, offline-first, zero tracking or ads.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Cards Grid */}
      <section style={{ maxWidth: '1040px', margin: '65px auto', padding: '0 20px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '34px', textAlign: 'center', margin: '0 0 42px', color: 'var(--paper)' }}>
          Features Designed for Real Life
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '26px' }}>
          <div style={{ background: 'rgba(239, 230, 201, 0.05)', border: '1px solid rgba(239, 230, 201, 0.15)', borderRadius: '18px', padding: '26px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '19px', margin: '0 0 8px', color: 'var(--paper)' }}>100% Private & Local-First</h3>
            <p style={{ fontSize: '14px', color: '#C9BE9E', lineHeight: 1.6, margin: 0 }}>
              Your financial records never leave your phone or laptop. No cloud account required unless you explicitly choose to sign in for multi-device sync.
            </p>
          </div>

          <div style={{ background: 'rgba(239, 230, 201, 0.05)', border: '1px solid rgba(239, 230, 201, 0.15)', borderRadius: '18px', padding: '26px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '19px', margin: '0 0 8px', color: 'var(--paper)' }}>Gold Pledge & Debt Tracker</h3>
            <p style={{ fontSize: '14px', color: '#C9BE9E', lineHeight: 1.6, margin: 0 }}>
              Track pledged gold jewelry grams (KVB/Canara Bank), monthly interest debits, principal repayments towards gold release, and EMI countdowns.
            </p>
          </div>

          <div style={{ background: 'rgba(239, 230, 201, 0.05)', border: '1px solid rgba(239, 230, 201, 0.15)', borderRadius: '18px', padding: '26px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '19px', margin: '0 0 8px', color: 'var(--paper)' }}>Investments & Net Worth</h3>
            <p style={{ fontSize: '14px', color: '#C9BE9E', lineHeight: 1.6, margin: 0 }}>
              Track Mutual Fund SIPs, direct equity demat portfolios, bank fixed deposits, Sovereign Gold Bonds (SGB), and EPF/PPF provident funds.
            </p>
          </div>

          <div style={{ background: 'rgba(239, 230, 201, 0.05)', border: '1px solid rgba(239, 230, 201, 0.15)', borderRadius: '18px', padding: '26px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '19px', margin: '0 0 8px', color: 'var(--paper)' }}>Subscription & Recharge Calendar</h3>
            <p style={{ fontSize: '14px', color: '#C9BE9E', lineHeight: 1.6, margin: 0 }}>
              Track quarterly mobile recharges (84-day packs), Claude Pro, and export standard .ics calendar sync files to Google/Apple Calendar.
            </p>
          </div>

          <div style={{ background: 'rgba(239, 230, 201, 0.05)', border: '1px solid rgba(239, 230, 201, 0.15)', borderRadius: '18px', padding: '26px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '19px', margin: '0 0 8px', color: 'var(--paper)' }}>International Currency Converter</h3>
            <p style={{ fontSize: '14px', color: '#C9BE9E', lineHeight: 1.6, margin: 0 }}>
              Log freelance payouts in USD, EUR, GBP, AED, or SGD with auto-conversion to INR and full exchange rate tracking.
            </p>
          </div>

          <div style={{ background: 'rgba(239, 230, 201, 0.05)', border: '1px solid rgba(239, 230, 201, 0.15)', borderRadius: '18px', padding: '26px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '19px', margin: '0 0 8px', color: 'var(--paper)' }}>Printable Passbook Statements</h3>
            <p style={{ fontSize: '14px', color: '#C9BE9E', lineHeight: 1.6, margin: 0 }}>
              Generate beautifully styled vintage Passbook PDF statements or download clean Markdown (.md) reports for tax filing.
            </p>
          </div>
        </div>
      </section>

      {/* Landing Footer */}
      <footer style={{ borderTop: '1px solid rgba(239, 230, 201, 0.12)', padding: '60px 20px', textAlign: 'center', background: '#09120F' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '30px', margin: '0 0 16px', color: 'var(--paper)' }}>
          Ready to take control of your financial ledger?
        </h2>
        <p style={{ fontSize: '15px', color: '#8C9990', margin: '0 auto 30px', maxWidth: '520px' }}>
          Free for personal use. PolyForm Noncommercial Licensed. Works on desktop, mobile browsers, or installed as a PWA app.
        </p>

        <button
          onClick={onLaunchLocal}
          class="btn-primary"
          style={{ width: 'auto', padding: '15px 36px', fontSize: '16px', borderRadius: '12px', cursor: 'pointer' }}
        >
          Open Personal Ledger Now
        </button>

        {/* Footer Legal Policy Links */}
        <div style={{ marginTop: '40px', display: 'flex', justifyContent: 'center', gap: '20px', flexWrap: 'wrap' }}>
          <button onClick={() => setActivePolicyModal('privacy')} style={{ background: 'none', border: 'none', color: '#8C9990', fontSize: '13px', cursor: 'pointer', fontFamily: 'var(--font-body)' }}>
            Privacy Policy
          </button>
          <button onClick={() => setActivePolicyModal('terms')} style={{ background: 'none', border: 'none', color: '#8C9990', fontSize: '13px', cursor: 'pointer', fontFamily: 'var(--font-body)' }}>
            Terms of Service
          </button>
          <button onClick={() => setActivePolicyModal('acceptable-use')} style={{ background: 'none', border: 'none', color: '#8C9990', fontSize: '13px', cursor: 'pointer', fontFamily: 'var(--font-body)' }}>
            Acceptable Use Policy
          </button>
        </div>

        <div style={{ marginTop: '20px', fontSize: '12px', color: '#5C6961', fontFamily: 'var(--font-mono)' }}>
          Built by Tamil Iniyan for freelancers & solopreneurs.
        </div>
      </footer>

      {/* Legal & Policy Modals */}
      {activePolicyModal && (
        <div class="modal-overlay" onClick={closeModal}>
          <div class="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '680px', maxHeight: '80vh', overflowY: 'auto' }}>
            {activePolicyModal === 'privacy' && (
              <div>
                <h3>Privacy Policy</h3>
                <p style={{ fontSize: '12px', color: 'var(--muted)' }}>Last updated: July 2026</p>
                <hr style={{ borderColor: 'var(--line)', margin: '12px 0' }} />
                <div style={{ fontSize: '13.5px', color: 'var(--ink-soft)', lineHeight: 1.6 }}>
                  <p><strong>1. Zero Data Liability & Local-First Storage</strong><br />Personal Ledger is built local-first. By default, all your transactions, bank gold pledges, savings goals, and income records remain stored strictly inside your own device's browser local storage (<code>localStorage</code>). We do not collect, monetize, or track your personal financial data.</p>
                  <p><strong>2. Firebase Optional Cloud Sync</strong><br />If you voluntarily sign up for cloud authentication, your data is synced using Firebase Firestore with strict <strong>Row-Level Security (RLS)</strong>. Your data is strictly bound to your private user ID and is inaccessible to anyone.</p>
                  <p><strong>3. Analytics & Cookies</strong><br />We do not use invasive third-party tracking cookies or advertising pixels. You own your financial records 100%.</p>
                </div>
              </div>
            )}

            {activePolicyModal === 'terms' && (
              <div>
                <h3>Terms of Service</h3>
                <p style={{ fontSize: '12px', color: 'var(--muted)' }}>Last updated: July 2026</p>
                <hr style={{ borderColor: 'var(--line)', margin: '12px 0' }} />
                <div style={{ fontSize: '13.5px', color: 'var(--ink-soft)', lineHeight: 1.6 }}>
                  <p><strong>1. Acceptance of Terms & Non-Commercial License</strong><br />By accessing or using Personal Ledger, you agree to be bound by these Terms of Service. Personal Ledger is provided under the <strong>PolyForm Noncommercial License 1.0.0</strong>. You are granted full rights to inspect, customize, and run the app for personal, non-commercial use.</p>
                  <p><strong>2. Prohibition of Commercial Resale or For-Profit SaaS Hosting</strong><br />Commercial exploitation, paid distribution, commercial SaaS hosting, or for-profit resale of this software is strictly prohibited without prior written permission from Tamil Iniyan.</p>
                  <p><strong>3. Financial Responsibility & Disclaimer</strong><br />Personal Ledger provides client-side financial analytics and record-keeping tools for informational purposes. It does not constitute professional tax, legal, or licensed financial advisory services. You are solely responsible for verifying your accounting, gold loan interest debits, and tax filings.</p>
                </div>
              </div>
            )}

            {activePolicyModal === 'acceptable-use' && (
              <div>
                <h3>Acceptable Use Policy</h3>
                <p style={{ fontSize: '12px', color: 'var(--muted)' }}>Last updated: July 2026</p>
                <hr style={{ borderColor: 'var(--line)', margin: '12px 0' }} />
                <div style={{ fontSize: '13.5px', color: 'var(--ink-soft)', lineHeight: 1.6 }}>
                  <p><strong>1. Purpose and Scope</strong><br />This Acceptable Use Policy sets out the rules for using Personal Ledger responsibly. To keep Personal Ledger safe, fair, and reliable for everyone, all users must adhere to these guidelines.</p>
                  <p><strong>2. Prohibited Conduct & System Security</strong><br />You agree not to attempt unauthorized access to another user's encrypted cloud vault, probe or scan server infrastructure vulnerability, submit excessive automated DDoS requests, or introduce malware into the service.</p>
                  <p><strong>3. Fair Usage & License Boundaries</strong><br />Usage is licensed strictly for personal, non-commercial financial ledger tracking. Automated commercial scraping or commercial distribution is prohibited.</p>
                  <p><strong>4. Contact & Support</strong><br />Questions about this policy or non-commercial licensing can be directed to Tamil Iniyan.</p>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
              <button class="btn-modal-submit" onClick={closeModal}>
                Close Policy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
