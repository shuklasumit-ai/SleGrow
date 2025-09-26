import { db } from "../db";
import { reportPermissions, reports, roles } from "@shared/schema";
import { eq, and, inArray } from "drizzle-orm";
import type { 
  InsertReportPermission, 
  UpdateReportPermission, 
  ReportPermission 
} from "@shared/schema";

export class ReportPermissionsStorage {
  
  // Get all report permissions for all roles
  async getAllReportPermissions(): Promise<ReportPermission[]> {
    return await db.select().from(reportPermissions);
  }

  // Get report permissions for a specific role
  async getReportPermissionsByRole(roleId: number): Promise<ReportPermission[]> {
    return await db
      .select()
      .from(reportPermissions)
      .where(eq(reportPermissions.roleId, roleId));
  }

  // Get a specific report permission
  async getReportPermission(roleId: number, reportId: number): Promise<ReportPermission | undefined> {
    const [permission] = await db
      .select()
      .from(reportPermissions)
      .where(
        and(
          eq(reportPermissions.roleId, roleId),
          eq(reportPermissions.reportId, reportId)
        )
      );
    return permission;
  }

  // Create or update a report permission
  async upsertReportPermission(permission: InsertReportPermission): Promise<ReportPermission> {
    const existing = await this.getReportPermission(permission.roleId, permission.reportId);
    
    if (existing) {
      // Update existing permission
      const [updated] = await db
        .update(reportPermissions)
        .set({ 
          canAccess: permission.canAccess,
          updatedAt: new Date()
        })
        .where(
          and(
            eq(reportPermissions.roleId, permission.roleId),
            eq(reportPermissions.reportId, permission.reportId)
          )
        )
        .returning();
      return updated;
    } else {
      // Create new permission
      const [created] = await db
        .insert(reportPermissions)
        .values(permission)
        .returning();
      return created;
    }
  }

  // Bulk update report permissions for a role
  async bulkUpdateReportPermissions(roleId: number, permissions: { reportId: number; canAccess: boolean }[]): Promise<void> {
    for (const permission of permissions) {
      await this.upsertReportPermission({
        roleId,
        reportId: permission.reportId,
        canAccess: permission.canAccess
      });
    }
  }

  // Delete a report permission
  async deleteReportPermission(roleId: number, reportId: number): Promise<void> {
    await db
      .delete(reportPermissions)
      .where(
        and(
          eq(reportPermissions.roleId, roleId),
          eq(reportPermissions.reportId, reportId)
        )
      );
  }

  // Get report permissions matrix (all roles x all reports)
  async getReportPermissionsMatrix() {
    const [allReports, allRoles, allPermissions] = await Promise.all([
      db.select().from(reports).where(eq(reports.isActive, true)),
      db.select().from(roles).where(eq(roles.isActive, true)),
      db.select().from(reportPermissions)
    ]);

    // Create a matrix structure
    const matrix = allRoles.map(role => ({
      role,
      permissions: allReports.map(report => {
        const permission = allPermissions.find(
          p => p.roleId === role.id && p.reportId === report.id
        );
        return {
          report,
          canAccess: permission?.canAccess || false,
          permissionId: permission?.id
        };
      })
    }));

    return {
      roles: allRoles,
      reports: allReports,
      matrix
    };
  }

  // Initialize default report permissions for all roles
  async initializeDefaultReportPermissions(): Promise<void> {
    const [allReports, allRoles] = await Promise.all([
      db.select().from(reports).where(eq(reports.isActive, true)),
      db.select().from(roles).where(eq(roles.isActive, true))
    ]);

    const defaultPermissions = [];
    
    for (const role of allRoles) {
      for (const report of allReports) {
        const existing = await this.getReportPermission(role.id, report.id);
        if (!existing) {
          // Default permissions based on role hierarchy
          const canAccess = role.hierarchyLevel <= 2; // Admin and Executive get access by default
          defaultPermissions.push({
            roleId: role.id,
            reportId: report.id,
            canAccess
          });
        }
      }
    }

    if (defaultPermissions.length > 0) {
      await db.insert(reportPermissions).values(defaultPermissions);
    }
  }

  // Check if a role can access a specific report
  async canRoleAccessReport(roleId: number, reportId: number): Promise<boolean> {
    const permission = await this.getReportPermission(roleId, reportId);
    return permission?.canAccess || false;
  }

  // Get accessible reports for a role
  async getAccessibleReportsForRole(roleId: number) {
    return await db
      .select({
        id: reports.id,
        name: reports.name,
        description: reports.description,
        categoryId: reports.categoryId,
        reportType: reports.reportType,
        isPublic: reports.isPublic,
        canAccess: reportPermissions.canAccess
      })
      .from(reports)
      .leftJoin(
        reportPermissions,
        and(
          eq(reportPermissions.reportId, reports.id),
          eq(reportPermissions.roleId, roleId)
        )
      )
      .where(eq(reports.isActive, true));
  }
}