import { useState, useRef } from 'react';
import { signDocumentWithKeys, downloadJson } from '../lib/crypto';
import type { KeyPair, SignedDocument } from '../types';
import { FileLock2, Upload, Download, Check, AlertTriangle } from 'lucide-react';

interface SignProps {
  keyPair: KeyPair | null;
  onSigned: (doc: SignedDocument) => void;
}

export function Sign({ keyPair, onSigned }: SignProps) {
  const [file, setFile] = useState<File | null>(null);
  const [privateKeyPem, setPrivateKeyPem] = useState(keyPair?.privateKeyPem ?? '');
  const [publicKeyPem, setPublicKeyPem] = useState(keyPair?.publicKeyPem ?? '');
  const [signedDoc, setSignedDoc] = useState<SignedDocument | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFile(e.target.files?.[0] ?? null);
    setSignedDoc(null);
    setError('');
  };

  const handleSign = async () => {
    if (!file || !privateKeyPem || !publicKeyPem) {
      setError('Please provide a file and both keys.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const doc = await signDocumentWithKeys(file, privateKeyPem.trim(), publicKeyPem.trim());
      setSignedDoc(doc);
      onSigned(doc);
    } catch (e) {
      setError('Signing failed. Check that your private key is valid PEM format.');
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="step-card">
      <div className="step-header">
        <div className="step-icon"><FileLock2 size={22} /></div>
        <div>
          <h2 className="step-title">Step 2 — Sign a Document</h2>
          <p className="step-sub">Hashes your file with SHA-256, then signs the hash with your RSA private key</p>
        </div>
      </div>

      <div className="info-box">
        <strong>How it works:</strong> The file is hashed with <span className="accent">SHA-256</span> — a fingerprint unique to its exact bytes.
        The private key then signs this fingerprint, creating a <span className="accent">digital signature</span> that only your key could produce.
      </div>

      {/* File upload */}
      <div className="field">
        <label className="field-label">Document to Sign</label>
        <div
          className={`drop-zone ${file ? 'has-file' : ''}`}
          onClick={() => fileRef.current?.click()}
        >
          <input ref={fileRef} type="file" onChange={handleFile} style={{ display: 'none' }} />
          {file ? (
            <div className="file-info">
              <Check size={18} className="green" />
              <span>{file.name}</span>
              <span className="muted">({(file.size / 1024).toFixed(1)} KB)</span>
            </div>
          ) : (
            <div className="drop-hint">
              <Upload size={20} />
              <span>Click to select any file</span>
            </div>
          )}
        </div>
      </div>

      {/* Keys */}
      <div className="field">
        <label className="field-label">Private Key (PEM)</label>
        <textarea
          className="textarea"
          rows={5}
          placeholder="-----BEGIN PRIVATE KEY-----&#10;...&#10;-----END PRIVATE KEY-----"
          value={privateKeyPem}
          onChange={e => setPrivateKeyPem(e.target.value)}
        />
      </div>

      <div className="field">
        <label className="field-label">Public Key (PEM) <span className="muted">— stored in the signature file</span></label>
        <textarea
          className="textarea"
          rows={5}
          placeholder="-----BEGIN PUBLIC KEY-----&#10;...&#10;-----END PUBLIC KEY-----"
          value={publicKeyPem}
          onChange={e => setPublicKeyPem(e.target.value)}
        />
      </div>

      {error && (
        <div className="error-box">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      <button className="btn-primary" onClick={handleSign} disabled={loading || !file}>
        {loading ? 'Signing…' : <><FileLock2 size={16} /> Sign Document</>}
      </button>

      {signedDoc && (
        <div className="result-box success">
          <div className="result-header"><Check size={18} /> Document signed successfully!</div>
          <div className="hash-display">
            <span className="hash-label">SHA-256 Hash</span>
            <code className="hash-value">{signedDoc.hash}</code>
          </div>
          <div className="hash-display">
            <span className="hash-label">Signature (first 60 chars)</span>
            <code className="hash-value">{signedDoc.signature.substring(0, 60)}…</code>
          </div>
          <button
            className="btn-secondary"
            onClick={() => downloadJson(signedDoc, `${file!.name}.signature.json`)}
          >
            <Download size={15} /> Download Signature File (.json)
          </button>
          <p className="muted small">Share this .json file along with your document for verification.</p>
        </div>
      )}
    </div>
  );
}
