import React, { useState } from 'react';

export default function SettingsModal({
  state,
  onClose,
  onToggleBiometrics,
  onChangePin,
  onRemovePin,
  onChangeName,
  onOpenLanding,
  onLogout,
  onExportCSV,
  onImportJSON,
  onResetData,
  showToast
}) {
  const [jsonInput, setJsonInput] = useState('');
  const [showJsonArea, setShowJsonArea] = useState(false);

  const handleImportSubmit = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      if (parsed && typeof parsed === 'object') {
        onImportJSON(parsed);
        showToast('Data imported successfully');
        setShowJsonArea(false);
      } else {
        showToast('Invalid JSON structure');
      }
    } catch (e) {
      showToast('Error parsing JSON text');
    }
  };

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state, null, 2));
    const a = document.createElement('a');
    a.href = dataStr;
    a.download = 'personal-ledger-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast('JSON Backup downloaded');
  };

  return (
    <div class="settings-overlay" onClick={onClose}>
      <div class="settings-panel" onClick={(e) => e.stopPropagation()}>
        <h3>Settings & Account Profile</h3>

        {/* Account Holder Name */}
        <div class="settings-item">
          <span>Account Holder Name</span>
          <button onClick={onChangeName}>
            {state?.userName || 'Tamil Iniyan'} (Edit)
          </button>
        </div>

        {/* Landing Page */}
        <div class="settings-item">
          <span>Landing Page & Product Info</span>
          <button onClick={onOpenLanding}>
            View Landing Page
          </button>
        </div>

        {/* Security & Lock Controls */}
        <div class="settings-item">
          <span>Security Pin</span>
          <div>
            {state?.pin ? (
              <div style={{ display: 'flex', gap: '6px' }}>
                <button onClick={onChangePin}>Change PIN</button>
                <button class="danger" onClick={onRemovePin}>Remove</button>
              </div>
            ) : (
              <button onClick={onChangePin}>Set 4-Digit PIN</button>
            )}
          </div>
        </div>

        <div class="settings-item">
          <span>Touch ID / Face ID Biometrics</span>
          <button onClick={onToggleBiometrics}>
            {state?.webauthn?.enabled ? 'Disable Biometrics' : 'Enable Touch ID'}
          </button>
        </div>

        {/* Print Passbook Statement PDF */}
        <div class="settings-item">
          <span>Print Monthly Passbook Statement</span>
          <button onClick={() => { onClose(); setTimeout(() => window.print(), 200); }}>
            Print PDF Statement
          </button>
        </div>

        {/* Export & Import */}
        <div class="settings-item">
          <span>Export Data</span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button onClick={onExportCSV}>CSV File</button>
            <button onClick={handleExportJSON}>JSON Backup</button>
          </div>
        </div>

        <div class="settings-item">
          <span>Import JSON Backup</span>
          <button onClick={() => setShowJsonArea(!showJsonArea)}>
            {showJsonArea ? 'Cancel' : 'Import JSON'}
          </button>
        </div>

        {showJsonArea && (
          <div style={{ padding: '10px 0' }}>
            <textarea
              class="io-area"
              placeholder="Paste JSON backup code here..."
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
            />
            <button class="btn-primary" onClick={handleImportSubmit} style={{ marginTop: '6px', padding: '8px' }}>
              Restore Data
            </button>
          </div>
        )}

        {/* Logout & Reset */}
        <div class="settings-item">
          <span>Account Logout / Reset</span>
          <button class="danger" onClick={onLogout}>
            Sign Out
          </button>
        </div>

        <div class="settings-item">
          <span>Reset All Ledger Data</span>
          <button class="danger" onClick={onResetData}>
            Reset Everything
          </button>
        </div>

        <button class="close-settings" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
}
