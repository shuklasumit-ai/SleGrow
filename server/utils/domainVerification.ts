import { promises as dns } from 'dns';
import { Domain } from '../shared/schema.js';

export interface DomainVerificationResult {
  domain: string;
  spf: {
    exists: boolean;
    record?: string;
    valid: boolean;
    issues?: string[];
    suggestedRecord?: string;
  };
  dkim: {
    exists: boolean;
    record?: string;
    valid: boolean;
    selector?: string;
    issues?: string[];
    suggestedRecord?: string;
    requiresUserInput?: boolean;
  };
  dmarc: {
    exists: boolean;
    record?: string;
    valid: boolean;
    issues?: string[];
    suggestedRecord?: string;
  };
  overall: {
    verified: boolean;
    score: number; // 0-100
    issues: string[];
    recommendations: string[];
  };
}

// Check SPF record
export async function checkSPFRecord(domain: string): Promise<{
  exists: boolean;
  record?: string;
  valid: boolean;
  issues?: string[];
  suggestedRecord?: string;
}> {
  try {
    const txtRecords = await dns.resolveTxt(domain);
    const spfRecord = txtRecords.find(record => 
      record.some(txt => txt.toLowerCase().startsWith('v=spf1'))
    );

    if (!spfRecord) {
      return {
        exists: false,
        valid: false,
        issues: ['No SPF record found'],
        suggestedRecord: `v=spf1 include:_spf.google.com include:mailgun.org include:_spf.zoho.com ~all`
      };
    }

    const spfText = spfRecord.join('');
    const issues: string[] = [];

    // Basic SPF validation
    if (!spfText.toLowerCase().includes('v=spf1')) {
      issues.push('Invalid SPF version');
    }

    if (!spfText.includes('~all') && !spfText.includes('-all') && !spfText.includes('+all')) {
      issues.push('SPF record should end with a mechanism like ~all or -all');
    }

    if (spfText.includes('+all')) {
      issues.push('Using +all allows any server to send email, which is not recommended');
    }

    return {
      exists: true,
      record: spfText,
      valid: issues.length === 0,
      issues: issues.length > 0 ? issues : undefined,
      suggestedRecord: issues.length > 0 ? `v=spf1 include:_spf.google.com include:mailgun.org include:_spf.zoho.com ~all` : undefined
    };
  } catch (error) {
    return {
      exists: false,
      valid: false,
      issues: [`DNS lookup failed: ${error}`]
    };
  }
}

// Provider-specific DKIM selectors
const PROVIDER_DKIM_SELECTORS = {
  google: ['google', 'google1', 'google2', 'google3', 'google4', 'google5'], // Google/Gmail patterns
  microsoft: ['selector1', 'selector2', 'selector2-outlook-com'], // Microsoft Office 365/Outlook patterns
  yahoo: ['default', 's1024', 's2048'], // Yahoo patterns
  zoho: ['zoho', 'default'], // Zoho patterns
  sendgrid: ['s1', 's2'], // SendGrid patterns
  mailgun: ['mailo', 'mg1'], // Mailgun patterns
  generic: ['default', 'mail', 'email', 'k1', 'k2', 's1', 's2'] // Generic/common selectors
};

// Get all possible DKIM selectors to try
function getAllDKIMSelectors(): string[] {
  const allSelectors = new Set<string>();
  Object.values(PROVIDER_DKIM_SELECTORS).forEach(selectors => {
    selectors.forEach(sel => allSelectors.add(sel));
  });
  return Array.from(allSelectors);
}

