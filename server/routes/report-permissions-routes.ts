import { Router } from 'express';
import { storage } from '../storage';
import { z } from 'zod';
import { insertReportPermissionSchema } from '@shared/schema';

const router = Router();

// GET /api/report-permissions/matrix - Get report permissions matrix (all roles x all reports)
router.get('/matrix', async (req, res) => {
  try {
    const matrix = await storage.reportPermissions.getReportPermissionsMatrix();
    res.json(matrix);
  } catch (error) {
    console.error('Error fetching report permissions matrix:', error);
    res.status(500).json({ error: 'Failed to fetch report permissions matrix' });
  }
});

// GET /api/report-permissions/role/:roleId - Get report permissions for a specific role
router.get('/role/:roleId', async (req, res) => {
  try {
    const roleId = parseInt(req.params.roleId);
    const permissions = await storage.reportPermissions.getReportPermissionsByRole(roleId);
    res.json(permissions);
  } catch (error) {
    console.error('Error fetching report permissions for role:', error);
    res.status(500).json({ error: 'Failed to fetch report permissions for role' });
  }
});

// GET /api/report-permissions/accessible/:roleId - Get accessible reports for a role
router.get('/accessible/:roleId', async (req, res) => {
  try {
    const roleId = parseInt(req.params.roleId);
    const reports = await storage.reportPermissions.getAccessibleReportsForRole(roleId);
    res.json(reports);
  } catch (error) {
    console.error('Error fetching accessible reports for role:', error);
    res.status(500).json({ error: 'Failed to fetch accessible reports for role' });
  }
});

// POST /api/report-permissions - Create or update a report permission
router.post('/', async (req, res) => {
  try {
    const validatedData = insertReportPermissionSchema.parse(req.body);
    const permission = await storage.reportPermissions.upsertReportPermission(validatedData);
    res.status(201).json(permission);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    console.error('Error creating/updating report permission:', error);
    res.status(500).json({ error: 'Failed to create/update report permission' });
  }
});

// PUT /api/report-permissions/bulk/:roleId - Bulk update report permissions for a role
router.put('/bulk/:roleId', async (req, res) => {
  try {
    const roleId = parseInt(req.params.roleId);
    const { permissions } = req.body;
    
    // Validate the permissions array
    const permissionsSchema = z.array(z.object({
      reportId: z.number(),
      canAccess: z.boolean()
    }));
    
    const validatedPermissions = permissionsSchema.parse(permissions);
    
    await storage.reportPermissions.bulkUpdateReportPermissions(roleId, validatedPermissions);
    res.json({ success: true, message: 'Report permissions updated successfully' });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    console.error('Error bulk updating report permissions:', error);
    res.status(500).json({ error: 'Failed to bulk update report permissions' });
  }
});

// DELETE /api/report-permissions/:roleId/:reportId - Delete a report permission
router.delete('/:roleId/:reportId', async (req, res) => {
  try {
    const roleId = parseInt(req.params.roleId);
    const reportId = parseInt(req.params.reportId);
    
    await storage.reportPermissions.deleteReportPermission(roleId, reportId);
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting report permission:', error);
    res.status(500).json({ error: 'Failed to delete report permission' });
  }
});

// POST /api/report-permissions/initialize - Initialize default report permissions
router.post('/initialize', async (req, res) => {
  try {
    await storage.reportPermissions.initializeDefaultReportPermissions();
    res.json({ success: true, message: 'Default report permissions initialized successfully' });
  } catch (error) {
    console.error('Error initializing default report permissions:', error);
    res.status(500).json({ error: 'Failed to initialize default report permissions' });
  }
});

// GET /api/report-permissions/check/:roleId/:reportId - Check if a role can access a specific report
router.get('/check/:roleId/:reportId', async (req, res) => {
  try {
    const roleId = parseInt(req.params.roleId);
    const reportId = parseInt(req.params.reportId);
    
    const canAccess = await storage.reportPermissions.canRoleAccessReport(roleId, reportId);
    res.json({ canAccess });
  } catch (error) {
    console.error('Error checking report access:', error);
    res.status(500).json({ error: 'Failed to check report access' });
  }
});

export { router as reportPermissionsRoutes };