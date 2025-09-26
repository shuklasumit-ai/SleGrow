import { eq, and } from "drizzle-orm";
import { db } from "../db";
import { 
  globalLists, 
  globalListItems,
  type GlobalList, 
  type GlobalListItem,
  type InsertGlobalList,
  type UpdateGlobalList,
  type InsertGlobalListItem,
  type UpdateGlobalListItem
} from "../../shared/schema.js";

export class GlobalListsStorage {
  // Global Lists Management
  async getAllGlobalLists(): Promise<GlobalList[]> {
    return await db.select()
      .from(globalLists)
      .where(eq(globalLists.isActive, true))
      .orderBy(globalLists.name);
  }

  async getGlobalListById(id: number): Promise<GlobalList | undefined> {
    const [list] = await db.select()
      .from(globalLists)
      .where(and(eq(globalLists.id, id), eq(globalLists.isActive, true)));
    return list;
  }

  async createGlobalList(data: InsertGlobalList): Promise<GlobalList> {
    const [list] = await db.insert(globalLists)
      .values(data)
      .returning();
    return list;
  }

  async updateGlobalList(id: number, data: UpdateGlobalList): Promise<GlobalList | undefined> {
    const [list] = await db.update(globalLists)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(globalLists.id, id))
      .returning();
    return list;
  }

  async deleteGlobalList(id: number): Promise<boolean> {
    // Soft delete - mark as inactive
    const [list] = await db.update(globalLists)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(globalLists.id, id))
      .returning();
    return !!list;
  }

  // Global List Items Management
  async getGlobalListItems(listId: number): Promise<GlobalListItem[]> {
    return await db.select()
      .from(globalListItems)
      .where(and(eq(globalListItems.listId, listId), eq(globalListItems.isActive, true)))
      .orderBy(globalListItems.sortOrder, globalListItems.name);
  }

  async getGlobalListItemById(id: number): Promise<GlobalListItem | undefined> {
    const [item] = await db.select()
      .from(globalListItems)
      .where(and(eq(globalListItems.id, id), eq(globalListItems.isActive, true)));
    return item;
  }

  async createGlobalListItem(data: InsertGlobalListItem): Promise<GlobalListItem> {
    const [item] = await db.insert(globalListItems)
      .values(data)
      .returning();
    return item;
  }

  async updateGlobalListItem(id: number, data: UpdateGlobalListItem): Promise<GlobalListItem | undefined> {
    const [item] = await db.update(globalListItems)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(globalListItems.id, id))
      .returning();
    return item;
  }

  async deleteGlobalListItem(id: number): Promise<boolean> {
    // Soft delete - mark as inactive
    const [item] = await db.update(globalListItems)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(globalListItems.id, id))
      .returning();
    return !!item;
  }

  // Combined operations
  async getGlobalListWithItems(listId: number): Promise<{
    list: GlobalList;
    items: GlobalListItem[];
  } | undefined> {
    const list = await this.getGlobalListById(listId);
    if (!list) return undefined;

    const items = await this.getGlobalListItems(listId);
    return { list, items };
  }

  // Bulk operations for list items
  async updateGlobalListItemsSortOrder(updates: { id: number; sortOrder: number }[]): Promise<void> {
    for (const update of updates) {
      await db.update(globalListItems)
        .set({ sortOrder: update.sortOrder, updatedAt: new Date() })
        .where(eq(globalListItems.id, update.id));
    }
  }
}

export const globalListsStorage = new GlobalListsStorage();