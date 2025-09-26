import { Router } from 'express';
import { EmailWhitelistStorage } from '../storage/storage-email-whitelist';
import { z } from 'zod';

const router = Router();
const whitelistStorage = new EmailWhitelistStorage();

// Validation schemas
const addEmailSchema = z.object({
  email: z.string().email('Invalid email address'),
  description: z.string().optional(),
});

const addDomainSchema = z.object({
  domain: z.string().min(1, 'Domain is required'),
  description: z.string().optional(),
});

// Get all whitelist entries
router.get('/', async (req, res) => {
  try {
    const entries = await whitelistStorage.getAll();
    res.json(entries);
  } catch (error) {
    console.error('Error fetching whitelist:', error);
    res.status(500).json({ error: 'Failed to fetch whitelist entries' });
  }
});

// Add email to whitelist
router.post('/email', async (req, res) => {
  try {
    const validation = addEmailSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validation.error.errors 
      });
    }

    const { email, description } = validation.data;
    const userId = (req as any).user?.id || 1; // TODO: Get from auth middleware

    const entry = await whitelistStorage.addEmail({
      email,
      description,
      createdBy: userId,
    });

    res.status(201).json(entry);
  } catch (error) {
    console.error('Error adding email to whitelist:', error);
    if (error instanceof Error && error.message.includes('already exists')) {
      return res.status(409).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to add email to whitelist' });
  }
});

// Add domain to whitelist
router.post('/domain', async (req, res) => {
  try {
    const validation = addDomainSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validation.error.errors 
      });
    }

    const { domain, description } = validation.data;
    const userId = (req as any).user?.id || 1; // TODO: Get from auth middleware

    // Basic domain validation
    const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9](?:\.[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9])*$/;
    if (!domainRegex.test(domain)) {
      return res.status(400).json({ error: 'Invalid domain format' });
    }

    const entry = await whitelistStorage.addDomain({
      domain,
      description,
      createdBy: userId,
    });

    res.status(201).json(entry);
  } catch (error) {
    console.error('Error adding domain to whitelist:', error);
    if (error instanceof Error && error.message.includes('already exists')) {
      return res.status(409).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to add domain to whitelist' });
  }
});

// Remove from whitelist (hard delete with email cleanup)
router.delete('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid ID' });
    }

    const success = await whitelistStorage.remove(id);
    if (!success) {
      return res.status(404).json({ error: 'Entry not found' });
    }

    res.json({ 
      success: true, 
      message: 'Whitelist entry and corresponding emails removed successfully' 
    });
  } catch (error) {
    console.error('Error removing from whitelist:', error);
    res.status(500).json({ error: 'Failed to remove from whitelist' });
  }
});

// Check if email/domain is whitelisted (utility endpoint)
router.post('/check', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: 'Email is required' });
    }

    const isWhitelisted = await whitelistStorage.isWhitelisted(email);
    res.json({ email, isWhitelisted });
  } catch (error) {
    console.error('Error checking whitelist:', error);
    res.status(500).json({ error: 'Failed to check whitelist status' });
  }
});

export default router;