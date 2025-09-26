import crypto from 'crypto';

export function generateInvitationToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function createInvitationUrl(token: string, baseUrl?: string): string {
  const domain = baseUrl || process.env.REPLIT_DEV_DOMAIN || 'localhost:5000';
  // Ensure protocol is included
  const fullDomain = domain.startsWith('http') ? domain : `https://${domain}`;
  return `${fullDomain}/invitation/${token}`;
}

export function calculateExpirationDate(days: number = 3): Date {
  const expiration = new Date();
  expiration.setDate(expiration.getDate() + days);
  return expiration;
}

export function isInvitationExpired(expiresAt: Date): boolean {
  return new Date() > expiresAt;
}