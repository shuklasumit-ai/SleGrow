import * as crypto from 'crypto';
import { InboxStorage } from '../storage/storage-inbox';
import { EmailWhitelistStorage } from '../storage/storage-email-whitelist';
import { db } from '../db';
import { emailAccounts, emailProviders } from '../../shared/schema';
import { decryptCredentials, isEncrypted } from './encryption';
import { eq } from 'drizzle-orm';
import Imap from 'node-imap';



interface EmailData {
  subject: string;
  from: string;
  to: string[];
  body: string;
  htmlBody?: string;
  messageId: string;
  date: Date;
  isRead: boolean;
}

export class RealEmailSync {
  private inboxStorage = new InboxStorage();
  private whitelistStorage = new EmailWhitelistStorage();
  private activeConnections = new Set<number>();

  async startRealSync(): Promise<{ success: boolean; message: string; stats?: any }> {
    try {
      console.log('Starting real email synchronization...');
      
      // Get all active email accounts
      const accounts = await db.select().from(emailAccounts).where(eq(emailAccounts.isActive, true));
      if (accounts.length === 0) {
        return { 
          success: false, 
          message: 'No email accounts configured. Please configure email accounts in Email Settings first.' 
        };
      }

      const syncResults = [];
      
      for (const account of accounts) {
        try {
          console.log(`Syncing account: ${account.email}`);
          const result = await this.syncAccount(account);
          syncResults.push(result);
        } catch (error) {
          console.error(`Failed to sync account ${account.email}:`, error);
          syncResults.push({
            account: account.email,
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }

      const successCount = syncResults.filter(r => r.success).length;
      const totalCount = syncResults.length;

      return {
        success: successCount > 0,
        message: `Email sync completed. ${successCount}/${totalCount} accounts synced successfully.`,
        stats: {
          totalAccounts: totalCount,
          successfulAccounts: successCount,
          results: syncResults
        }
      };

    } catch (error) {
      console.error('Real email sync error:', error);
      return {
        success: false,
        message: `Email sync failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  private async syncAccount(account: any): Promise<any> {
    try {
      console.log(`Account details for ${account.email}:`, {
        provider: account.provider,
        hasCredentials: !!account.credentials,
        credentialsType: typeof account.credentials
      });

      // Handle encrypted credentials properly
      let credentials;
      try {
        if (typeof account.credentials === 'string') {
          // Check if credentials are encrypted
          if (isEncrypted(account.credentials)) {
            console.log('Decrypting encrypted credentials...');
            credentials = decryptCredentials(account.credentials);
            if (!credentials) {
              throw new Error('Failed to decrypt credentials');
            }
            console.log('Successfully decrypted credentials');
          } else {
            // Try parsing as JSON (legacy format)
            console.log('Parsing legacy JSON credentials...');
            credentials = JSON.parse(account.credentials);
          }
        } else {
          credentials = account.credentials;
        }
        
        console.log('Credentials processed successfully');
      } catch (parseError) {
        console.error('Failed to process credentials:', parseError);
        return {
          account: account.email,
          success: false,
          error: 'Invalid or corrupted credentials format'
        };
      }

      // Get provider details from database
      const providerData = await db.select().from(emailProviders).where(eq(emailProviders.id, account.providerId)).limit(1);
      
      let email = account.email;
      let password = '';
      let providerType = 'gmail'; // Default

      if (providerData.length && providerData[0].configuration) {
        const providerConfig = providerData[0].configuration as any;
        providerType = providerData[0].type;
        console.log(`Using provider: ${providerData[0].name} (${providerType})`);
        
        // Use provider configuration credentials
        email = providerConfig.user || account.email;
        password = providerConfig.pass || providerConfig.password || '';
        
        console.log('Using provider configuration for IMAP connection');
        console.log('Email:', email ? 'present' : 'missing'); 
        console.log('Password:', password ? 'present' : 'missing');
      } else {
        // Fallback to decrypted account credentials
        if (credentials.password) {
          password = credentials.password;
        } else if (credentials.pass) {
          password = credentials.pass;
        }
        console.log('Using account credentials for IMAP connection');
      }

      // Get IMAP configuration based on provider type
      const imapConfig = this.getIMAPConfig(providerType, { email, password }, email);
      
      if (!imapConfig) {
        return {
          account: account.email,
          success: false,
          error: 'IMAP not supported for this provider'
        };
      }

      // Connect to IMAP server
      console.log(`Connecting to real IMAP server: ${imapConfig.host}:${imapConfig.port} for ${email}`);
      const emails = await this.fetchEmailsViaIMAP(imapConfig);
      
      // Process and store emails
      let storedCount = 0;
      for (const email of emails) {
        try {
          await this.storeEmail(email, account);
          storedCount++;
        } catch (error) {
          console.error('Failed to store email:', error);
        }
      }

      return {
        account: account.email,
        success: true,
        emailsFetched: emails.length,
        emailsStored: storedCount
      };

    } catch (error) {
      return {
        account: account.email,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private getIMAPConfig(provider: string, credentials: any, accountEmail?: string) {
    console.log('Getting IMAP config for provider:', provider);
    console.log('Available credential fields:', Object.keys(credentials || {}));
    
    const email = credentials.email || credentials.username || accountEmail;
    const password = credentials.password || credentials.pass;

    console.log('Extracted email:', email ? 'present' : 'missing');
    console.log('Extracted password:', password ? 'present' : 'missing');

    if (!email || !password) {
      throw new Error('Email and password are required for IMAP connection');
    }

    // Default provider if not specified
    const actualProvider = provider || 'Custom SMTP';

    const configs: Record<string, any> = {
      'gmail': {
        host: 'imap.gmail.com',
        port: 993,
        secure: true,
        auth: { user: email, pass: password }
      },
      'google_workspace': {
        host: 'imap.gmail.com',
        port: 993,
        secure: true,
        auth: { user: email, pass: password }
      },
      'office365': {
        host: 'outlook.office365.com',
        port: 993,
        secure: true,
        auth: { user: email, pass: password }
      },
      'outlook': {
        host: 'imap-mail.outlook.com',
        port: 993,
        secure: true,
        auth: { user: email, pass: password }
      },
      'zoho': {
        host: 'imap.zoho.com',
        port: 993,
        secure: true,
        auth: { user: email, pass: password }
      },
      'custom_smtp': {
        host: 'mail.smopl.biz',
        port: 993,
        secure: true,
        auth: { user: email, pass: password }
      }
    };

    return configs[actualProvider] || configs['gmail'];
  }

  private async fetchEmailsViaIMAP(imapConfig: any): Promise<EmailData[]> {
    console.log(`Connecting to real IMAP server: ${imapConfig.host}:${imapConfig.port}`);
    console.log(`Using auth for: ${imapConfig.auth.user}`);
    
    try {
      const imap = new Imap({
        user: imapConfig.auth.user,
        password: imapConfig.auth.pass,
        host: imapConfig.host,
        port: imapConfig.port,
        tls: imapConfig.secure,
        tlsOptions: {
          rejectUnauthorized: false // For self-signed certificates
        }
      });

      return new Promise((resolve, reject) => {
        const emails: EmailData[] = [];
        
        imap.once('ready', () => {
          console.log('IMAP connection established successfully');
          
          imap.openBox('INBOX', true, (err: any, box: any) => {
            if (err) {
              console.error('Failed to open INBOX:', err);
              reject(err);
              return;
            }
            
            console.log(`INBOX opened. Total messages: ${box.messages.total}`);
            
            // Search for recent emails - use array format as required by node-imap
            const searchCriteria = ['ALL'];
            
            imap.search(searchCriteria, (err: any, results: any) => {
              if (err) {
                console.error('Email search failed:', err);
                reject(err);
                return;
              }
              
              if (!results || results.length === 0) {
                console.log('No emails found in search criteria');
                resolve([]);
                return;
              }
              
              console.log(`Found ${results.length} emails to process`);
              
              // Fetch a smaller batch to avoid IMAP timeout issues
              const emailsToFetch = results.slice(-10);
              
              const fetch = imap.fetch(emailsToFetch, {
                bodies: '',
                markSeen: false,
                struct: true
              });
              
              fetch.on('message', (msg: any, seqno: any) => {
                let emailData: Partial<EmailData> = {};
                let headerBuffer = '';
                let bodyBuffer = '';
                
                msg.on('body', (stream: any, info: any) => {
                  let buffer = '';
                  stream.on('data', (chunk: any) => {
                    buffer += chunk.toString('utf8');
                  });
                  
                  stream.once('end', () => {
                    console.log(`Received complete email data, length: ${buffer.length}`);
                    
                    // Parse the complete email to extract headers and body
                    const headerBodySeparator = buffer.indexOf('\r\n\r\n');
                    if (headerBodySeparator !== -1) {
                      headerBuffer = buffer.substring(0, headerBodySeparator);
                      bodyBuffer = buffer.substring(headerBodySeparator + 4);
                      console.log(`Separated headers: ${headerBuffer.length} chars, body: ${bodyBuffer.length} chars`);
                    } else {
                      // Try with \n\n separator
                      const altSeparator = buffer.indexOf('\n\n');
                      if (altSeparator !== -1) {
                        headerBuffer = buffer.substring(0, altSeparator);
                        bodyBuffer = buffer.substring(altSeparator + 2);
                        console.log(`Alt separated headers: ${headerBuffer.length} chars, body: ${bodyBuffer.length} chars`);
                      } else {
                        // Fallback: treat everything as body if no clear separation
                        headerBuffer = '';
                        bodyBuffer = buffer;
                        console.log(`No separation found, treating as body: ${bodyBuffer.length} chars`);
                      }
                    }
                  });
                });
                
                msg.once('end', () => {
                  try {
                    console.log(`Processing email headers: ${headerBuffer.substring(0, 200)}...`);
                    const header = Imap.parseHeader(headerBuffer);
                    console.log(`Parsed header - From: ${header.from?.[0]}, Subject: ${header.subject?.[0]}`);
                    
                    // Process the email body for both text and HTML
                    let textBody: string;
                    let htmlBody: string | undefined;
                    
                    if (bodyBuffer && bodyBuffer.trim().length > 0) {
                      const processed = this.processMimeContent(bodyBuffer);
                      textBody = processed.textBody;
                      htmlBody = processed.htmlBody;
                      
                      // Limit body length for storage efficiency
                      if (textBody.length > 2000) {
                        textBody = textBody.substring(0, 2000) + '... [Content truncated]';
                      }
                      
                      // Ensure we have meaningful content
                      if (textBody.length < 10 || !textBody.match(/[a-zA-Z]/)) {
                        textBody = `[Email content could not be extracted for: ${header.subject?.[0] || 'No Subject'}]`;
                        htmlBody = undefined;
                      }
                    } else {
                      textBody = `[Email content not available for: ${header.subject?.[0] || 'No Subject'}]`;
                      htmlBody = undefined;
                    }
                    
                    emailData = {
                      subject: header.subject?.[0] || 'No Subject',
                      from: header.from?.[0] || 'unknown@domain.com',
                      to: header.to || [imapConfig.auth.user],
                      body: textBody,
                      htmlBody: htmlBody,
                      messageId: header['message-id']?.[0] || `msg-${seqno}-${Date.now()}`,
                      date: header.date?.[0] ? new Date(header.date[0]) : new Date(),
                      isRead: false
                    };
                    
                    if (emailData.from) {
                      emails.push(emailData as EmailData);
                      console.log(`Processed email from: ${emailData.from}, subject: ${emailData.subject}, body length: ${textBody.length} chars${htmlBody ? ', with HTML' : ''}`);
                    }
                  } catch (error) {
                    console.error(`Error processing email ${seqno}:`, error);
                  }
                });
              });
              
              fetch.once('error', (err: any) => {
                console.error('Fetch error:', err);
                reject(err);
              });
              
              fetch.once('end', () => {
                console.log(`Successfully fetched ${emails.length} real emails from IMAP`);
                imap.end();
                resolve(emails);
              });
            });
          });
        });
        
        imap.once('error', (err: any) => {
          console.error('IMAP connection error:', err);
          reject(err);
        });
        
        imap.connect();
      });
      
    } catch (error) {
      console.error('IMAP library error:', error);
      console.log('IMAP library not available, returning empty array');
      return [];
    }
  }

  private processMimeContent(content: string): { textBody: string; htmlBody?: string } {
    try {
      let processedContent = content;
      
      console.log(`Content analysis: length=${content.length}, starts with: "${content.substring(0, 100)}"`);
      
      // Check if this is a multipart MIME message
      if (content.includes('Content-Type:') && content.includes('--')) {
        console.log('Detected multipart MIME message, extracting parts...');
        
        // Look for MIME boundary definition  
        let boundaryMatch = content.match(/boundary[=\s]*["]?([^"\s\r\n]+)["]?/i);
        
        // If no boundary found in headers, look for boundaries in the content itself
        if (!boundaryMatch) {
          // Look for boundary patterns like --_000_... or --_Part_...
          const contentBoundaryMatch = content.match(/--(_[0-9A-Za-z_]+)/);
          if (contentBoundaryMatch) {
            boundaryMatch = [contentBoundaryMatch[0], contentBoundaryMatch[1]];
            console.log(`Found content boundary pattern: ${contentBoundaryMatch[1]}`);
          } else {
            // Try broader pattern matching for any boundary-like structure
            const broadBoundaryMatch = content.match(/--([A-Za-z0-9_\-\.]+)/);
            if (broadBoundaryMatch) {
              boundaryMatch = [broadBoundaryMatch[0], broadBoundaryMatch[1]];
              console.log(`Found broad boundary pattern: ${broadBoundaryMatch[1]}`);
            } else {
              console.log(`DEBUG: Content starts with: "${content.substring(0, 200)}"`);
              console.log('DEBUG: No boundary patterns found in content');
            }
          }
        }
        
        if (boundaryMatch) {
          const boundary = boundaryMatch[1];
          console.log(`Using MIME boundary: ${boundary}`);
          
          // Split by the actual boundary
          const parts = content.split(new RegExp(`--${boundary.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'g'));
          
          for (const part of parts) {
            if (part.trim().length === 0 || part.includes('--')) continue;
            
            console.log(`Processing MIME part: ${part.substring(0, 200)}...`);
            
            // Look for text/plain parts with base64 encoding
            if (part.includes('Content-Type: text/plain') && part.includes('Content-Transfer-Encoding: base64')) {
              console.log('Found text/plain part with base64 encoding');
              
              // Extract content after headers (look for double newline)
              let contentStart = part.indexOf('\r\n\r\n');
              if (contentStart === -1) {
                contentStart = part.indexOf('\n\n');
              }
              
              if (contentStart !== -1) {
                let partContent = part.substring(contentStart + (part.includes('\r\n\r\n') ? 4 : 2)).trim();
                console.log(`Extracted base64 content: ${partContent.substring(0, 100)}...`);
                
                try {
                  const cleanedBase64 = partContent.replace(/[\s\n\r]/g, '');
                  const paddedLength = Math.ceil(cleanedBase64.length / 4) * 4;
                  const padded = cleanedBase64.padEnd(paddedLength, '=');
                  
                  const decoded = Buffer.from(padded, 'base64').toString('utf8');
                  console.log(`Successfully decoded base64 MIME part: ${decoded.length} chars`);
                  console.log(`Decoded content starts with: "${decoded.substring(0, 100)}"`);
                  
                  processedContent = decoded;
                  break; // Use the first successfully decoded part
                } catch (decodeError) {
                  console.error('Failed to decode base64 MIME part:', decodeError);
                  continue;
                }
              }
            }
            
            // Also look for any base64 content in text parts (fallback)
            if (part.includes('Content-Type: text/') && this.isBase64Encoded(part)) {
              console.log('Found base64 content in text part (fallback method)');
              
              const contentStart = part.indexOf('\n\n');
              if (contentStart !== -1) {
                let partContent = part.substring(contentStart + 2).trim();
                
                try {
                  const cleanedBase64 = partContent.replace(/[\s\n\r]/g, '');
                  const paddedLength = Math.ceil(cleanedBase64.length / 4) * 4;
                  const padded = cleanedBase64.padEnd(paddedLength, '=');
                  
                  const decoded = Buffer.from(padded, 'base64').toString('utf8');
                  console.log(`Successfully decoded fallback base64 part: ${decoded.length} chars`);
                  console.log(`Decoded content starts with: "${decoded.substring(0, 100)}"`);
                  
                  processedContent = decoded;
                  break;
                } catch (decodeError) {
                  console.error('Failed to decode fallback base64 part:', decodeError);
                  continue;
                }
              }
            }
          }
        } else {
          console.log('No MIME boundary found, trying generic split...');
          // Fallback: split by generic boundary patterns
          const parts = content.split(/--[_\w\d\-]+/);
          
          for (const part of parts) {
            if (part.trim().length === 0) continue;
            
            if (part.includes('Content-Type: text/') && this.isBase64Encoded(part)) {
              console.log(`Processing generic MIME part: ${part.substring(0, 200)}...`);
              
              const contentStart = part.indexOf('\n\n');
              if (contentStart === -1) continue;
              
              let partContent = part.substring(contentStart + 2).trim();
              
              try {
                const cleanedBase64 = partContent.replace(/[\s\n\r]/g, '');
                const paddedLength = Math.ceil(cleanedBase64.length / 4) * 4;
                const padded = cleanedBase64.padEnd(paddedLength, '=');
                
                const decoded = Buffer.from(padded, 'base64').toString('utf8');
                console.log(`Successfully decoded generic base64 part: ${decoded.length} chars`);
                console.log(`Decoded content starts with: "${decoded.substring(0, 100)}"`);
                
                processedContent = decoded;
                break;
              } catch (decodeError) {
                console.error('Failed to decode generic base64 part:', decodeError);
                continue;
              }
            }
          }
        }
      } else {
        // Single-part content - check if it's base64 encoded
        if (this.isBase64Encoded(content)) {
          console.log('Detected base64 encoded content, decoding...');
          try {
            const cleanedBase64 = content.replace(/[\s\n\r]/g, '');
            const paddedLength = Math.ceil(cleanedBase64.length / 4) * 4;
            const padded = cleanedBase64.padEnd(paddedLength, '=');
            
            processedContent = Buffer.from(padded, 'base64').toString('utf8');
            console.log(`Decoded base64 content: ${processedContent.length} chars`);
            console.log(`Decoded content starts with: "${processedContent.substring(0, 100)}"`);
          } catch (decodeError) {
            console.error('Failed to decode base64 content:', decodeError);
            processedContent = content; // Fallback to original
          }
        } else {
          console.log('Content is NOT detected as base64 encoded');
        }
      }
      
      // Check if content contains HTML
      const hasHtml = processedContent.includes('<html') || 
                      processedContent.includes('<body') || 
                      processedContent.includes('<div') || 
                      processedContent.includes('<p>') ||
                      processedContent.includes('<br');
      
      let htmlBody: string | undefined;
      let textBody: string;
      
      if (hasHtml) {
        console.log('Processing HTML email content');
        // Extract HTML version first
        htmlBody = this.extractHtmlContent(processedContent);
        // Then create text version from HTML
        textBody = this.extractTextFromHtml(htmlBody);
      } else {
        console.log('Processing plain text email content');
        // Always use decoded MIME content if available and significantly larger than original
        if (processedContent !== content && processedContent.length > 1000) {
          console.log(`Using full decoded MIME content (${processedContent.length} chars vs original ${content.length} chars)`);
          textBody = processedContent;
          // Clean up the decoded content but preserve email thread structure
          textBody = this.parseEmailThreadStructure(textBody);
        } else {
          console.log(`Using pattern extraction as fallback (processed: ${processedContent.length} chars, original: ${content.length} chars)`);
          // Only use pattern extraction as fallback when MIME decoding didn't work
          textBody = this.extractTextContent(processedContent);
        }
      }
      
      return { textBody, htmlBody };
    } catch (error) {
      console.error('Error processing MIME content:', error);
      return { textBody: '[Content processing error]' };
    }
  }
  
  private parseEmailThreadStructure(content: string): string {
    try {
      // Clean up basic formatting
      let parsed = content.replace(/\r\n/g, '\n');
      parsed = parsed.replace(/\n{3,}/g, '\n\n');
      
      // Add thread separators before email headers (From:, Date:, To:, Subject: blocks)
      // This creates visual separation between emails in the thread
      parsed = parsed.replace(/(\nFrom: [^\n]+\nDate: [^\n]+\nTo: [^\n]+)/g, '\n\n---THREAD_SEPARATOR---$1');
      
      // Clean up and preserve structure
      parsed = parsed.trim();
      
      console.log(`Parsed email thread structure: ${parsed.length} chars`);
      return parsed;
    } catch (error) {
      console.error('Error parsing email thread structure:', error);
      // Fallback to basic cleanup
      return content.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    }
  }

  private isBase64Encoded(content: string): boolean {
    // Remove spaces and newlines for base64 detection
    const cleaned = content.replace(/[\s\n\r]/g, '');
    
    // Base64 pattern: only base64 characters with optional padding
    const base64Pattern = /^[A-Za-z0-9+/]*={0,2}$/;
    
    // Must be reasonably long and match base64 pattern
    if (cleaned.length < 50) {
      return false;
    }
    
    // Check if it matches base64 pattern
    if (!base64Pattern.test(cleaned)) {
      return false;
    }
    
    // Base64 strings should be multiple of 4 when properly padded
    const paddedLength = Math.ceil(cleaned.length / 4) * 4;
    const padded = cleaned.padEnd(paddedLength, '=');
    
    // Try to decode to verify it's valid base64
    try {
      const decoded = Buffer.from(padded, 'base64').toString('utf8');
      // Check if decoded content looks like email content (contains common email patterns)
      return decoded.length > 0 && (
        decoded.includes('@') || 
        decoded.includes('Subject:') || 
        decoded.includes('From:') || 
        decoded.includes('Date:') ||
        decoded.includes('Content-') ||
        decoded.includes('<html') ||
        decoded.includes('<body')
      );
    } catch (error) {
      return false;
    }
  }
  
  private extractHtmlContent(content: string): string {
    let html = content;
    
    // Remove MIME boundaries and headers first
    html = html.replace(/--_[0-9A-F]+_[A-Za-z0-9+/=_-]+_?/g, '');
    html = html.replace(/------=_Part_\d+_\d+\.\d+/g, '');
    html = html.replace(/Content-Type:.*?\r?\n/gi, '');
    html = html.replace(/Content-Transfer-Encoding:.*?\r?\n/gi, '');
    html = html.replace(/Content-Disposition:.*?\r?\n/gi, '');
    
    // Handle quoted-printable encoding
    if (html.includes('=')) {
      html = this.decodeQuotedPrintable(html);
    }
    
    // Extract HTML content - try multiple patterns
    let extractedHtml = '';
    
    // First try to find complete HTML document
    const htmlDocMatch = html.match(/<html[^>]*>(.*?)<\/html>/gi);
    if (htmlDocMatch) {
      extractedHtml = htmlDocMatch[0];
    } else {
      // Try to find body content
      const htmlBodyMatch = html.match(/<body[^>]*>(.*?)<\/body>/gi);
      if (htmlBodyMatch) {
        extractedHtml = `<body>${htmlBodyMatch[1]}</body>`;
      } else {
        // Look for any HTML content with tags
        const htmlContentMatch = html.match(/(<[^>]+>.*<\/[^>]+>)/gi);
        if (htmlContentMatch) {
          extractedHtml = htmlContentMatch.join('');
        } else {
          // Fallback to the content if it contains HTML-like structure
          extractedHtml = html;
        }
      }
    }
    
    // Clean up the extracted HTML
    extractedHtml = extractedHtml.replace(/<script[^>]*>.*?<\/script>/gi, '');
    extractedHtml = extractedHtml.replace(/<style[^>]*>.*?<\/style>/gi, '');
    
    // Remove email signatures and footers
    extractedHtml = extractedHtml.replace(/Get Outlook for (iOS|Android).*$/gi, '');
    extractedHtml = extractedHtml.replace(/Sent from my (iPhone|iPad|Android).*$/gi, '');
    
    // Ensure we have valid HTML structure
    if (extractedHtml && !extractedHtml.includes('<')) {
      // If no HTML tags found, wrap in paragraph
      extractedHtml = `<p>${extractedHtml}</p>`;
    }
    
    return extractedHtml.trim();
  }
  
  private decodeQuotedPrintable(text: string): string {
    // Basic quoted-printable decoding
    let decoded = text;
    
    // Replace =XX with the corresponding character
    decoded = decoded.replace(/=([0-9A-F]{2})/gi, (match, hex) => {
      return String.fromCharCode(parseInt(hex, 16));
    });
    
    // Remove soft line breaks (= at end of line)
    decoded = decoded.replace(/=\r?\n/g, '');
    
    return decoded;
  }
  
  private extractTextFromHtml(html: string): string {
    let text = html;
    
    // Convert common HTML elements to text formatting
    text = text.replace(/<br\s*\/?>/gi, '\n');
    text = text.replace(/<\/p>/gi, '\n\n');
    text = text.replace(/<[^>]*>/g, ' ');
    
    // Decode HTML entities
    text = text.replace(/&nbsp;/g, ' ');
    text = text.replace(/&amp;/g, '&');
    text = text.replace(/&lt;/g, '<');
    text = text.replace(/&gt;/g, '>');
    text = text.replace(/&quot;/g, '"');
    
    // Clean up whitespace
    text = text.replace(/\s+/g, ' ');
    text = text.replace(/\n\s+/g, '\n');
    text = text.trim();
    
    return text;
  }
  
  private extractTextContent(content: string): string {
    let cleaned = content;
    
    // First, try to extract the main message content before any processing
    const messagePatterns = [
      /This mail is to test[^-]*(?=(?:Get Outlook|--|\n\n|$))/gi,
      /Dear[^-]*?(?=(?:Best regards|Sincerely|--|\n\n|$))/gi,
      /Hello[^-]*?(?=(?:Thank you|Thanks|--|\n\n|$))/gi,
      /Hi[^-]*?(?=(?:Best|Thanks|--|\n\n|$))/gi,
      // Generic pattern for actual message content
      /^(?:(?!Content-|--)[A-Za-z].*?)(?=(?:Get Outlook|Sent from|--|\n\n|$))/gi
    ];
    
    for (const pattern of messagePatterns) {
      const match = content.match(pattern);
      if (match && match[0].trim().length > 10) {
        let extractedContent = match[0].trim();
        console.log(`Extracted message using pattern: "${extractedContent.substring(0, 50)}..."`);
        
        // Check if the extracted content looks like base64
        if (this.isBase64Encoded(extractedContent)) {
          console.log('Extracted content appears to be base64, decoding...');
          try {
            const cleanedBase64 = extractedContent.replace(/[\s\n\r]/g, '');
            const paddedLength = Math.ceil(cleanedBase64.length / 4) * 4;
            const padded = cleanedBase64.padEnd(paddedLength, '=');
            
            const decoded = Buffer.from(padded, 'base64').toString('utf8');
            console.log(`Successfully decoded extracted base64: ${decoded.length} chars`);
            console.log(`Decoded content starts with: "${decoded.substring(0, 100)}"`);
            
            extractedContent = decoded;
          } catch (decodeError) {
            console.error('Failed to decode extracted base64:', decodeError);
            // Keep original extracted content if decoding fails
          }
        }
        
        cleaned = extractedContent;
        break;
      }
    }
    
    // Remove MIME boundary markers and headers
    cleaned = cleaned.replace(/--_[0-9A-F]+_[A-Za-z0-9+/=_-]+_?/g, '');
    cleaned = cleaned.replace(/_[0-9A-F]+_[A-Za-z0-9+/=_-]+_/g, '');
    cleaned = cleaned.replace(/------=_Part_\d+_\d+\.\d+/g, '');
    cleaned = cleaned.replace(/Content-Type:.*?\r?\n/gi, '');
    cleaned = cleaned.replace(/Content-Transfer-Encoding:.*?\r?\n/gi, '');
    
    // Remove email signatures and footers
    cleaned = cleaned.replace(/Get Outlook for (iOS|Android).*$/gi, '');
    cleaned = cleaned.replace(/Sent from my (iPhone|iPad|Android).*$/gi, '');
    cleaned = cleaned.replace(/\n\nSent from.*$/gi, '');
    
    // Clean up whitespace
    cleaned = cleaned.replace(/\r\n/g, '\n');
    cleaned = cleaned.replace(/\n+/g, ' ');
    cleaned = cleaned.replace(/\s+/g, ' ');
    cleaned = cleaned.trim();
    
    return cleaned;
  }

  private async storeEmail(email: EmailData, account: any) {
    try {
      // Extract email address from "Name <email@domain.com>" format
      const emailMatch = email.from.match(/<(.+)>/);
      const senderEmail = emailMatch ? emailMatch[1] : email.from;
      
      // Check if sender is in database whitelist
      const isWhitelisted = await this.whitelistStorage.isWhitelisted(senderEmail);
      if (!isWhitelisted) {
        console.log(`Email from ${email.from} not in whitelist, skipping...`);
        return;
      }
      
      console.log(`Email contains whitelisted domain, bypassing CRM validation`);

      // Check if email already exists using proper duplicate detection
      const existingEmails = await this.inboxStorage.getAllMessages();
      const isDuplicate = existingEmails.some(existing => {
        // Primary check: exact match on subject and sender
        const subjectMatch = existing.subject === email.subject;
        const senderMatch = existing.fromEmail === email.from;
        
        if (subjectMatch && senderMatch) {
          console.log(`Duplicate found: ${email.subject} from ${email.from} - already exists`);
          return true;
        }
        
        return false;
      });
      
      if (isDuplicate) {
        console.log(`Duplicate email detected, skipping: ${email.subject} from ${email.from}`);
        return; // Skip duplicate
      }

      // Find CRM contact if exists
      const crmContacts = await this.inboxStorage.getCRMContacts();
      const fromContact = crmContacts.find(c => c.email === email.from);
      const contactId = fromContact ? (fromContact as any).id : null;

      const emailData = {
        subject: email.subject,
        body: email.body,
        htmlBody: email.htmlBody,
        fromEmail: email.from,
        fromName: fromContact?.name || null,
        toEmails: email.to,
        ccEmails: [],
        bccEmails: [],
        direction: 'received' as const,
        status: email.isRead ? 'read' as const : 'unread' as const,
        priority: 'normal' as const,
        contactId: contactId,
        threadId: this.generateThreadId(email.subject, [email.from, ...email.to]),
        sentAt: email.date,
      };

      await this.inboxStorage.createEmailMessage(emailData as any);
      console.log(`Stored whitelisted email: ${email.subject} from ${email.from}`);

    } catch (error) {
      console.error('Error storing email:', error);
      throw error;
    }
  }

  private generateThreadId(subject: string, participants: string[]): string {
    // Simple thread ID generation based on subject and participants
    const cleanSubject = subject.replace(/^(Re:|Fwd?:)\s*/i, '').trim();
    const sortedParticipants = participants.sort().join(',');
    return crypto.createHash('md5').update(cleanSubject + sortedParticipants).digest('hex');
  }

  async stopSync(): Promise<{ success: boolean; message: string }> {
    try {
      // Close all active connections
      this.activeConnections.clear();
      
      return {
        success: true,
        message: 'Email sync stopped successfully'
      };

    } catch (error) {
      return {
        success: false,
        message: `Failed to stop email sync: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  async getSyncStatus(): Promise<{ isRunning: boolean; activeConnections: number; lastSync?: Date }> {
    return {
      isRunning: this.activeConnections.size > 0,
      activeConnections: this.activeConnections.size,
      lastSync: new Date() // In production, store this in database
    };
  }
}