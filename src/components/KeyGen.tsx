import { useState } from 'react';
import { generateKeyPair, downloadText } from '../lib/crypto';
import type { KeyPair } from '../types';
import { KeyRound, Download, RefreshCw, ChevronRight, Copy, Check } from 'lucide-react';

interface KeyGenProps {
  onKeysGenerated: (keys: KeyPair) => void;
}

export function KeyGen({ onKeysGenerated }: KeyGenProps) {
  const [keys, setKeys] = useState<KeyPair | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState<'pub' | 'priv' | null>(null);

  const generate = async () => {
    setLoading(true);
    try {
      const kp = await generateKeyPair();
      setKeys(kp);
      onKeysGenerated(kp);
    } finally {
      setLoading(false);
    }
  };

  const copy = async (text: string, which: 'pub' | 'priv') => {
    await navigator.clipboard.writeText(text);
    setCopied(which);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="step-card">
      <div className="step-header">
        <div className="step-icon"><KeyRound size={22} /></div>
        <div>
          <h2 className="step-title">Step 1 — Generate Key Pair</h2>
          <p className="step-sub">Creates your RSA-2048 public &amp; private keys using the browser's Web Crypto API</p>
        </div>
      </div>

      <div className="info-box">
        <strong>How it works:</strong> RSA-2048 generates two mathematically linked keys.
        The <span className="accent">private key</span> signs documents (keep it secret).
        The <span className="accent">public key</span> verifies signatures (share freely).
      </div>

      <button className="btn-primary" onClick={generate} disabled={loading}>
        {loading ? (
          <><RefreshCw size={16} className="spin" /> Generating…</>
        ) : (
          <><KeyRound size={16} /> Generate RSA-2048 Key Pair</>
        )}
      </button>

      {keys && (
        <div className="keys-grid">
          <div className="key-box">
            <div className="key-label">
              <span className="dot green" /> Public Key <span className="tag">Share this</span>
              <button className="icon-btn" onClick={() => copy(keys.publicKeyPem, 'pub')}>
                {copied === 'pub' ? <Check size={14} /> : <Copy size={14} />}
              </button>
              <button className="icon-btn" onClick={() => downloadText(keys.publicKeyPem, 'public_key.pem')}>
                <Download size={14} />
              </button>
            </div>
            <pre className="key-text">{keys.publicKeyPem}</pre>
          </div>

          <div className="key-box">
            <div className="key-label">
              <span className="dot red" /> Private Key <span className="tag danger">Keep secret</span>
              <button className="icon-btn" onClick={() => copy(keys.privateKeyPem, 'priv')}>
                {copied === 'priv' ? <Check size={14} /> : <Copy size={14} />}
              </button>
              <button className="icon-btn" onClick={() => downloadText(keys.privateKeyPem, 'private_key.pem')}>
                <Download size={14} />
              </button>
            </div>
            <pre className="key-text">{keys.privateKeyPem}</pre>
          </div>
        </div>
      )}

      {keys && (
        <div className="success-note">
          <Check size={16} /> Keys generated! Proceed to Step 2 to sign a document.
          <ChevronRight size={16} />
        </div>
      )}
    </div>
  );
}
