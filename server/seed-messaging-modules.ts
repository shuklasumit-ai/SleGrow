import { db } from './db';
import { systemModules, rolePermissions, roles } from '../shared/schema';
import { eq } from 'drizzle-orm';

/**
 * Seed script to add notification and messaging modules to the RBAC system
 * This should be run once after the database schema is deployed
 */
export async function seedMessagingModules() {
  try {
    console.log('Starting to seed notification and messaging modules...');

    // 1. Add Notifications module
    const [notificationModule] = await db.insert(systemModules).values({
      name: 'notifications',
      displayName: 'Notifications',
      description: 'System notifications and announcements management',
      category: 'communication',
      sortOrder: 100,
      isActive: true
    }).onConflictDoNothing().returning();

    console.log('Created notification module:', notificationModule);

    // 2. Add Internal Messaging module
    const [messagingModule] = await db.insert(systemModules).values({
      name: 'internal_messaging',
      displayName: 'Internal Messaging',
      description: 'User-to-user messaging and communication',
      category: 'communication',
      sortOrder: 101,
      isActive: true
    }).onConflictDoNothing().returning();

    console.log('Created messaging module:', messagingModule);

    // 3. Get all roles for permission assignment
    const allRoles = await db.select().from(roles).where(eq(roles.isActive, true));

    // 4. Set up default permissions for each role
    for (const role of allRoles) {
      // Notification permissions
      if (notificationModule) {
        let notificationPermissions;
        
        switch (role.name) {
          case 'admin':
            // Admin: Full access to notifications
            notificationPermissions = {
              canCreate: true,  // Can create system notifications
              canRead: true,
              canUpdate: true,
              canDelete: true,
              dataScope: 'organization'
            };
            break;
            
          case 'executive_member':
            // Executive: Can read all notifications, limited create
            notificationPermissions = {
              canCreate: false,
              canRead: true,
              canUpdate: false,
              canDelete: false,
              dataScope: 'organization'
            };
            break;
            
          case 'sales_manager':
          case 'sales_person':
            // Sales roles: Can only read notifications
            notificationPermissions = {
              canCreate: false,
              canRead: true,
              canUpdate: false,
              canDelete: false,
              dataScope: 'organization'
            };
            break;
            
          default:
            // Default: Read-only access
            notificationPermissions = {
              canCreate: false,
              canRead: true,
              canUpdate: false,
              canDelete: false,
              dataScope: 'organization'
            };
        }

        await db.insert(rolePermissions).values({
          roleId: role.id,
          moduleId: notificationModule.id,
          ...notificationPermissions,
          isActive: true
        }).onConflictDoNothing();
      }

      // Internal Messaging permissions
      if (messagingModule) {
        let messagingPermissions;
        
        switch (role.name) {
          case 'admin':
            // Admin: Full messaging access including viewing all messages
            messagingPermissions = {
              canCreate: true,  // Can send messages
              canRead: true,    // Can read messages
              canUpdate: true,  // Can edit own messages
              canDelete: true,  // Can delete messages
              dataScope: 'organization' // Can see all org messages if needed
            };
            break;
            
          case 'executive_member':
            // Executive: Full messaging but own scope
            messagingPermissions = {
              canCreate: true,
              canRead: true,
              canUpdate: true,
              canDelete: true,
              dataScope: 'team' // Can message team members
            };
            break;
            
          case 'sales_manager':
            // Manager: Can message team members
            messagingPermissions = {
              canCreate: true,
              canRead: true,
              canUpdate: true,
              canDelete: true,
              dataScope: 'team'
            };
            break;
            
          case 'sales_person':
            // Sales person: Can message within team
            messagingPermissions = {
              canCreate: true,
              canRead: true,
              canUpdate: true,  // Can edit own messages
              canDelete: false, // Cannot delete messages
              dataScope: 'team'
            };
            break;
            
          default:
            // Default: Basic messaging
            messagingPermissions = {
              canCreate: true,
              canRead: true,
              canUpdate: false,
              canDelete: false,
              dataScope: 'own'
            };
        }

        await db.insert(rolePermissions).values({
          roleId: role.id,
          moduleId: messagingModule.id,
          ...messagingPermissions,
          isActive: true
        }).onConflictDoNothing();
      }
    }

    console.log('Successfully seeded notification and messaging modules with permissions');
    return { notificationModule, messagingModule };
    
  } catch (error) {
    console.error('Error seeding messaging modules:', error);
    throw error;
  }
}

// Run if called directly
seedMessagingModules()
  .then(() => {
    console.log('Messaging modules seeded successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Failed to seed messaging modules:', error);
    process.exit(1);
  });