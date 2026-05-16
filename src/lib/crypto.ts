import type { KeyPair, SignedDocument, VerificationResult } from '../types';

//  Helpers 

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function toPem(base64: string, type: 'PUBLIC KEY' | 'PRIVATE KEY'): string {
  const lines = base64.match(/.{1,64}/g) ?? [];
  return `-----BEGIN ${type}-----\n${lines.join('\n')}\n-----END ${type}-----`;
}

// Key Generation 

export async function generateKeyPair(): Promise<KeyPair> {
  const keyPair = await window.crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true, // extractable
    ['sign', 'verify']
  );

  const publicKeyDer = await window.crypto.subtle.exportKey('spki', keyPair.publicKey);
  const privateKeyDer = await window.crypto.subtle.exportKey('pkcs8', keyPair.privateKey);

  const publicKeyB64 = arrayBufferToBase64(publicKeyDer);
  const privateKeyB64 = arrayBufferToBase64(privateKeyDer);

  return {
    publicKey: keyPair.publicKey,
    privateKey: keyPair.privateKey,
    publicKeyPem: toPem(publicKeyB64, 'PUBLIC KEY'),
    privateKeyPem: toPem(privateKeyB64, 'PRIVATE KEY'),
  };
}

// Hashing 

export async function hashFile(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', buffer);
  return arrayBufferToBase64(hashBuffer);
}

export async function hashBuffer(buffer: ArrayBuffer): Promise<string> {
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', buffer);
  return arrayBufferToBase64(hashBuffer);
}

// Signing 

export async function signDocument(
  file: File,
  privateKeyPem: string
): Promise<SignedDocument> {
  // Import private key from PEM
  const pemBody = privateKeyPem
    .replace('-----BEGIN PRIVATE KEY-----', '')
    .replace('-----END PRIVATE KEY-----', '')
    .replace(/\s/g, '');

  const privateKeyDer = base64ToArrayBuffer(pemBody);
  const privateKey = await window.crypto.subtle.importKey(
    'pkcs8',
    privateKeyDer,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  // Hash the file
  const hash = await hashFile(file);

  // Sign the hash (sign the raw file bytes)
  const fileBuffer = await file.arrayBuffer();
  const signatureBuffer = await window.crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    privateKey,
    fileBuffer
  );

  // Extract public key from the private key PEM to store with the signature
  // We'll ask user to also provide the public key; but for now store it blank
  return {
    fileName: file.name,
    fileSize: file.size,
    hash,
    signature: arrayBufferToBase64(signatureBuffer),
    publicKey: '', // will be filled by the caller
    timestamp: new Date().toISOString(),
  };
}

export async function signDocumentWithKeys(
  file: File,
  privateKeyPem: string,
  publicKeyPem: string
): Promise<SignedDocument> {
  const doc = await signDocument(file, privateKeyPem);
  return { ...doc, publicKey: publicKeyPem };
}

// Verification 

export async function verifyDocument(
  file: File,
  signedDoc: SignedDocument
): Promise<VerificationResult> {
  // 1. Recompute hash of the uploaded file
  const currentHash = await hashFile(file);
  const hashMatch = currentHash === signedDoc.hash;

  // 2. Import the public key stored in the signed doc
  const pemBody = signedDoc.publicKey
    .replace('-----BEGIN PUBLIC KEY-----', '')
    .replace('-----END PUBLIC KEY-----', '')
    .replace(/\s/g, '');

  const publicKeyDer = base64ToArrayBuffer(pemBody);
  let signatureValid = false;

  try {
    const publicKey = await window.crypto.subtle.importKey(
      'spki',
      publicKeyDer,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );

    // 3. Verify the signature against the file bytes
    const fileBuffer = await file.arrayBuffer();
    const signatureBuffer = base64ToArrayBuffer(signedDoc.signature);

    signatureValid = await window.crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      publicKey,
      signatureBuffer,
      fileBuffer
    );
  } catch {
    signatureValid = false;
  }

  return {
    valid: hashMatch && signatureValid,
    hashMatch,
    signatureValid,
    originalHash: signedDoc.hash,
    currentHash,
    timestamp: signedDoc.timestamp,
    fileName: signedDoc.fileName,
  };
}

// Download helpers

export function downloadText(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadJson(content: object, filename: string) {
  const blob = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
