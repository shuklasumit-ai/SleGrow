import nodemailer from 'nodemailer';
import { decryptCredentials, isEncrypted } from './encryption';

export const EMAIL_PROVIDER_CONFIGS = {
  gmail: {
    name: 'Gmail',
    type: 'gmail',
    smtpHost: 'smtp.gmail.com',
    smtpPort: 587,
    secure: false,
    authType: 'app_password',
    requiresOAuth: false,
    setupGuide: {
      title: 'Gmail Setup',
      steps: [
        'Enable 2-factor authentication in your Google account',
        'Go to Google Account settings → Security → 2-Step Verification',
        'Click on "App passwords" and generate a new app password',
        'Use your Gmail address as username and the app password as password'
      ],
      fields: [
        { name: 'host', label: 'SMTP Host', type: 'text', required: true },
        { name: 'port', label: 'SMTP Port', type: 'number', required: true },
        { name: 'user', label: 'Email Address', type: 'email', required: true },
        { name: 'pass', label: 'App Password', type: 'password', required: true },
        { name: 'secure', label: 'Use SSL/TLS', type: 'checkbox', required: false }
      ]
    }
  },
  google_workspace: {
    name: 'Google Workspace',
    type: 'google_workspace', 
    smtpHost: 'smtp.gmail.com',
    smtpPort: 587,
    secure: false,
    authType: 'app_password',
    requiresOAuth: false,
    setupGuide: {
      title: 'Google Workspace Setup',
      steps: [
        'Enable 2-factor authentication in your Google Workspace account',
        'Go to Google Admin Console → Security → API controls',
        'Enable "Less secure app access" or use App Passwords',
        'Generate an app password for your workspace email',
        'Use your workspace email address and the app password'
      ],
      fields: [
        { name: 'host', label: 'SMTP Host', type: 'text', required: true },
        { name: 'port', label: 'SMTP Port', type: 'number', required: true },
        { name: 'user', label: 'Workspace Email', type: 'email', required: true },
        { name: 'pass', label: 'App Password', type: 'password', required: true },
        { name: 'secure', label: 'Use SSL/TLS', type: 'checkbox', required: false }
      ]
    }
  },
  office365: {
    name: 'Microsoft Office 365',
    type: 'office365',
    smtpHost: 'smtp-mail.outlook.com',
    smtpPort: 587,
    secure: false,
    authType: 'password',
    requiresOAuth: false,
    setupGuide: {
      title: 'Office 365 Setup',
      steps: [
        'Ensure your Office 365 account has SMTP AUTH enabled',
        'Go to Microsoft 365 admin center → Users → Active users',
        'Select your user and enable "Authenticated SMTP"',
        'Use your Office 365 email and password for authentication'
      ],
      fields: [
        { name: 'host', label: 'SMTP Host', type: 'text', required: true },
        { name: 'port', label: 'SMTP Port', type: 'number', required: true },
        { name: 'user', label: 'Office 365 Email', type: 'email', required: true },
        { name: 'pass', label: 'Password', type: 'password', required: true },
        { name: 'secure', label: 'Use STARTTLS', type: 'checkbox', required: false }
      ]
    }
  },
  outlook: {
    name: 'Outlook.com',
    type: 'outlook',
    smtpHost: 'smtp.live.com',
    smtpPort: 587,
    secure: false,
    authType: 'password',
    requiresOAuth: false,
    setupGuide: {
      title: 'Outlook.com Setup',
      steps: [
        'Go to Outlook.com account settings',
        'Navigate to Mail → Sync email',
        'Enable "Let apps that use SMTP AUTH send email"',
        'Use your Outlook.com email and password for authentication'
      ],
      fields: [
        { name: 'host', label: 'SMTP Host', type: 'text', required: true },
        { name: 'port', label: 'SMTP Port', type: 'number', required: true },
        { name: 'user', label: 'Outlook Email', type: 'email', required: true },
        { name: 'pass', label: 'Password', type: 'password', required: true },
        { name: 'secure', label: 'Use STARTTLS', type: 'checkbox', required: false }
      ]
    }
  },
  zoho: {
    name: 'Zoho Mail',
    type: 'zoho',
    smtpHost: 'smtp.zoho.com',
    smtpPort: 587,
    secure: false,
    authType: 'password',
    requiresOAuth: false,
    setupGuide: {
      title: 'Zoho Mail Setup',
      steps: [
        'Log in to your Zoho Mail account',
        'Go to Settings → Mail Accounts → IMAP/POP Access',
        'Enable "IMAP/POP Access" for your account',
        'Use your Zoho email address and password for SMTP authentication'
      ],
      fields: [
        { name: 'host', label: 'SMTP Host', type: 'text', required: true },
        { name: 'port', label: 'SMTP Port', type: 'number', required: true },
        { name: 'user', label: 'Zoho Email', type: 'email', required: true },
        { name: 'pass', label: 'Password', type: 'password', required: true },
        { name: 'secure', label: 'Use STARTTLS', type: 'checkbox', required: false }
      ]
    }
  },
  custom_smtp: {
    name: 'Custom SMTP',
    type: 'custom_smtp',
    smtpHost: 'custom',
    smtpPort: 587,
    secure: false,
    authType: 'password',
    requiresOAuth: false,
    setupGuide: {
      title: 'Custom SMTP Setup',
      steps: [
        'Contact your email provider for SMTP server details',
        'Get the SMTP hostname, port, and authentication method',
        'Ensure your email account has SMTP access enabled',
        'Test the connection with the provided credentials'
      ],
      fields: [
        { name: 'host', label: 'SMTP Host', type: 'text', required: true },
        { name: 'port', label: 'SMTP Port', type: 'number', required: true },
        { name: 'user', label: 'Username/Email', type: 'text', required: true },
        { name: 'pass', label: 'Password', type: 'password', required: true },
        { name: 'secure', label: 'Use SSL/TLS', type: 'checkbox', required: false },
        { name: 'tls', label: 'Use STARTTLS', type: 'checkbox', required: false }
      ]
    }
  }
};

