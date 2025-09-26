import { Router } from 'express';
import multer from 'multer';
import { storage } from '../storage';

const router = Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB default limit
  },
  fileFilter: (req, file, cb) => {
    // Allow common document types
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/plain',
      'image/jpeg',
      'image/png',
      'image/gif'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('File type not supported'));
    }
  }
});

// Get all documents from cloud storage
router.get('/documents', async (req, res) => {
  try {
    // Check if cloud storage is available
    const storageConfigs = await storage.getCloudStorageConfigurations();
    const connectedProvider = storageConfigs.find(config => 
      config.connectionStatus === 'connected' && config.isPrimary
    );
    
    if (!connectedProvider) {
      return res.status(200).json([]);
    }
    
    // TODO: Implement actual cloud storage document listing
    // For now, return empty array - this would be replaced with actual cloud storage calls
    const documents = [];
    
    res.json(documents);
  } catch (error) {
    console.error('Error fetching documents:', error);
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

// Upload documents to cloud storage
router.post('/upload', upload.array('files'), async (req, res) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No files provided' });
    }
    
    // Check if cloud storage is available
    const storageConfigs = await storage.getCloudStorageConfigurations();
    const connectedProvider = storageConfigs.find(config => 
      config.connectionStatus === 'connected' && config.isPrimary
    );
    
    if (!connectedProvider) {
      return res.status(400).json({ error: 'No connected cloud storage provider' });
    }
    
    const uploadResults = [];
    
    for (const file of files) {
      try {
        // TODO: Implement actual cloud storage upload
        // This would integrate with the cloud provider's SDK
        const uploadResult = {
          id: Date.now() + Math.random(),
          name: file.originalname,
          size: file.size,
          type: file.mimetype,
          uploadedAt: new Date().toISOString(),
          category: req.body.category || 'General',
          entityType: req.body.entityType || 'General'
        };
        
        uploadResults.push(uploadResult);
      } catch (uploadError) {
        console.error(`Error uploading file ${file.originalname}:`, uploadError);
        uploadResults.push({
          name: file.originalname,
          error: 'Upload failed'
        });
      }
    }
    
    res.json({ uploads: uploadResults });
  } catch (error) {
    console.error('Error uploading files:', error);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// Get document by ID
router.get('/documents/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // TODO: Implement actual document retrieval from cloud storage
    res.status(404).json({ error: 'Document not found' });
  } catch (error) {
    console.error('Error fetching document:', error);
    res.status(500).json({ error: 'Failed to fetch document' });
  }
});

// Delete document
router.delete('/documents/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // TODO: Implement actual document deletion from cloud storage
    res.json({ message: 'Document deleted successfully' });
  } catch (error) {
    console.error('Error deleting document:', error);
    res.status(500).json({ error: 'Failed to delete document' });
  }
});

// Download document
router.get('/documents/:id/download', async (req, res) => {
  try {
    const { id } = req.params;
    
    // TODO: Implement actual document download from cloud storage
    res.status(404).json({ error: 'Document not found' });
  } catch (error) {
    console.error('Error downloading document:', error);
    res.status(500).json({ error: 'Failed to download document' });
  }
});

export default router;