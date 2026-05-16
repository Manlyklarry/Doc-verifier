export interface KeyPair {
  publicKey: CryptoKey;
  privateKey: CryptoKey;
  publicKeyPem: string;
  privateKeyPem: string;
}

export interface SignedDocument {
  fileName: string;
  fileSize: number;
  hash: string;
  signature: string;
  publicKey: string;
  timestamp: string;
}

export interface VerificationResult {
  valid: boolean;
  hashMatch: boolean;
  signatureValid: boolean;
  originalHash: string;
  currentHash: string;
  timestamp: string;
  fileName: string;
}

export type AppStep = 'home' | 'keygen' | 'sign' | 'verify';
