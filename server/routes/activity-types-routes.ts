import { Router } from 'express';
import { storage } from '../storage';
import { insertActivityTypeSchema, updateActivityTypeSchema } from '../../shared/schema';

const router = Router();

// GET /api/activity-types - Get all activity types
router.get('/', async (req, res) => {
  try {
    const { search } = req.query;
    
    if (search && typeof search === 'string') {
      const activityTypes = await storage.activityTypes.searchActivityTypes(search);
      res.json(activityTypes);
    } else {
      const activityTypes = await storage.activityTypes.getAllActivityTypes();
      res.json(activityTypes);
    }
  } catch (error) {
    console.error('Error fetching activity types:', error);
    res.status(500).json({ error: 'Failed to fetch activity types' });
  }
});

// GET /api/activity-types/stats - Get activity type statistics
router.get('/stats', async (req, res) => {
  try {
    const stats = await storage.activityTypes.getActivityTypeStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching activity type stats:', error);
    res.status(500).json({ error: 'Failed to fetch activity type statistics' });
  }
});

// GET /api/activity-types/:id - Get activity type by ID
router.get('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid activity type ID' });
    }

    const activityType = await storage.activityTypes.getActivityTypeById(id);
    if (!activityType) {
      return res.status(404).json({ error: 'Activity type not found' });
    }

    res.json(activityType);
  } catch (error) {
    console.error('Error fetching activity type:', error);
    res.status(500).json({ error: 'Failed to fetch activity type' });
  }
});

// POST /api/activity-types - Create new activity type
router.post('/', async (req, res) => {
  try {
    const validation = insertActivityTypeSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validation.error.errors 
      });
    }

    const activityType = await storage.activityTypes.createActivityType(validation.data);
    res.status(201).json(activityType);
  } catch (error) {
    console.error('Error creating activity type:', error);
    if (error instanceof Error && error.message.includes('unique')) {
      res.status(409).json({ error: 'Activity type with this name already exists' });
    } else {
      res.status(500).json({ error: 'Failed to create activity type' });
    }
  }
});

// PUT /api/activity-types/:id - Update activity type
router.put('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid activity type ID' });
    }

    const validation = updateActivityTypeSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validation.error.errors 
      });
    }

    const activityType = await storage.activityTypes.updateActivityType(id, validation.data);
    if (!activityType) {
      return res.status(404).json({ error: 'Activity type not found' });
    }

    res.json(activityType);
  } catch (error) {
    console.error('Error updating activity type:', error);
    if (error instanceof Error && error.message.includes('System-defined activity types cannot be modified')) {
      res.status(403).json({ error: 'System-defined activity types cannot be modified' });
    } else if (error instanceof Error && error.message.includes('unique')) {
      res.status(409).json({ error: 'Activity type with this name already exists' });
    } else {
      res.status(500).json({ error: 'Failed to update activity type' });
    }
  }
});

// DELETE /api/activity-types/:id - Delete (deactivate) activity type
router.delete('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid activity type ID' });
    }

    const success = await storage.activityTypes.deleteActivityType(id);
    if (!success) {
      return res.status(404).json({ error: 'Activity type not found' });
    }

    res.json({ message: 'Activity type deactivated successfully' });
  } catch (error) {
    console.error('Error deleting activity type:', error);
    if (error instanceof Error && error.message.includes('System-defined activity types cannot be deleted')) {
      res.status(403).json({ error: 'System-defined activity types cannot be deleted' });
    } else {
      res.status(500).json({ error: 'Failed to delete activity type' });
    }
  }
});

export { router as activityTypesRoutes };