export async function testEmailConfiguration(provider: any, account: any): Promise<any> {
  try {
    // Decrypt credentials if needed
    let credentials = account.credentials;
    if (typeof credentials === 'string' && isEncrypted(credentials)) {
      credentials = decryptCredentials(credentials);
    }

    // Ensure credentials are available
    if (!credentials || typeof credentials !== 'object') {
      throw new Error('Invalid or missing email account credentials');
    }

    const config = EMAIL_PROVIDER_CONFIGS[provider.type as keyof typeof EMAIL_PROVIDER_CONFIGS];
    if (!config) {
      throw new Error(`Unsupported provider type: ${provider.type}`);
    }

    // Create transporter based on provider type
    let transporterConfig: any = {
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.secure,
      auth: {
        user: credentials.user || credentials.username || credentials.email || account.email,
        pass: credentials.pass || credentials.password
      }
    };

    // Provider-specific configurations
    if (provider.type === 'gmail' || provider.type === 'google_workspace') {
      transporterConfig = {
        service: 'gmail',
        auth: {
          user: credentials.user || credentials.username || credentials.email || account.email,
          pass: credentials.pass || credentials.password
        }
      };
    } else if (provider.type === 'office365') {
      transporterConfig.tls = { ciphers: 'SSLv3' };
    } else if (provider.type === 'custom_smtp') {
      transporterConfig.host = credentials.host || provider.configuration?.host;
      transporterConfig.port = credentials.port || provider.configuration?.port || 587;
      transporterConfig.secure = credentials.secure || provider.configuration?.secure || false;
    }

    const transporter = nodemailer.createTransport(transporterConfig);

    // Verify the connection
    await transporter.verify();

    return {
      success: true,
      message: 'Email configuration verified successfully',
      timestamp: new Date().toISOString()
    };

  } catch (error: any) {
    return {
      success: false,
      message: `Email configuration test failed: ${error.message}`,
      error: error.code || 'UNKNOWN_ERROR',
      timestamp: new Date().toISOString()
    };
  }
}

