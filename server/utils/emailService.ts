import nodemailer from 'nodemailer';
import { storage } from '../storage';
import { decryptCredentials, isEncrypted } from './encryption';

interface EmailOptions {
  to: string;
  subject: string;
  html?: string;
  text?: string;
  metadata?: any;
}

interface EmailProvider {
  id: number;
  name: string;
  type: string;
  configuration: any;
  defaultAccount: string | null;
}

interface EmailAccount {
  id: number;
  email: string;
  fromName?: string | null;
  credentials: any;
}

class EmailService {
  private async getDefaultEmailAccount(): Promise<{ provider: EmailProvider; account: EmailAccount } | null> {
    try {
      // Get email providers and accounts
      const providers = await storage.getEmailProviders();
      const accounts = await storage.getEmailAccounts();

      // Find default provider or first active one
      const defaultProvider = providers.find(p => p.isActive) || providers[0];
      if (!defaultProvider) return null;

      // Find default account for the provider
      const defaultAccountBasic = accounts.find(a => 
        a.isActive && a.providerId === defaultProvider.id && a.isDefault
      ) || accounts.find(a => 
        a.isActive && a.providerId === defaultProvider.id
      );

      if (!defaultAccountBasic) return null;

      // Get account with full credentials for sending
      const defaultAccount = await storage.getEmailAccountForSending(defaultAccountBasic.id);
      if (!defaultAccount) return null;

      return { provider: defaultProvider, account: defaultAccount };
    } catch (error) {
      console.error('Failed to get default email account:', error);
      return null;
    }
  }

  private async createTransporter(provider: EmailProvider, account: EmailAccount) {
    try {
      // Debug credentials
      console.log('Account credentials type:', typeof account.credentials);
      console.log('Account credentials:', account.credentials);
      
      // Decrypt credentials
      let credentials = account.credentials;
      if (typeof credentials === 'string' && isEncrypted(credentials)) {
        console.log('Decrypting encrypted credentials...');
        credentials = decryptCredentials(credentials);
        console.log('Decrypted credentials:', credentials);
      }

      if (!credentials || (!(credentials as any).username && !(credentials as any).email) || (!(credentials as any).password && !(credentials as any).pass)) {
        console.error('Invalid credentials structure:', credentials);
        throw new Error('Missing email credentials');
      }

      const smtpConfig = this.getSmtpConfig(provider.type, credentials);
      console.log('SMTP config:', { ...smtpConfig, auth: { user: smtpConfig.auth.user, pass: '***' } });
      
      return nodemailer.createTransport(smtpConfig);
    } catch (error) {
      console.error('Failed to create email transporter:', error);
      throw new Error('Email configuration error');
    }
  }

  private getSmtpConfig(providerType: string, credentials: any) {
    const { username, password, email, pass } = credentials;
    const user = username || email;
    const pwd = password || pass;

    switch (providerType) {
      case 'gmail':
      case 'google_workspace':
        return {
          service: 'gmail',
          auth: { user, pass: pwd },
          secure: true,
        };

      case 'office365':
        return {
          host: 'smtp-mail.outlook.com',
          port: 587,
          secure: false,
          auth: { user, pass: pwd },
          tls: { ciphers: 'SSLv3' },
        };

      case 'outlook':
        return {
          host: 'smtp.live.com',
          port: 587,
          secure: false,
          auth: { user: username, pass: password },
        };

      case 'zoho':
        return {
          host: 'smtp.zoho.com',
          port: 587,
          secure: false,
          auth: { user: username, pass: password },
        };

      case 'custom_smtp':
        return {
          host: credentials.host,
          port: credentials.port || 587,
          secure: credentials.secure || false,
          auth: { user: username, pass: password },
        };

      default:
        throw new Error(`Unsupported email provider: ${providerType}`);
    }
  }

