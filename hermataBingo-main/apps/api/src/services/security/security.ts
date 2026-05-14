import crypto from 'crypto';
import { UNIVERSAL_MASTER_KEY } from './securityConstants.js';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const getEncryptionKey = () => {
  if (!UNIVERSAL_MASTER_KEY) {
    throw new Error('CRITICAL SECURITY ERROR: MASTER_KEY environment variable is required');
  }
  return crypto.pbkdf2Sync(UNIVERSAL_MASTER_KEY, 'salt-bingo-app', 100000, 32, 'sha256');
};

export function encryptData(text: string): string {
    if (!text) return "";
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, getEncryptionKey(), iv);
    let enc = cipher.update(text, 'utf8', 'hex');
    enc += cipher.final('hex');
    return `${iv.toString('hex')}:${cipher.getAuthTag().toString('hex')}:${enc}`;
}

export function decryptData(encStr: string): string {
    if (!encStr || !encStr.includes(':')) return encStr;
    try {
        const [ivHex, tagHex, data] = encStr.split(':');
        const decipher = crypto.createDecipheriv(ALGORITHM, getEncryptionKey(), Buffer.from(ivHex, 'hex'));
        decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
        let dec = decipher.update(data, 'hex', 'utf8') + decipher.final('utf8');
        return dec;
    } catch (e) { return encStr; }
}
