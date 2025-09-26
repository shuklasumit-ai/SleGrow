import { eq, desc, and } from 'drizzle-orm';
import { db } from '../db';
import { departments } from '../../shared/schema';
import type { Department, InsertDepartment } from '../../shared/schema';
import { BaseStorage } from './base';

export class DepartmentStorage extends BaseStorage {
  // Department operations
  async getDepartments(): Promise<Department[]> {
    return await db.select().from(departments).where(eq(departments.isActive, true)).orderBy(desc(departments.createdAt));
  }

  async getDepartment(id: number): Promise<Department | undefined> {
    const [department] = await db.select().from(departments).where(and(eq(departments.id, id), eq(departments.isActive, true)));
    return department || undefined;
  }

  async createDepartment(insertDepartment: InsertDepartment): Promise<Department> {
    const [department] = await db.insert(departments).values(insertDepartment).returning();
    return department;
  }

  async updateDepartment(id: number, updateData: Partial<InsertDepartment>): Promise<Department | undefined> {
    const [department] = await db.update(departments)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(departments.id, id))
      .returning();
    return department || undefined;
  }

  async deleteDepartment(id: number): Promise<boolean> {
    const [department] = await db.update(departments)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(departments.id, id))
      .returning();
    return !!department;
  }

  // Get departments with user count
  async getDepartmentsWithStats(): Promise<any[]> {
    const result = await this.executeRawQuery(`
      SELECT 
        d.id, d.name, d.description, d.is_active, d.created_at, d.updated_at,
        COUNT(u.id) as user_count,
        COUNT(CASE WHEN u.is_active = true THEN 1 END) as active_user_count
      FROM departments d
      LEFT JOIN users u ON d.id = u.department_id
      WHERE d.is_active = true
      GROUP BY d.id, d.name, d.description, d.is_active, d.created_at, d.updated_at
      ORDER BY d.created_at DESC
    `, []);
    
    return result;
  }
}