import { Request, Response } from 'express';
import { z } from 'zod';
import { globalListsStorage } from '../storage/storage-global-lists';
import { 
  insertGlobalListSchema, 
  updateGlobalListSchema,
  insertGlobalListItemSchema,
  updateGlobalListItemSchema
} from '../../shared/schema.js';

export const globalListsRoutes = {
  // Global Lists CRUD
  async getAllGlobalLists(req: Request, res: Response) {
    try {
      const lists = await globalListsStorage.getAllGlobalLists();
      res.json(lists);
    } catch (error) {
      console.error('Get global lists error:', error);
      res.status(500).json({ error: 'Failed to fetch global lists' });
    }
  },

  async getGlobalListById(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid list ID' });
      }

      const list = await globalListsStorage.getGlobalListById(id);
      if (!list) {
        return res.status(404).json({ error: 'Global list not found' });
      }

      res.json(list);
    } catch (error) {
      console.error('Get global list error:', error);
      res.status(500).json({ error: 'Failed to fetch global list' });
    }
  },

  async createGlobalList(req: Request, res: Response) {
    try {
      const validatedData = insertGlobalListSchema.parse(req.body);
      const list = await globalListsStorage.createGlobalList(validatedData);
      res.status(201).json(list);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid global list data', details: error.errors });
      }
      console.error('Create global list error:', error);
      res.status(500).json({ error: 'Failed to create global list' });
    }
  },

  async updateGlobalList(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid list ID' });
      }

      const validatedData = updateGlobalListSchema.parse(req.body);
      const list = await globalListsStorage.updateGlobalList(id, validatedData);
      
      if (!list) {
        return res.status(404).json({ error: 'Global list not found' });
      }

      res.json(list);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid global list data', details: error.errors });
      }
      console.error('Update global list error:', error);
      res.status(500).json({ error: 'Failed to update global list' });
    }
  },

  async deleteGlobalList(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid list ID' });
      }

      const success = await globalListsStorage.deleteGlobalList(id);
      
      if (!success) {
        return res.status(404).json({ error: 'Global list not found' });
      }

      res.json({ success: true });
    } catch (error) {
      console.error('Delete global list error:', error);
      res.status(500).json({ error: 'Failed to delete global list' });
    }
  },

  // Global List Items CRUD
  async getGlobalListItems(req: Request, res: Response) {
    try {
      const listId = parseInt(req.params.listId);
      if (isNaN(listId)) {
        return res.status(400).json({ error: 'Invalid list ID' });
      }

      const items = await globalListsStorage.getGlobalListItems(listId);
      res.json(items);
    } catch (error) {
      console.error('Get global list items error:', error);
      res.status(500).json({ error: 'Failed to fetch global list items' });
    }
  },

  async createGlobalListItem(req: Request, res: Response) {
    try {
      const listId = parseInt(req.params.listId);
      if (isNaN(listId)) {
        return res.status(400).json({ error: 'Invalid list ID' });
      }

      const validatedData = insertGlobalListItemSchema.parse({
        ...req.body,
        listId
      });
      
      const item = await globalListsStorage.createGlobalListItem(validatedData);
      res.status(201).json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid global list item data', details: error.errors });
      }
      console.error('Create global list item error:', error);
      res.status(500).json({ error: 'Failed to create global list item' });
    }
  },

  async updateGlobalListItem(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid item ID' });
      }

      const validatedData = updateGlobalListItemSchema.parse(req.body);
      const item = await globalListsStorage.updateGlobalListItem(id, validatedData);
      
      if (!item) {
        return res.status(404).json({ error: 'Global list item not found' });
      }

      res.json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid global list item data', details: error.errors });
      }
      console.error('Update global list item error:', error);
      res.status(500).json({ error: 'Failed to update global list item' });
    }
  },

  async deleteGlobalListItem(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid item ID' });
      }

      const success = await globalListsStorage.deleteGlobalListItem(id);
      
      if (!success) {
        return res.status(404).json({ error: 'Global list item not found' });
      }

      res.json({ success: true });
    } catch (error) {
      console.error('Delete global list item error:', error);
      res.status(500).json({ error: 'Failed to delete global list item' });
    }
  },

  // Combined operations
  async getGlobalListWithItems(req: Request, res: Response) {
    try {
      const listId = parseInt(req.params.listId);
      if (isNaN(listId)) {
        return res.status(400).json({ error: 'Invalid list ID' });
      }

      const result = await globalListsStorage.getGlobalListWithItems(listId);
      if (!result) {
        return res.status(404).json({ error: 'Global list not found' });
      }

      res.json(result);
    } catch (error) {
      console.error('Get global list with items error:', error);
      res.status(500).json({ error: 'Failed to fetch global list with items' });
    }
  },

  // Bulk update sort order
  async updateItemsSortOrder(req: Request, res: Response) {
    try {
      const updatesSchema = z.array(z.object({
        id: z.number(),
        sortOrder: z.number()
      }));

      const updates = updatesSchema.parse(req.body);
      await globalListsStorage.updateGlobalListItemsSortOrder(updates);
      
      res.json({ success: true });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid sort order updates', details: error.errors });
      }
      console.error('Update sort order error:', error);
      res.status(500).json({ error: 'Failed to update sort order' });
    }
  },
};