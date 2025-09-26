import { db } from "../db";
import { sql } from "drizzle-orm";

export class BaseStorage {
  protected async executeRawQuery(query: string, params: any[] = []): Promise<any[]> {
    try {
      const result = await db.execute(sql.raw(query));
      return result.rows as any[];
    } catch (error) {
      console.error('Raw query execution error:', error);
      throw error;
    }
  }
}