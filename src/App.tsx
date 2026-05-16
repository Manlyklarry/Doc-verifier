import { useState } from 'react';
import { KeyGen } from './components/KeyGen';
import { Sign } from './components/Sign';
import { Verify } from './components/Verify';
import type { KeyPair, SignedDocument } from './types';
import { ShieldCheck, KeyRound, FileLock2, FileSearch, ChevronRight } from 'lucide-react';

type Tab = 'keygen' | 'sign' | 'verify';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('keygen');
  const [keyPair, setKeyPair] = useState<KeyPair | null>(null);
  const [signedDoc, setSignedDoc] = useState<SignedDocument | null>(null);

  const tabs: { id: Tab; label: string; icon: React.ReactNode; step: string }[] = [
    { id: 'keygen', label: 'Generate Keys', icon: <KeyRound size={16} />, step: '01' },
    { id: 'sign',   label: 'Sign Document', icon: <FileLock2 size={16} />, step: '02' },
    { id: 'verify', label: 'Verify Document', icon: <FileSearch size={16} />, step: '03' },
  ];

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <ShieldCheck size={28} className="logo-icon" />
            <div>
              <div className="logo-title">DocVerify</div>
              <div className="logo-sub">Cryptographic Document Integrity</div>
            </div>
          </div>
          <div className="header-badges">
            <span className="badge">RSA-2048</span>
            <span className="badge">SHA-256</span>
            <span className="badge">Web Crypto API</span>
          </div>
        </div>
      </header>

      {/* Pipeline diagram */}
      <div className="pipeline">
        {tabs.map((tab, i) => (
          <div key={tab.id} className="pipeline-item">
            <button
              className={`pipeline-step ${activeTab === tab.id ? 'active' : ''} ${
                (tab.id === 'sign' && keyPair) || (tab.id === 'verify' && signedDoc) ? 'done' : ''
              }`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="pipeline-num">{tab.step}</span>
              {tab.icon}
              <span>{tab.label}</span>
            </button>
            {i < tabs.length - 1 && <ChevronRight size={18} className="pipeline-arrow" />}
          </div>
        ))}
      </div>

      {/* Main content */}
      <main className="main">
        {activeTab === 'keygen' && (
          <KeyGen onKeysGenerated={(kp) => { setKeyPair(kp); }} />
        )}
        {activeTab === 'sign' && (
          <Sign keyPair={keyPair} onSigned={(doc) => setSignedDoc(doc)} />
        )}
        {activeTab === 'verify' && <Verify />}
      </main>

      {/* Footer */}
      <footer className="footer">
        <p>All cryptographic operations run locally in your browser. No data leaves your device.</p>
        <p className="muted">Built with Web Crypto API · RSA-PKCS1-v1_5 · SHA-256</p>
      </footer>
    </div>
  );
}
