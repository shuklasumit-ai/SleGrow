import { Router } from "express";
import { google } from "googleapis";

const router = Router();

// Simple OAuth initiation for Google Drive
router.get('/auth/google', (req, res) => {
  try {
    const oauth2Client = new google.auth.OAuth2(
      req.query.clientId as string,
      req.query.clientSecret as string,
      req.query.redirectUri as string
    );
    
    const scopes = [
      'https://www.googleapis.com/auth/drive',
      'https://www.googleapis.com/auth/drive.file',
      'https://www.googleapis.com/auth/userinfo.email'
    ];
    
    const authUrl = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
      prompt: 'consent'
    });
    
    res.json({ success: true, authUrl });
  } catch (error) {
    console.error('OAuth URL generation error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate OAuth URL' });
  }
});

// Exchange authorization code for tokens
router.post('/auth/google/exchange', async (req, res) => {
  try {
    const { code, clientId, clientSecret, redirectUri } = req.body;
    
    const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);
    const { tokens } = await oauth2Client.getToken(code);
    
    // Test the tokens by getting user info
    oauth2Client.setCredentials(tokens);
    const drive = google.drive({ version: 'v3', auth: oauth2Client });
    const userInfo = await drive.about.get({ fields: 'user,storageQuota' });
    
    res.json({ 
      success: true, 
      tokens: {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        userEmail: userInfo.data.user?.emailAddress
      }
    });
  } catch (error) {
    console.error('Token exchange error:', error);
    res.status(500).json({ success: false, message: 'Failed to exchange authorization code' });
  }
});

export default router;