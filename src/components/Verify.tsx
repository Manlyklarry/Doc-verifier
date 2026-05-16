import { useState, useRef } from 'react';
import { verifyDocument } from '../lib/crypto';
import type { SignedDocument, VerificationResult } from '../types';
import { ShieldCheck, ShieldX, Upload, AlertTriangle, FileSearch } from 'lucide-react';

export function Verify() {
  const [file, setFile] = useState<File | null>(null);
  const [sigJson, setSigJson] = useState('');
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const sigRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFile(e.target.files?.[0] ?? null);
    setResult(null);
  };

  const handleSigFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = ev => setSigJson(ev.target?.result as string ?? '');
    reader.readAsText(f);
    setResult(null);
  };

  const handleVerify = async () => {
    if (!file || !sigJson) {
      setError('Please provide both the document and its signature file.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const signedDoc: SignedDocument = JSON.parse(sigJson);
      const res = await verifyDocument(file, signedDoc);
      setResult(res);
    } catch (e) {
      setError('Verification failed. Make sure the signature file is valid JSON.');
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const truncate = (s: string, n = 48) => s.length > n ? s.substring(0, n) + '…' : s;

  return (
    <div className="step-card">
      <div className="step-header">
        <div className="step-icon"><FileSearch size={22} /></div>
        <div>
          <h2 className="step-title">Step 3 — Verify a Document</h2>
          <p className="step-sub">Recomputes the hash and checks the RSA signature to detect any tampering</p>
        </div>
      </div>

      <div className="info-box">
        <strong>How it works:</strong> We re-hash the uploaded file and compare it to the original hash.
        Then we use the <span className="accent">public key</span> inside the signature file to cryptographically
        verify the signature — if either check fails, the document was <span className="accent">tampered with</span>.
      </div>

      {/* File upload */}
      <div className="field">
        <label className="field-label">Document to Verify</label>
        <div className={`drop-zone ${file ? 'has-file' : ''}`} onClick={() => fileRef.current?.click()}>
          <input ref={fileRef} type="file" onChange={handleFile} style={{ display: 'none' }} />
          {file ? (
            <div className="file-info">
              <span className="dot green" /><span>{file.name}</span>
              <span className="muted">({(file.size / 1024).toFixed(1)} KB)</span>
            </div>
          ) : (
            <div className="drop-hint"><Upload size={20} /><span>Click to select document</span></div>
          )}
        </div>
      </div>

      {/* Signature file */}
      <div className="field">
        <label className="field-label">Signature File (.json)</label>
        <div className={`drop-zone ${sigJson ? 'has-file' : ''}`} onClick={() => sigRef.current?.click()}>
          <input ref={sigRef} type="file" accept=".json" onChange={handleSigFile} style={{ display: 'none' }} />
          {sigJson ? (
            <div className="file-info">
              <span className="dot green" /><span>Signature file loaded</span>
            </div>
          ) : (
            <div className="drop-hint"><Upload size={20} /><span>Click to select .signature.json</span></div>
          )}
        </div>
      </div>

      {error && (
        <div className="error-box"><AlertTriangle size={16} /> {error}</div>
      )}

      <button className="btn-primary" onClick={handleVerify} disabled={loading || !file || !sigJson}>
        {loading ? 'Verifying…' : <><FileSearch size={16} /> Verify Document</>}
      </button>

      {result && (
        <div className={`result-box ${result.valid ? 'success' : 'failure'}`}>
          <div className="result-header">
            {result.valid
              ? <><ShieldCheck size={22} /> Document is AUTHENTIC &amp; UNTAMPERED</>
              : <><ShieldX size={22} /> Document has been TAMPERED or INVALID</>
            }
          </div>

          <div className="checks-grid">
            <div className={`check-item ${result.hashMatch ? 'pass' : 'fail'}`}>
              <span className="check-label">SHA-256 Hash Match</span>
              <span className="check-status">{result.hashMatch ? '✓ PASS' : '✗ FAIL'}</span>
            </div>
            <div className={`check-item ${result.signatureValid ? 'pass' : 'fail'}`}>
              <span className="check-label">RSA Signature Valid</span>
              <span className="check-status">{result.signatureValid ? '✓ PASS' : '✗ FAIL'}</span>
            </div>
          </div>

          <div className="hash-display">
            <span className="hash-label">Original Hash (from signature)</span>
            <code className={`hash-value ${!result.hashMatch ? 'red' : ''}`}>
              {truncate(result.originalHash)}
            </code>
          </div>
          <div className="hash-display">
            <span className="hash-label">Current Hash (just computed)</span>
            <code className={`hash-value ${!result.hashMatch ? 'red' : 'green'}`}>
              {truncate(result.currentHash)}
            </code>
          </div>

          <div className="hash-display">
            <span className="hash-label">Originally signed at</span>
            <code className="hash-value">{new Date(result.timestamp).toLocaleString()}</code>
          </div>

          {!result.valid && (
            <div className="tamper-warning">
              ⚠ The hashes differ — even a single changed byte produces a completely different hash.
              This is the <strong>avalanche effect</strong> of SHA-256.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
