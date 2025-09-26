import crypto from 'crypto';

// Use environment variable or generate a secure key (32 bytes for AES-256)
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'your-32-char-secret-key-here-12345'; // In production, use a proper 32-byte key
const ALGORITHM = 'aes-256-cbc';

export function encrypt(text: string): string {
  const iv = crypto.randomBytes(16);
  const key = crypto.scryptSync(ENCRYPTION_KEY, 'salt', 32);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  // Combine iv and encrypted data
  return iv.toString('hex') + ':' + encrypted;
}

export function decrypt(encryptedData: string): string {
  const [ivHex, encrypted] = encryptedData.split(':');
  
  if (!ivHex || !encrypted) {
    throw new Error('Invalid encrypted data format');
  }
  
  const iv = Buffer.from(ivHex, 'hex');
  const key = crypto.scryptSync(ENCRYPTION_KEY, 'salt', 32);
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}

export function encryptCredentials(credentials: any): string {
  const credentialsString = JSON.stringify(credentials);
  return encrypt(credentialsString);
}

export function decryptCredentials(encryptedCredentials: string): any {
  try {
    const decryptedString = decrypt(encryptedCredentials);
    return JSON.parse(decryptedString);
  } catch (error) {
    console.error('Failed to decrypt credentials:', error);
    return null;
  }
}

// Check if data is encrypted (contains colons indicating our format)
export function isEncrypted(data: string): boolean {
  return typeof data === 'string' && data.includes(':') && data.split(':').length === 2;
}