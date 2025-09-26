import { Router } from 'express';
import { storage } from '../storage';
import { 
  insertFollowupTaskSchema, 
  updateFollowupTaskSchema,
  completeFollowupTaskSchema,
  cancelFollowupTaskSchema,
  extendFollowupTaskSchema
} from '../../shared/schema';
import { ZodError } from 'zod';

const router = Router();

// GET /api/followup-tasks - Get all followup tasks
router.get('/', async (req, res) => {
  try {
    const { leadId, userId } = req.query;
    
    let tasks;
    if (leadId) {
      tasks = await storage.followupTasks.getFollowupTasksByLead(Number(leadId));
    } else if (userId) {
      tasks = await storage.followupTasks.getFollowupTasksByUser(Number(userId));
    } else {
      tasks = await storage.followupTasks.getAllFollowupTasks();
    }
    
    res.json(tasks);
  } catch (error) {
    console.error('Error fetching followup tasks:', error);
    res.status(500).json({ error: 'Failed to fetch followup tasks' });
  }
});

// GET /api/followup-tasks/stats - Get followup task statistics
router.get('/stats', async (req, res) => {
  try {
    const stats = await storage.followupTasks.getFollowupTaskStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching followup task stats:', error);
    res.status(500).json({ error: 'Failed to fetch followup task statistics' });
  }
});

// GET /api/followup-tasks/:id - Get single followup task
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const task = await storage.followupTasks.getFollowupTask(Number(id));
    
    if (!task) {
      return res.status(404).json({ error: 'Followup task not found' });
    }
    
    res.json(task);
  } catch (error) {
    console.error('Error fetching followup task:', error);
    res.status(500).json({ error: 'Failed to fetch followup task' });
  }
});

// POST /api/followup-tasks - Create new followup task
router.post('/', async (req, res) => {
  try {
    const validatedData = insertFollowupTaskSchema.parse(req.body);
    
    // Set default created by if not provided (should come from session in real app)
    if (!validatedData.createdBy) {
      validatedData.createdBy = 1; // Default user ID for testing
    }
    
    const task = await storage.followupTasks.createFollowupTask(validatedData);
    res.status(201).json(task);
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: error.errors 
      });
    }
    console.error('Error creating followup task:', error);
    res.status(500).json({ error: 'Failed to create followup task' });
  }
});

// PUT /api/followup-tasks/:id - Update followup task
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const validatedData = updateFollowupTaskSchema.parse(req.body);
    
    const task = await storage.followupTasks.updateFollowupTask(Number(id), validatedData);
    
    if (!task) {
      return res.status(404).json({ error: 'Followup task not found' });
    }
    
    res.json(task);
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: error.errors 
      });
    }
    console.error('Error updating followup task:', error);
    res.status(500).json({ error: 'Failed to update followup task' });
  }
});

// POST /api/followup-tasks/:id/complete - Mark task as completed
router.post('/:id/complete', async (req, res) => {
  try {
    const { id } = req.params;
    const validatedData = completeFollowupTaskSchema.parse(req.body);
    
    const task = await storage.followupTasks.completeFollowupTask(Number(id), validatedData);
    
    if (!task) {
      return res.status(404).json({ error: 'Followup task not found' });
    }
    
    res.json(task);
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: error.errors 
      });
    }
    console.error('Error completing followup task:', error);
    res.status(500).json({ error: 'Failed to complete followup task' });
  }
});

// POST /api/followup-tasks/:id/cancel - Cancel task
router.post('/:id/cancel', async (req, res) => {
  try {
    const { id } = req.params;
    const validatedData = cancelFollowupTaskSchema.parse(req.body);
    
    const task = await storage.followupTasks.cancelFollowupTask(Number(id), validatedData);
    
    if (!task) {
      return res.status(404).json({ error: 'Followup task not found' });
    }
    
    res.json(task);
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: error.errors 
      });
    }
    console.error('Error cancelling followup task:', error);
    res.status(500).json({ error: 'Failed to cancel followup task' });
  }
});

// POST /api/followup-tasks/:id/extend - Extend task
router.post('/:id/extend', async (req, res) => {
  try {
    const { id } = req.params;
    const validatedData = extendFollowupTaskSchema.parse(req.body);
    
    const task = await storage.followupTasks.extendFollowupTask(Number(id), validatedData);
    
    if (!task) {
      return res.status(404).json({ error: 'Followup task not found' });
    }
    
    res.json(task);
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: error.errors 
      });
    }
    console.error('Error extending followup task:', error);
    res.status(500).json({ error: 'Failed to extend followup task' });
  }
});

// DELETE /api/followup-tasks/:id - Delete followup task
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const success = await storage.followupTasks.deleteFollowupTask(Number(id));
    
    if (!success) {
      return res.status(404).json({ error: 'Followup task not found' });
    }
    
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting followup task:', error);
    res.status(500).json({ error: 'Failed to delete followup task' });
  }
});

export default router;