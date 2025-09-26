import { eq, desc, and } from 'drizzle-orm';
import { db } from '../db';
import { teams, teamMemberships, teamMembershipLogs } from '../../shared/schema';
import type { Team, InsertTeam, TeamMembership, InsertTeamMembership, TeamMembershipLog, InsertTeamMembershipLog } from '../../shared/schema';
import { BaseStorage } from './base';

export class TeamStorage extends BaseStorage {
  // Team operations
  async getTeams(): Promise<Team[]> {
    return await db.select().from(teams).where(eq(teams.isActive, true)).orderBy(desc(teams.createdAt));
  }

  async getTeam(id: number): Promise<Team | undefined> {
    const [team] = await db.select().from(teams).where(and(eq(teams.id, id), eq(teams.isActive, true)));
    return team || undefined;
  }

  async createTeam(insertTeam: InsertTeam): Promise<Team> {
    const [team] = await db.insert(teams).values(insertTeam).returning();
    return team;
  }

  async updateTeam(id: number, updateData: Partial<InsertTeam>): Promise<Team | undefined> {
    const [team] = await db.update(teams)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(teams.id, id))
      .returning();
    return team || undefined;
  }

  async deleteTeam(id: number): Promise<boolean> {
    const [team] = await db.update(teams)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(teams.id, id))
      .returning();
    return !!team;
  }

  // Team membership operations
  async getTeamMemberships(teamId?: number): Promise<TeamMembership[]> {
    if (teamId) {
      return await db.select().from(teamMemberships)
        .where(and(eq(teamMemberships.teamId, teamId), eq(teamMemberships.isActive, true)))
        .orderBy(desc(teamMemberships.addedAt));
    }
    return await db.select().from(teamMemberships)
      .where(eq(teamMemberships.isActive, true))
      .orderBy(desc(teamMemberships.addedAt));
  }

  async addTeamMember(insertMembership: InsertTeamMembership): Promise<TeamMembership> {
    const [membership] = await db.insert(teamMemberships).values(insertMembership).returning();
    
    // Log the membership addition
    await this.logTeamMembershipAction({
      teamId: membership.teamId,
      userId: membership.userId,
      action: 'added',
      performedBy: insertMembership.addedBy,
      notes: `Added with role: ${membership.role}`
    });
    
    return membership;
  }

  async removeTeamMember(teamId: number, userId: number, removedBy: number): Promise<boolean> {
    const [membership] = await db.update(teamMemberships)
      .set({ 
        isActive: false, 
        removedBy,
        removedAt: new Date()
      })
      .where(and(
        eq(teamMemberships.teamId, teamId),
        eq(teamMemberships.userId, userId),
        eq(teamMemberships.isActive, true)
      ))
      .returning();
    
    if (membership) {
      // Log the membership removal
      await this.logTeamMembershipAction({
        teamId,
        userId,
        action: 'removed',
        performedBy: removedBy,
        previousRole: membership.role
      });
    }
    
    return !!membership;
  }

  async updateTeamMemberRole(teamId: number, userId: number, newRole: string, updatedBy: number): Promise<TeamMembership | undefined> {
    const [membership] = await db.update(teamMemberships)
      .set({ role: newRole })
      .where(and(
        eq(teamMemberships.teamId, teamId),
        eq(teamMemberships.userId, userId),
        eq(teamMemberships.isActive, true)
      ))
      .returning();
    
    if (membership) {
      // Log the role change
      await this.logTeamMembershipAction({
        teamId,
        userId,
        action: 'role_changed',
        performedBy: updatedBy,
        newRole
      });
    }
    
    return membership || undefined;
  }

  async getTeamMembersWithUserData(teamId: number): Promise<any[]> {
    const result = await this.executeRawQuery(`
      SELECT 
        tm.id, tm.team_id, tm.user_id, tm.role, tm.added_at,
        u.id as actual_user_id, u.first_name, u.last_name, u.email, u.role as user_role
      FROM team_memberships tm
      LEFT JOIN users u ON tm.user_id = u.id
      WHERE tm.team_id = $1 AND tm.is_active = true AND (u.is_active = true OR u.is_active IS NULL)
      ORDER BY tm.added_at ASC
    `, [teamId]);
    
    return result.map(row => ({
      id: row.id,
      teamId: row.team_id,
      userId: row.user_id,
      role: row.role,
      addedAt: row.added_at,
      user: row.actual_user_id ? {
        id: row.actual_user_id,
        firstName: row.first_name,
        lastName: row.last_name,
        email: row.email,
        role: row.user_role
      } : null
    }));
  }

  // Team membership logs
  async logTeamMembershipAction(logData: InsertTeamMembershipLog): Promise<TeamMembershipLog> {
    const [log] = await db.insert(teamMembershipLogs).values(logData).returning();
    return log;
  }

  async getTeamMembershipLogs(teamId?: number): Promise<TeamMembershipLog[]> {
    if (teamId) {
      return await db.select().from(teamMembershipLogs)
        .where(eq(teamMembershipLogs.teamId, teamId))
        .orderBy(desc(teamMembershipLogs.createdAt));
    }
    return await db.select().from(teamMembershipLogs)
      .orderBy(desc(teamMembershipLogs.createdAt));
  }

  // Team statistics
  async getTeamStats(): Promise<{ totalTeams: number; totalMembers: number; activeTeams: number }> {
    try {
      // Get total teams count
      const totalTeamsResult = await db.select().from(teams).where(eq(teams.isActive, true));
      const totalTeams = totalTeamsResult.length;
      
      // Get active teams (teams with members)
      const activeTeamsResult = await db.select().from(teams)
        .leftJoin(teamMemberships, and(
          eq(teams.id, teamMemberships.teamId),
          eq(teamMemberships.isActive, true)
        ))
        .where(eq(teams.isActive, true));
      
      const activeTeamsSet = new Set();
      activeTeamsResult.forEach(result => {
        if (result.team_memberships) {
          activeTeamsSet.add(result.teams.id);
        }
      });
      
      // Get total members count
      const totalMembersResult = await db.select().from(teamMemberships)
        .where(eq(teamMemberships.isActive, true));
      const totalMembers = totalMembersResult.length;
      
      return {
        totalTeams,
        totalMembers,
        activeTeams: activeTeamsSet.size
      };
    } catch (error) {
      console.error('Error in getTeamStats:', error);
      return {
        totalTeams: 0,
        totalMembers: 0,
        activeTeams: 0
      };
    }
  }

  // Get teams with member details
  async getTeamsWithMembers(): Promise<any[]> {
    const result = await this.executeRawQuery(`
      SELECT 
        t.id as team_id, t.name as team_name, t.description, t.is_active,
        t.created_at as team_created_at, t.updated_at as team_updated_at,
        tm.id as membership_id, tm.role as member_role, tm.added_at,
        u.id as user_id, u.first_name, u.last_name, u.email, u.role as user_role
      FROM teams t
      LEFT JOIN team_memberships tm ON t.id = tm.team_id AND tm.is_active = true
      LEFT JOIN users u ON tm.user_id = u.id AND u.is_active = true
      WHERE t.is_active = true
      ORDER BY t.created_at DESC, tm.added_at ASC
    `, []);
    
    // Group the results by team
    const teamsMap = new Map();
    
    for (const row of result) {
      if (!teamsMap.has(row.team_id)) {
        teamsMap.set(row.team_id, {
          id: row.team_id,
          name: row.team_name,
          description: row.description,
          isActive: row.is_active,
          createdAt: row.team_created_at,
          updatedAt: row.team_updated_at,
          members: []
        });
      }
      
      if (row.user_id) {
        teamsMap.get(row.team_id).members.push({
          membershipId: row.membership_id,
          role: row.member_role,
          addedAt: row.added_at,
          user: {
            id: row.user_id,
            firstName: row.first_name,
            lastName: row.last_name,
            email: row.email,
            role: row.user_role
          }
        });
      }
    }
    
    return Array.from(teamsMap.values());
  }
}