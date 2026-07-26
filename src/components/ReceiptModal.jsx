import React from 'react';

export default function ReceiptModal({ isOpen, attachment, title, onClose }) {
  if (!isOpen || !attachment) return null;

  const isPdf = attachment.startsWith('data:application/pdf');

  return (
    <div class="modal-overlay" onClick={onClose}>
      <div
        class="modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '640px', width: '90%', textAlign: 'center' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h3 style={{ margin: 0 }}>Receipt: {title || 'Attachment'}</h3>
          <button class="goal-del" onClick={onClose} style={{ fontSize: '18px' }}>
            ✕
          </button>
        </div>

        <div
          style={{
            maxHeight: '70vh',
            overflowY: 'auto',
            background: 'var(--paper-2)',
            borderRadius: '12px',
            padding: '12px',
            border: '1px solid var(--line)',
            marginBottom: '16px'
          }}
        >
          {isPdf ? (
            <iframe
              src={attachment}
              title="PDF Receipt"
              width="100%"
              height="400px"
              style={{ border: 'none' }}
            ></iframe>
          ) : (
            <img
              src={attachment}
              alt="Receipt Attachment"
              style={{ maxWidth: '100%', height: 'auto', borderRadius: '8px', display: 'block', margin: '0 auto' }}
            />
          )}
        </div>

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
          <a
            href={attachment}
            download={`receipt-${Date.now()}.${isPdf ? 'pdf' : 'png'}`}
            class="btn-primary"
            style={{ width: 'auto', padding: '8px 18px', fontSize: '13px', textDecoration: 'none' }}
          >
            Download Receipt
          </a>
          <button class="btn-secondary" onClick={onClose} style={{ width: 'auto', margin: 0, fontSize: '13px' }}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
