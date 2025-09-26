import { pool } from '../db';

// Base class for all storage modules
export abstract class BaseStorage {
  // High-performance raw SQL queries to bypass ORM overhead
  protected async executeRawQuery(query: string, params: any[]): Promise<any[]> {
    const client = await pool.connect();
    try {
      const result = await client.query(query, params);
      return result.rows;
    } finally {
      client.release();
    }
  }

  // Helper method for single row queries
  protected async executeRawQuerySingle(query: string, params: any[]): Promise<any | null> {
    const results = await this.executeRawQuery(query, params);
    return results.length > 0 ? results[0] : null;
  }
}