import React, { useState, useEffect } from 'react';

export default function LockScreen({ mode, state, onUnlockSuccess, onSavePin, onSkipPin }) {
  const [pinBuffer, setPinBuffer] = useState('');
  const [pendingPin, setPendingPin] = useState('');
  const [pinStateMode, setPinStateMode] = useState(mode); // unlock | setup | confirm | change
  const [errorMessage, setErrorMessage] = useState('');

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];

  const isWebAuthnAvailable = !!(
    window.PublicKeyCredential &&
    navigator.credentials &&
    navigator.credentials.create
  );

  const showBiometricBtn =
    state?.webauthn?.enabled && isWebAuthnAvailable && pinStateMode === 'unlock';

  useEffect(() => {
    if (showBiometricBtn) {
      handleBiometricAuth();
    }
  }, [showBiometricBtn]);

  const handleBiometricAuth = async () => {
    if (!state?.webauthn?.rawId) return;
    try {
      const challenge = new Uint8Array(32);
      window.crypto.getRandomValues(challenge);
      const rawId = new Uint8Array(state.webauthn.rawId);

      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge: challenge,
          allowCredentials: [{ type: 'public-key', id: rawId }],
          userVerification: 'preferred',
          timeout: 60000
        }
      });
      if (assertion) {
        onUnlockSuccess();
      }
    } catch (e) {
      console.warn('Biometric auth failed/canceled:', e);
      setErrorMessage('Biometric check failed, enter PIN');
    }
  };

  const handleKeyClick = (k) => {
    setErrorMessage('');
    if (k === '⌫') {
      setPinBuffer((prev) => prev.slice(0, -1));
      return;
    }
    if (pinBuffer.length >= 4) return;
    const nextBuffer = pinBuffer + k;
    setPinBuffer(nextBuffer);

    if (nextBuffer.length === 4) {
      setTimeout(() => processPinComplete(nextBuffer), 150);
    }
  };

  const processPinComplete = (enteredPin) => {
    if (pinStateMode === 'unlock') {
      if (enteredPin === state.pin || (!state.pin && state.webauthn?.enabled)) {
        onUnlockSuccess();
      } else {
        setErrorMessage('Incorrect PIN, try again');
        setPinBuffer('');
      }
    } else if (pinStateMode === 'setup' || pinStateMode === 'change') {
      setPendingPin(enteredPin);
      setPinBuffer('');
      setPinStateMode('confirm');
    } else if (pinStateMode === 'confirm') {
      if (enteredPin === pendingPin) {
        onSavePin(pendingPin);
        onUnlockSuccess();
      } else {
        setErrorMessage("Didn't match, start again");
        setPinBuffer('');
        setPendingPin('');
        setPinStateMode('setup');
      }
    }
  };

  const getTitle = () => {
    if (pinStateMode === 'unlock') return 'Enter PIN';
    if (pinStateMode === 'confirm') return 'Confirm PIN';
    if (pinStateMode === 'change') return 'Set new PIN';
    return 'Set a PIN';
  };

  const getSubtitle = () => {
    if (pinStateMode === 'unlock') return 'This keeps your ledger private on this device.';
    return 'A soft privacy screen for this device, not encryption.';
  };

  return (
    <div class="lock-screen">
      <div class="stamp-mark">₹</div>
      <h1>{getTitle()}</h1>
      <p>{getSubtitle()}</p>

      <div class="lock-error">{errorMessage}</div>

      {showBiometricBtn && (
        <button
          type="button"
          class="btn-secondary"
          onClick={handleBiometricAuth}
          style={{ marginBottom: '16px' }}
        >
          Unlock with Touch ID / Face ID
        </button>
      )}

      {/* PIN Dots */}
      <div class="pin-dots">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            class={`pin-dot ${idx < pinBuffer.length ? 'filled' : ''}`}
          ></div>
        ))}
      </div>

      {/* Keypad Grid */}
      <div class="keypad">
        {keys.map((k, i) =>
          k === '' ? (
            <button key={i} style={{ visibility: 'hidden' }}></button>
          ) : (
            <button key={i} type="button" onClick={() => handleKeyClick(k)}>
              {k}
            </button>
          )
        )}
      </div>

      {pinStateMode !== 'unlock' && (
        <button type="button" class="lock-skip" onClick={onSkipPin}>
          {mode === 'change' ? 'Cancel, keep current PIN' : 'Use without a PIN'}
        </button>
      )}

      {pinStateMode !== 'unlock' && (
        <div class="pin-setup-note">
          Note: this PIN just hides the screen from casual glances.
        </div>
      )}
    </div>
  );
}