// Check DKIM record with comprehensive selector search
export async function checkDKIMRecord(domain: string, userSelector?: string): Promise<{
  exists: boolean;
  record?: string;
  valid: boolean;
  selector?: string;
  issues?: string[];
  suggestedRecord?: string;
  requiresUserInput?: boolean;
}> {
  // If user provided a specific selector, check that first
  if (userSelector) {
    try {
      const dkimDomain = `${userSelector}._domainkey.${domain}`;
      const txtRecords = await dns.resolveTxt(dkimDomain);
      const dkimRecord = txtRecords.find(record => 
        record.some(txt => txt.toLowerCase().includes('v=dkim1'))
      );

      if (dkimRecord) {
        const dkimText = dkimRecord.join('');
        const issues: string[] = [];

        if (!dkimText.toLowerCase().includes('v=dkim1')) {
          issues.push('Invalid DKIM version');
        }
        if (!dkimText.includes('p=')) {
          issues.push('DKIM record missing public key');
        }

        return {
          exists: true,
          record: dkimText,
          valid: issues.length === 0,
          selector: userSelector,
          issues: issues.length > 0 ? issues : undefined
        };
      } else {
        return {
          exists: false,
          valid: false,
          selector: userSelector,
          issues: [`No DKIM record found with selector: ${userSelector}`],
          requiresUserInput: true
        };
      }
    } catch (error) {
      return {
        exists: false,
        valid: false,
        selector: userSelector,
        issues: [`DNS lookup failed for selector ${userSelector}: ${error}`],
        requiresUserInput: true
      };
    }
  }

  // Auto-detect DKIM selector using provider-specific patterns
  const selectorsToTry = getAllDKIMSelectors();
  
  for (const selector of selectorsToTry) {
    try {
      const dkimDomain = `${selector}._domainkey.${domain}`;
      const txtRecords = await dns.resolveTxt(dkimDomain);
      const dkimRecord = txtRecords.find(record => 
        record.some(txt => txt.toLowerCase().includes('v=dkim1'))
      );
      
      if (dkimRecord) {
        const dkimText = dkimRecord.join('');
        const issues: string[] = [];

        if (!dkimText.toLowerCase().includes('v=dkim1')) {
          issues.push('Invalid DKIM version');
        }
        if (!dkimText.includes('p=')) {
          issues.push('DKIM record missing public key');
        }

        return {
          exists: true,
          record: dkimText,
          valid: issues.length === 0,
          selector: selector,
          issues: issues.length > 0 ? issues : [`Found DKIM record with selector: ${selector}`]
        };
      }
    } catch (e) {
      // Continue trying other selectors
    }
  }

  // No DKIM record found with any common selector
  return {
    exists: false,
    valid: false,
    issues: ['No DKIM record found with common selectors'],
    requiresUserInput: true,
    suggestedRecord: `DKIM Setup Guide:

1. Contact your email provider to enable DKIM:
   • Google Workspace: Admin Console → Apps → Gmail → Authenticate email
   • Office 365: Admin Center → Exchange → Protection → DKIM
   • Zoho Mail: Control Panel → Email Configuration → Domain Keys

2. Your provider will give you:
   • A DKIM selector (e.g., google, selector1, default)
   • A TXT record to add to your DNS

3. Add the DNS record:
   • Type: TXT
   • Name: [selector]._domainkey.${domain}
   • Value: v=DKIM1; k=rsa; p=[public key from provider]

4. If automatic detection fails, manually specify your DKIM selector for verification.

Common selectors by provider:
• Google/Gmail: google, google1, google2
• Microsoft 365: selector1, selector2
• Yahoo: default, s1024, s2048
• Zoho: zoho, default`
  };
}

// Check DMARC record with relaxed validation
export async function checkDMARCRecord(domain: string): Promise<{
  exists: boolean;
  record?: string;
  valid: boolean;
  issues?: string[];
  suggestedRecord?: string;
}> {
  try {
    const dmarcDomain = `_dmarc.${domain}`;
    const txtRecords = await dns.resolveTxt(dmarcDomain);
    const dmarcRecord = txtRecords.find(record => 
      record.some(txt => txt.toLowerCase().startsWith('v=dmarc1'))
    );

    if (!dmarcRecord) {
      return {
        exists: false,
        valid: false,
        issues: ['No DMARC record found'],
        suggestedRecord: `v=DMARC1; p=quarantine; rua=mailto:dmarc@${domain}; ruf=mailto:dmarc@${domain}; sp=quarantine; adkim=r; aspf=r;`
      };
    }

    const dmarcText = dmarcRecord.join('');
    const issues: string[] = [];
    const recommendations: string[] = [];

    // Basic validation - just check if it's a valid DMARC record
    if (!dmarcText.toLowerCase().includes('v=dmarc1')) {
      issues.push('Invalid DMARC version');
    }

    if (!dmarcText.includes('p=')) {
      issues.push('DMARC policy not specified');
    } else {
      const policy = dmarcText.match(/p=([^;]+)/)?.[1];
      if (policy === 'none') {
        // p=none is valid, just add as recommendation for improvement
        recommendations.push('DMARC policy is set to "none" - consider "quarantine" or "reject" for better security');
      }
    }

    // Optional fields - add as recommendations only, not validation failures
    if (!dmarcText.includes('rua=')) {
      recommendations.push('Consider adding aggregate reporting address (rua=) for DMARC reports');
    }

    if (!dmarcText.includes('ruf=')) {
      recommendations.push('Consider adding failure reporting address (ruf=) for detailed DMARC reports');
    }

    // DMARC is valid if it exists and has basic structure (v=DMARC1 and p= policy)
    const isValid = dmarcText.toLowerCase().includes('v=dmarc1') && dmarcText.includes('p=');

    return {
      exists: true,
      record: dmarcText,
      valid: isValid,
      issues: issues.length > 0 ? [...issues, ...recommendations] : recommendations,
      suggestedRecord: !isValid ? `v=DMARC1; p=quarantine; rua=mailto:dmarc@${domain}; ruf=mailto:dmarc@${domain}; sp=quarantine; adkim=r; aspf=r;` : undefined
    };
  } catch (error) {
    return {
      exists: false,
      valid: false,
      issues: [`DNS lookup failed: ${error}`],
      suggestedRecord: `v=DMARC1; p=quarantine; rua=mailto:dmarc@${domain}; ruf=mailto:dmarc@${domain}; sp=quarantine; adkim=r; aspf=r;`
    };
  }
}