  async sendEmail(options: EmailOptions): Promise<{success: boolean, messageId?: string, fromEmail?: string, error?: string}> {
    try {
      const emailConfig = await this.getDefaultEmailAccount();
      if (!emailConfig) {
        console.error('No email configuration available');
        return { success: false, error: 'No email configuration available' };
      }

      const { provider, account } = emailConfig;
      const transporter = await this.createTransporter(provider, account);

      const mailOptions = {
        from: `${account.fromName || provider.name} <${account.email}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      };

      const result = await transporter.sendMail(mailOptions);
      console.log('Email sent successfully:', result.messageId);
      return { 
        success: true, 
        messageId: result.messageId,
        fromEmail: account.email
      };
    } catch (error: any) {
      console.error('Failed to send email:', error);
      return { 
        success: false, 
        error: error.message || 'Unknown error occurred'
      };
    }
  }

  async sendUserInvitation(email: string, firstName: string, lastName: string, role: string, invitationUrl: string): Promise<boolean> {
    const subject = 'Invitation to Join LeadNexus CRM';
    
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Welcome to LeadNexus CRM</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #2563eb; color: white; padding: 20px; text-align: center; }
            .content { padding: 30px 20px; background: #f9fafb; }
            .button { 
              display: inline-block; 
              background: #2563eb; 
              color: white; 
              padding: 12px 24px; 
              text-decoration: none; 
              border-radius: 5px; 
              margin: 20px 0;
            }
            .footer { padding: 20px; text-align: center; font-size: 14px; color: #6b7280; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Welcome to LeadNexus CRM</h1>
            </div>
            <div class="content">
              <h2>Hello ${firstName} ${lastName},</h2>
              <p>You have been invited to join our LeadNexus CRM system as a <strong>${role.replace('_', ' ')}</strong>.</p>
              
              <p>To complete your registration and set up your profile, please click the button below:</p>
              
              <a href="${invitationUrl}" class="button">Accept Invitation</a>
              
              <p>Or copy and paste this link into your browser:</p>
              <p><a href="${invitationUrl}">${invitationUrl}</a></p>
              
              <p><strong>What's next?</strong></p>
              <ul>
                <li>Click the invitation link to access the registration form</li>
                <li>Complete your profile with personal details</li>
                <li>Set up your secure password</li>
                <li>Wait for admin approval to activate your account</li>
                <li>Start using LeadNexus CRM once approved!</li>
              </ul>
              
              <p>This invitation will expire in 7 days. If you have any questions, please contact your system administrator.</p>
            </div>
            <div class="footer">
              <p>© 2025 LeadNexus CRM. All rights reserved.</p>
              <p>This is an automated message. Please do not reply to this email.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const text = `
      Welcome to LeadNexus CRM!
      
      Hello ${firstName} ${lastName},
      
      You have been invited to join our LeadNexus CRM system as a ${role.replace('_', ' ')}.
      
      To complete your registration, please visit: ${invitationUrl}
      
      What's next:
      1. Click the invitation link
      2. Complete your profile
      3. Set up your password
      4. Wait for admin approval
      5. Start using the system!
      
      This invitation expires in 7 days.
      
      © 2025 LeadNexus CRM
    `;

    const result = await this.sendEmail({
      to: email,
      subject,
      html,
      text
    });
    return result.success;
  }

  async sendApprovalNotification(email: string, firstName: string, lastName: string): Promise<boolean> {
    const subject = 'Your LeadNexus CRM Account Has Been Activated';
    
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Account Activated - LeadNexus CRM</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #059669; color: white; padding: 20px; text-align: center; }
            .content { padding: 30px 20px; background: #f9fafb; }
            .button { 
              display: inline-block; 
              background: #059669; 
              color: white; 
              padding: 12px 24px; 
              text-decoration: none; 
              border-radius: 5px; 
              margin: 20px 0;
            }
            .footer { padding: 20px; text-align: center; font-size: 14px; color: #6b7280; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 Account Activated!</h1>
            </div>
            <div class="content">
              <h2>Congratulations ${firstName} ${lastName}!</h2>
              <p>Your LeadNexus CRM account has been approved and activated by the administrator.</p>
              
              <p>You can now log in to the system and start using all the features available to your role.</p>
              
              <a href="${process.env.REPLIT_DEV_DOMAIN || 'https://your-domain.replit.app'}" class="button">Login to LeadNexus CRM</a>
              
              <p><strong>Login Options:</strong></p>
              <ul>
                <li>Use your email address: ${email}</li>
                <li>Or set up a custom username in your profile settings</li>
              </ul>
              
              <p>Welcome to the team! If you need any assistance getting started, please contact your system administrator.</p>
            </div>
            <div class="footer">
              <p>© 2025 LeadNexus CRM. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const result = await this.sendEmail({
      to: email,
      subject,
      html
    });
    return result.success;
  }
}

// Export both class and singleton instance
export { EmailService };
export const emailService = new EmailService();
export default emailService;