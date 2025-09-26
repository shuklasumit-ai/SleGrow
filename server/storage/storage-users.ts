import { eq, desc, and, or } from 'drizzle-orm';
import { db } from '../db';
import { users, userInvitations, departments } from '../../shared/schema';
import type { User, InsertUser, UserInvitation, InsertUserInvitation } from '../../shared/schema';
import { BaseStorage } from './base';
import { hashPassword, verifyPassword } from '../utils/auth';

export class UserStorage extends BaseStorage {
  // User operations
  async getUsers(): Promise<User[]> {
    return await db.select().from(users).where(eq(users.isActive, true)).orderBy(desc(users.createdAt));
  }

  async getUsersWithDetails(): Promise<User[]> {
    return await db.select().from(users).where(eq(users.isActive, true)).orderBy(desc(users.createdAt));
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(and(eq(users.id, id), eq(users.isActive, true)));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const userData = { ...insertUser };
    if (userData.password) {
      userData.password = await hashPassword(userData.password);
    }
    
    const [user] = await db.insert(users).values(userData).returning();
    return user;
  }

  async updateUser(id: number, updateData: Partial<InsertUser>): Promise<User | undefined> {
    const userData = { ...updateData };
    if (userData.password) {
      userData.password = await hashPassword(userData.password);
    }
    
    const [user] = await db.update(users)
      .set({ ...userData, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async deleteUser(id: number): Promise<boolean> {
    const [user] = await db.update(users)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return !!user;
  }

  async verifyUserPassword(email: string, password: string): Promise<User | null> {
    const user = await this.getUserByEmail(email);
    if (!user || !user.password) return null;
    
    const isValid = await verifyPassword(password, user.password);
    return isValid ? user : null;
  }

  async getUserCount(): Promise<number> {
    const result = await db.select().from(users).where(eq(users.isActive, true));
    return result.length;
  }

  async findUserByCredentials(identifier: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(
      or(eq(users.email, identifier), eq(users.username, identifier))
    );
    return user || undefined;
  }

  async approveUser(userId: number, adminId: number): Promise<User | undefined> {
    const [user] = await db.update(users)
      .set({ 
        status: 'active', 
        isActive: true, 
        adminApprovedAt: new Date(),
        adminApprovedBy: adminId,
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId))
      .returning();
    return user || undefined;
  }

  async deactivateUser(userId: number): Promise<boolean> {
    const [user] = await db.update(users)
      .set({ isActive: false, status: 'inactive', updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return !!user;
  }

  async activateUser(userId: number): Promise<boolean> {
    const [user] = await db.update(users)
      .set({ isActive: true, status: 'active', updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return !!user;
  }

  async resetUserPassword(userId: number, newPassword: string): Promise<boolean> {
    const hashedPassword = await hashPassword(newPassword);
    const [user] = await db.update(users)
      .set({ password: hashedPassword, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return !!user;
  }

  async cleanupExpiredInvitations(): Promise<number> {
    const result = await db.update(userInvitations)
      .set({ status: 'expired' })
      .where(and(
        eq(userInvitations.status, 'pending'),
        // Add condition to check expiration
      ))
      .returning();
    return result.length;
  }

  // User invitation operations
  async getInvitations(): Promise<UserInvitation[]> {
    return await db.select().from(userInvitations).orderBy(desc(userInvitations.createdAt));
  }

  async getInvitation(id: number): Promise<UserInvitation | undefined> {
    const [invitation] = await db.select().from(userInvitations).where(eq(userInvitations.id, id));
    return invitation || undefined;
  }

  async getInvitationByToken(token: string): Promise<UserInvitation | undefined> {
    const [invitation] = await db.select().from(userInvitations).where(eq(userInvitations.invitationToken, token));
    return invitation || undefined;
  }

  async inviteUser(insertInvitation: InsertUserInvitation): Promise<UserInvitation> {
    const [invitation] = await db.insert(userInvitations).values(insertInvitation).returning();
    return invitation;
  }

  async updateInvitation(id: number, updateData: Partial<InsertUserInvitation>): Promise<UserInvitation | undefined> {
    const [invitation] = await db.update(userInvitations)
      .set(updateData)
      .where(eq(userInvitations.id, id))
      .returning();
    return invitation || undefined;
  }

  async acceptInvitation(token: string, userData: Partial<InsertUser>): Promise<{ user: User; invitation: UserInvitation } | null> {
    const invitation = await this.getInvitationByToken(token);
    if (!invitation || invitation.status !== 'pending') return null;

    // Create the user account
    const newUser = await this.createUser({
      email: invitation.email,
      role: invitation.role,
      firstName: invitation.firstName || undefined,
      lastName: invitation.lastName || undefined,
      departmentId: invitation.departmentId || undefined,
      managerId: invitation.managerId || undefined,
      status: 'active',
      isActive: true,
      emailVerified: true,
      invitationAcceptedAt: new Date(),
      profileCompletedAt: new Date(),
      ...userData
    } as any);

    // Update invitation status
    const updatedInvitation = await this.updateInvitation(invitation.id, {
      status: 'accepted',
      acceptedAt: new Date()
    });

    return { user: newUser, invitation: updatedInvitation! };
  }

  async getUserInvitations(): Promise<UserInvitation[]> {
    return this.getInvitations();
  }

  async getUserInvitation(token: string): Promise<UserInvitation | undefined> {
    return this.getInvitationByToken(token);
  }
}