export async function sendTestEmail(to: string, provider: any, account: any): Promise<any> {
  try {
    // First verify the configuration
    const testResult = await testEmailConfiguration(provider, account);
    if (!testResult.success) {
      return testResult;
    }

    // Decrypt credentials if needed
    let credentials = account.credentials;
    if (typeof credentials === 'string' && isEncrypted(credentials)) {
      credentials = decryptCredentials(credentials);
    }

    const config = EMAIL_PROVIDER_CONFIGS[provider.type as keyof typeof EMAIL_PROVIDER_CONFIGS];
    
    // Create transporter (same logic as in testEmailConfiguration)
    let transporterConfig: any = {
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.secure,
      auth: {
        user: credentials.user || credentials.username || credentials.email || account.email,
        pass: credentials.pass || credentials.password
      }
    };

    if (provider.type === 'gmail' || provider.type === 'google_workspace') {
      transporterConfig = {
        service: 'gmail',
        auth: {
          user: credentials.user || credentials.username || credentials.email || account.email,
          pass: credentials.pass || credentials.password
        }
      };
    } else if (provider.type === 'office365') {
      transporterConfig.tls = { ciphers: 'SSLv3' };
    } else if (provider.type === 'custom_smtp') {
      transporterConfig.host = credentials.host || provider.configuration?.host;
      transporterConfig.port = credentials.port || provider.configuration?.port || 587;
      transporterConfig.secure = credentials.secure || provider.configuration?.secure || false;
    }

    const transporter = nodemailer.createTransport(transporterConfig);

    // Send test email
    const mailOptions = {
      from: `${account.fromName || provider.name} <${account.email}>`,
      to: to,
      subject: `[TEST] Email Configuration Verification - ${provider.name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Email Configuration Test Successful! ✅</h2>
          <p>This is a test email to verify your email configuration for <strong>${provider.name}</strong>.</p>
          
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #374151;">Test Details:</h3>
            <ul style="line-height: 1.6;">
              <li><strong>Provider:</strong> ${provider.name}</li>
              <li><strong>Account:</strong> ${account.email}</li>
              <li><strong>From Name:</strong> ${account.fromName || provider.name}</li>
              <li><strong>Test Time:</strong> ${new Date().toLocaleString()}</li>
            </ul>
          </div>
          
          <p>If you received this email, your email configuration is working correctly and you can now send emails through the LeadNexus CRM system.</p>
          
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
          <p style="color: #6b7280; font-size: 14px;">
            This is an automated test email from LeadNexus CRM.<br>
            Please do not reply to this message.
          </p>
        </div>
      `,
      text: `
Email Configuration Test Successful!

This is a test email to verify your email configuration for ${provider.name}.

Test Details:
- Provider: ${provider.name}
- Account: ${account.email}
- From Name: ${account.fromName || provider.name}
- Test Time: ${new Date().toLocaleString()}

If you received this email, your email configuration is working correctly.

This is an automated test email from LeadNexus CRM.
      `
    };

    const result = await transporter.sendMail(mailOptions);

    return {
      success: true,
      message: 'Test email sent successfully',
      messageId: result.messageId,
      timestamp: new Date().toISOString()
    };

  } catch (error: any) {
    return {
      success: false,
      message: `Failed to send test email: ${error.message}`,
      error: error.code || 'SEND_FAILED',
      timestamp: new Date().toISOString()
    };
  }
}

// Production-grade sendEmail function for LeadNexus CRM
export async function sendEmail(account: any, provider: any, emailOptions: any): Promise<any> {
  try {
    // Decrypt credentials if needed
    let credentials = account.credentials;
    if (typeof credentials === 'string' && isEncrypted(credentials)) {
      credentials = decryptCredentials(credentials);
    }

    const config = EMAIL_PROVIDER_CONFIGS[provider.type as keyof typeof EMAIL_PROVIDER_CONFIGS];
    if (!config) {
      throw new Error(`Unsupported provider type: ${provider.type}`);
    }
    
    // Validate and extract auth credentials
    if (!credentials || typeof credentials !== 'object') {
      throw new Error('Invalid credentials: must be an object');
    }
    
    // Use account email as username if not provided in credentials
    const user = credentials.username || credentials.email || account.email;
    const pass = credentials.password || credentials.pass;
    
    if (!user || !pass) {
      throw new Error(`Missing authentication credentials: user=${!!user}, pass=${!!pass}`);
    }
    
    // Create transporter configuration based on provider type
    let transporterConfig: any;
    
    if (provider.type === 'gmail' || provider.type === 'google_workspace') {
      transporterConfig = {
        service: 'gmail',
        auth: { user, pass }
      };
    } else if (provider.type === 'office365') {
      transporterConfig = {
        host: config.smtpHost,
        port: config.smtpPort,
        secure: config.secure,
        auth: { user, pass },
        tls: { ciphers: 'SSLv3' }
      };
    } else if (provider.type === 'custom_smtp') {
      transporterConfig = {
        host: credentials.host || config.smtpHost,
        port: credentials.port || config.smtpPort,
        secure: credentials.secure || config.secure,
        auth: { user, pass }
      };
    } else {
      // Default SMTP configuration
      transporterConfig = {
        host: config.smtpHost,
        port: config.smtpPort,
        secure: config.secure,
        auth: { user, pass }
      };
    }

    const transporter = nodemailer.createTransport(transporterConfig);

    // Prepare mail options
    const mailOptions = {
      from: emailOptions.from || `${account.fromName || provider.name} <${account.email}>`,
      to: emailOptions.to,
      subject: emailOptions.subject,
      html: emailOptions.html,
      text: emailOptions.text,
    };

    // Send the email
    const result = await transporter.sendMail(mailOptions);

    console.log(`✅ Email sent successfully from ${account.email} to ${emailOptions.to} via ${provider.name}`);
    console.log(`📧 Message ID: ${result.messageId}`);

    return {
      success: true,
      message: 'Email sent successfully',
      messageId: result.messageId,
      timestamp: new Date().toISOString()
    };

  } catch (error: any) {
    console.error(`❌ Failed to send email via ${provider.name}:`, error.message);
    return {
      success: false,
      message: `Failed to send email: ${error.message}`,
      error: error.code || 'SEND_FAILED',
      timestamp: new Date().toISOString()
    };
  }
}