// Comprehensive domain verification
export async function verifyDomain(domain: string, dkimSelector?: string): Promise<DomainVerificationResult> {
  const [spfResult, dkimResult, dmarcResult] = await Promise.all([
    checkSPFRecord(domain),
    checkDKIMRecord(domain, dkimSelector),
    checkDMARCRecord(domain)
  ]);

  const issues: string[] = [];
  const recommendations: string[] = [];
  let score = 0;

  // Calculate score and collect issues
  if (spfResult.exists && spfResult.valid) {
    score += 40;
  } else {
    issues.push('SPF record missing or invalid');
    recommendations.push('Set up an SPF record to specify which servers can send email for your domain');
  }

  if (dkimResult.exists && dkimResult.valid) {
    score += 30;
  } else {
    issues.push('DKIM record missing or invalid');
    recommendations.push('Configure DKIM signing with your email provider');
  }

  if (dmarcResult.exists && dmarcResult.valid) {
    score += 30;
  } else {
    issues.push('DMARC record missing or invalid');
    recommendations.push('Create a DMARC policy to protect your domain from spoofing');
  }

  // Additional recommendations based on findings
  if (spfResult.record && spfResult.record.includes('+all')) {
    score -= 20;
    recommendations.push('Change SPF policy from +all to ~all or -all for better security');
  }

  if (dmarcResult.record && dmarcResult.record.includes('p=none')) {
    recommendations.push('Consider upgrading DMARC policy to "quarantine" or "reject"');
  }

  // DMARC is valid if it exists (even with p=none)
  if (dmarcResult.exists && dmarcResult.valid) {
    score += 30;
  }

  const verified = score >= 70 && spfResult.exists && dkimResult.exists && dmarcResult.exists;

  return {
    domain,
    spf: spfResult,
    dkim: dkimResult,
    dmarc: dmarcResult,
    overall: {
      verified,
      score: Math.max(0, Math.min(100, score)),
      issues,
      recommendations
    }
  };
}

// Get domain verification status for display
export function getDomainVerificationStatus(result: DomainVerificationResult): {
  status: 'verified' | 'partial' | 'unverified';
  statusText: string;
  colorClass: string;
} {
  if (result.overall.verified) {
    return {
      status: 'verified',
      statusText: 'Verified',
      colorClass: 'text-green-600'
    };
  } else if (result.overall.score >= 40) {
    return {
      status: 'partial',
      statusText: 'Partially Verified',
      colorClass: 'text-yellow-600'
    };
  } else {
    return {
      status: 'unverified',
      statusText: 'Not Verified',
      colorClass: 'text-red-600'
    };
  }
}

// Extract domain from email address
export function extractDomainFromEmail(email: string): string {
  const parts = email.split('@');
  return parts.length === 2 ? parts[1] : '';
}

// Check if domain exists and is reachable
export async function checkDomainExists(domain: string): Promise<boolean> {
  try {
    await dns.resolve(domain);
    return true;
  } catch (error) {
    return false;
  }
}