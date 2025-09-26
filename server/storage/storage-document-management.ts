import { eq, and, desc, asc, sql, like, ilike, isNull, inArray, getTableColumns } from "drizzle-orm";
import { db } from "../db";
import {
  cloudStorageConfigurations,
  documentTaxonomy,
  documentRegistry,
  documentAccessLog,
  documentSharing,
  type InsertCloudStorageConfiguration,
  type UpdateCloudStorageConfiguration,
  type CloudStorageConfiguration,
  type InsertDocumentTaxonomy,
  type UpdateDocumentTaxonomy,
  type DocumentTaxonomy,
  type InsertDocumentRegistry,
  type UpdateDocumentRegistry,
  type DocumentRegistry,
  type InsertDocumentAccessLog,
  type DocumentAccessLog,
  type InsertDocumentSharing,
  type UpdateDocumentSharing,
  type DocumentSharing,
  users
} from "../../shared/schema.js";
import { AdvancedSearchMixin, type AdvancedSearchGroup } from './advanced-search-base';

// =================================
// Cloud Storage Configuration Management
// =================================

export class CloudStorageConfigurationStorage {
  async getAll(): Promise<CloudStorageConfiguration[]> {
    const result = await db.execute(sql`
      SELECT 
        id,
        provider_name as "providerName",
        provider_display_name as "providerDisplayName", 
        is_active as "isActive",
        is_primary as "isPrimary",
        api_credentials as "apiCredentials",
        access_token as "accessToken",
        refresh_token as "refreshToken",
        token_expires_at as "tokenExpiresAt",
        root_folder_name as "rootFolderName",
        root_folder_id as "rootFolderId",
        connection_status as "connectionStatus",
        last_sync_at as "lastSyncAt",
        last_error_message as "lastErrorMessage",
        configured_by as "configuredBy",
        created_at as "createdAt",
        updated_at as "updatedAt"
      FROM cloud_storage_providers 
      ORDER BY is_primary DESC, provider_display_name ASC
    `);
    return result.rows as CloudStorageConfiguration[];
  }

  async getById(id: number): Promise<CloudStorageConfiguration | undefined> {
    const result = await db.execute(sql`
      SELECT 
        id,
        provider_name as "providerName",
        provider_display_name as "providerDisplayName", 
        is_active as "isActive",
        is_primary as "isPrimary",
        api_credentials as "apiCredentials",
        access_token as "accessToken",
        refresh_token as "refreshToken",
        token_expires_at as "tokenExpiresAt",
        root_folder_name as "rootFolderName",
        root_folder_id as "rootFolderId",
        connection_status as "connectionStatus",
        last_sync_at as "lastSyncAt",
        last_error_message as "lastErrorMessage",
        configured_by as "configuredBy",
        created_at as "createdAt",
        updated_at as "updatedAt"
      FROM cloud_storage_providers WHERE id = ${id}
    `);
    return result.rows[0] as CloudStorageConfiguration || undefined;
  }

  async getByProvider(providerName: string): Promise<CloudStorageConfiguration | undefined> {
    const result = await db.execute(sql`
      SELECT * FROM cloud_storage_providers WHERE provider_name = ${providerName}
    `);
    return result.rows[0] as CloudStorageConfiguration || undefined;
  }

  async getPrimaryProvider(): Promise<CloudStorageConfiguration | undefined> {
    const result = await db.execute(sql`
      SELECT * FROM cloud_storage_providers WHERE is_primary = true
    `);
    return result.rows[0] as CloudStorageConfiguration || undefined;
  }

  async getActiveProviders(): Promise<CloudStorageConfiguration[]> {
    const result = await db.execute(sql`
      SELECT 
        id,
        provider_name as "providerName",
        provider_display_name as "providerDisplayName", 
        is_active as "isActive",
        is_primary as "isPrimary",
        api_credentials as "apiCredentials",
        access_token as "accessToken",
        refresh_token as "refreshToken",
        token_expires_at as "tokenExpiresAt",
        root_folder_name as "rootFolderName",
        root_folder_id as "rootFolderId",
        connection_status as "connectionStatus",
        last_sync_at as "lastSyncAt",
        last_error_message as "lastErrorMessage",
        configured_by as "configuredBy",
        created_at as "createdAt",
        updated_at as "updatedAt"
      FROM cloud_storage_providers 
      WHERE is_active = true 
      ORDER BY is_primary DESC, provider_display_name ASC
    `);
    return result.rows as CloudStorageConfiguration[];
  }

  async create(data: InsertCloudStorageConfiguration): Promise<CloudStorageConfiguration> {
    // If this is being set as primary, unset all other primary providers
    if (data.isPrimary) {
      await db.execute(sql`
        UPDATE cloud_storage_providers 
        SET is_primary = false 
        WHERE is_primary = true
      `);
    }

    const result = await db.execute(sql`
      INSERT INTO cloud_storage_providers (
        provider_name, provider_display_name, is_active, is_primary,
        api_credentials, root_folder_name, connection_status, configured_by
      ) VALUES (
        ${data.providerName}, ${data.providerDisplayName}, ${data.isActive || false}, ${data.isPrimary || false},
        ${JSON.stringify(data.apiCredentials)}, ${data.rootFolderName}, 'pending', ${data.configuredBy}
      ) RETURNING 
        id,
        provider_name as "providerName",
        provider_display_name as "providerDisplayName", 
        is_active as "isActive",
        is_primary as "isPrimary",
        api_credentials as "apiCredentials",
        access_token as "accessToken",
        refresh_token as "refreshToken",
        token_expires_at as "tokenExpiresAt",
        root_folder_name as "rootFolderName",
        root_folder_id as "rootFolderId",
        connection_status as "connectionStatus",
        last_sync_at as "lastSyncAt",
        last_error_message as "lastErrorMessage",
        configured_by as "configuredBy",
        created_at as "createdAt",
        updated_at as "updatedAt"
    `);
    return result.rows[0] as CloudStorageConfiguration;
  }

  async update(id: number, data: UpdateCloudStorageConfiguration): Promise<CloudStorageConfiguration | undefined> {
    // If this is being set as primary, unset all other primary providers
    if (data.isPrimary) {
      await db.execute(sql`
        UPDATE cloud_storage_providers
        SET is_primary = false 
        WHERE is_primary = true AND id != ${id}
      `);
    }

    // Build update clauses using individual SQL fragments
    const updateClauses = [];
    
    if (data.providerDisplayName !== undefined) {
      updateClauses.push(sql`provider_display_name = ${data.providerDisplayName}`);
    }
    if (data.isActive !== undefined) {
      updateClauses.push(sql`is_active = ${data.isActive}`);
    }
    if (data.isPrimary !== undefined) {
      updateClauses.push(sql`is_primary = ${data.isPrimary}`);
    }
    if (data.rootFolderName !== undefined) {
      updateClauses.push(sql`root_folder_name = ${data.rootFolderName}`);
    }
    if (data.rootFolderId !== undefined) {
      updateClauses.push(sql`root_folder_id = ${data.rootFolderId}`);
    }
    if (data.apiCredentials !== undefined) {
      updateClauses.push(sql`api_credentials = ${JSON.stringify(data.apiCredentials)}`);
    }
    if (data.connectionStatus !== undefined) {
      updateClauses.push(sql`connection_status = ${data.connectionStatus}`);
    }
    if (data.lastSyncAt !== undefined) {
      updateClauses.push(sql`last_sync_at = ${data.lastSyncAt}`);
    }
    if (data.lastErrorMessage !== undefined) {
      updateClauses.push(sql`last_error_message = ${data.lastErrorMessage}`);
    }

    if (updateClauses.length === 0) return undefined;

    // Join update clauses with commas
    const updateSql = sql.join(updateClauses, sql`, `);
    
    const result = await db.execute(sql`
      UPDATE cloud_storage_providers 
      SET ${updateSql}
      WHERE id = ${id}
      RETURNING *
    `);
    
    return result.rows[0] as CloudStorageConfiguration || undefined;
  }

  async delete(id: number): Promise<boolean> {
    const result = await db.execute(sql`
      DELETE FROM cloud_storage_providers WHERE id = ${id}
    `);
    return (result.rowCount || 0) > 0;
  }

  async updateConnectionStatus(id: number, status: string, errorMessage?: string): Promise<void> {
    await db.execute(sql`
      UPDATE cloud_storage_providers
      SET connection_status = ${status},
          last_error_message = ${errorMessage || null},
          last_sync_at = ${status === 'connected' ? sql`NOW()` : sql`NULL`}
      WHERE id = ${id}
    `);
  }
}

// =================================
// Document Taxonomy Management
// =================================

export class DocumentTaxonomyStorage {
  async getAll(): Promise<DocumentTaxonomy[]> {
    const result = await db
      .select()
      .from(documentTaxonomy)
      .where(eq(documentTaxonomy.isActive, true))
      .orderBy(asc(documentTaxonomy.level), asc(documentTaxonomy.sortOrder), asc(documentTaxonomy.name));
    return result as DocumentTaxonomy[];
  }

  async getById(id: number): Promise<DocumentTaxonomy | undefined> {
    const result = await db
      .select()
      .from(documentTaxonomy)
      .where(and(
        eq(documentTaxonomy.id, id),
        eq(documentTaxonomy.isActive, true)
      ));
    return result[0] as DocumentTaxonomy || undefined;
  }

  async getByParentId(parentId: number | null): Promise<DocumentTaxonomy[]> {
    const condition = parentId === null 
      ? isNull(documentTaxonomy.parentId)
      : eq(documentTaxonomy.parentId, parentId);

    const result = await db
      .select()
      .from(documentTaxonomy)
      .where(and(
        condition,
        eq(documentTaxonomy.isActive, true)
      ))
      .orderBy(asc(documentTaxonomy.sortOrder), asc(documentTaxonomy.name));
    return result as DocumentTaxonomy[];
  }

  async getRootCategories(): Promise<DocumentTaxonomy[]> {
    const result = await db
      .select()
      .from(documentTaxonomy)
      .where(and(
        isNull(documentTaxonomy.parentId),
        eq(documentTaxonomy.isActive, true)
      ))
      .orderBy(asc(documentTaxonomy.sortOrder), asc(documentTaxonomy.name));
    return result as DocumentTaxonomy[];
  }

  async getHierarchyPath(id: number): Promise<DocumentTaxonomy[]> {
    // Get the full hierarchy path for a given taxonomy ID
    const path: DocumentTaxonomy[] = [];
    let currentId: number | null = id;

    while (currentId !== null) {
      const [taxonomy] = await db
        .select()
        .from(documentTaxonomy)
        .where(eq(documentTaxonomy.id, currentId));

      if (!taxonomy) break;
      
      path.unshift(taxonomy);
      currentId = taxonomy.parentId;
    }

    return path;
  }

  async create(data: InsertDocumentTaxonomy): Promise<DocumentTaxonomy> {
    // Calculate level based on parent
    let level = 0;
    let path = `/${data.name}`;

    if (data.parentId) {
      const parent = await this.getById(data.parentId);
      if (parent) {
        level = parent.level + 1;
        path = `${parent.path}/${data.name}`;
      }
    }

    const [taxonomy] = await db
      .insert(documentTaxonomy)
      .values({
        ...data,
        level,
        path
      })
      .returning();
    return taxonomy;
  }

  async update(id: number, data: UpdateDocumentTaxonomy): Promise<DocumentTaxonomy | undefined> {
    // Recalculate path if name or parent changed
    let updates = { ...data, updatedAt: new Date() };

    if (data.name || data.parentId !== undefined) {
      const current = await this.getById(id);
      if (current) {
        let level = 0;
        let path = `/${data.name || current.name}`;

        if (data.parentId !== undefined && data.parentId !== null) {
          const parent = await this.getById(data.parentId);
          if (parent) {
            level = parent.level + 1;
            path = `${parent.path}/${data.name || current.name}`;
          }
        }

        updates = { ...updates, level, path };
      }
    }

    const [taxonomy] = await db
      .update(documentTaxonomy)
      .set(updates)
      .where(eq(documentTaxonomy.id, id))
      .returning();
    return taxonomy || undefined;
  }

  async softDelete(id: number): Promise<boolean> {
    const result = await db
      .update(documentTaxonomy)
      .set({ 
        isActive: false,
        updatedAt: new Date()
      })
      .where(eq(documentTaxonomy.id, id));
    return result.rowCount > 0;
  }

  async hardDelete(id: number): Promise<boolean> {
    const result = await db
      .delete(documentTaxonomy)
      .where(eq(documentTaxonomy.id, id));
    return result.rowCount > 0;
  }

  async updateDocumentCount(id: number): Promise<void> {
    const [result] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(documentRegistry)
      .where(and(
        eq(documentRegistry.taxonomyId, id),
        eq(documentRegistry.status, 'active')
      ));

    await db
      .update(documentTaxonomy)
      .set({ 
        documentCount: result?.count || 0,
        updatedAt: new Date()
      })
      .where(eq(documentTaxonomy.id, id));
  }
}

// =================================
// Document Registry Management
// =================================

export class DocumentRegistryStorage extends AdvancedSearchMixin {
  async getAll(filters?: {
    taxonomyId?: number;
    linkedEntityType?: string;
    linkedEntityId?: number;
    status?: string;
    tags?: string[];
    search?: string;
  }): Promise<DocumentRegistry[]> {
    // Use proper joins to get taxonomyName and createdByName that frontend expects
    let query = db
      .select({
        // Document fields
        id: documentRegistry.id,
        name: documentRegistry.name,
        originalName: documentRegistry.originalName,
        description: documentRegistry.description,
        fileType: documentRegistry.fileType,
        mimeType: documentRegistry.mimeType,
        fileSize: documentRegistry.fileSize,
        filePath: documentRegistry.filePath,
        cloudProviderId: documentRegistry.cloudProviderId,
        cloudFileId: documentRegistry.cloudFileId,
        cloudFileUrl: documentRegistry.cloudFileUrl,
        downloadUrl: documentRegistry.downloadUrl,
        taxonomyId: documentRegistry.taxonomyId,
        linkedEntityType: documentRegistry.linkedEntityType,
        linkedEntityId: documentRegistry.linkedEntityId,
        versionNumber: documentRegistry.versionNumber,
        versionLabel: documentRegistry.versionLabel,
        isCurrentVersion: documentRegistry.isCurrentVersion,
        parentDocumentId: documentRegistry.parentDocumentId,
        versionCreatedBy: documentRegistry.versionCreatedBy,
        versionNotes: documentRegistry.versionNotes,
        versionCreatedAt: documentRegistry.versionCreatedAt,
        version: documentRegistry.version,
        isLatestVersion: documentRegistry.isLatestVersion,
        accessLevel: documentRegistry.accessLevel,
        allowedUserIds: documentRegistry.allowedUserIds,
        allowedTeamIds: documentRegistry.allowedTeamIds,
        tags: documentRegistry.tags,
        customMetadata: documentRegistry.customMetadata,
        status: documentRegistry.status,
        isEncrypted: documentRegistry.isEncrypted,
        lastSyncedAt: documentRegistry.lastSyncedAt,
        cloudLastModified: documentRegistry.cloudLastModified,
        syncStatus: documentRegistry.syncStatus,
        uploadedBy: documentRegistry.uploadedBy,
        lastModifiedBy: documentRegistry.lastModifiedBy,
        createdAt: documentRegistry.createdAt,
        updatedAt: documentRegistry.updatedAt,
        // Joined fields that frontend expects
        taxonomyName: documentTaxonomy.name,
        createdByName: sql<string>`COALESCE(${users.firstName} || ' ' || ${users.lastName}, '')`
      })
      .from(documentRegistry)
      .leftJoin(documentTaxonomy, eq(documentRegistry.taxonomyId, documentTaxonomy.id))
      .leftJoin(users, eq(documentRegistry.uploadedBy, users.id));
    
    const conditions = [];

    if (filters?.taxonomyId) {
      conditions.push(eq(documentRegistry.taxonomyId, filters.taxonomyId));
    }

    if (filters?.linkedEntityType) {
      conditions.push(eq(documentRegistry.linkedEntityType, filters.linkedEntityType));
    }

    if (filters?.linkedEntityId) {
      conditions.push(eq(documentRegistry.linkedEntityId, filters.linkedEntityId));
    }

    if (filters?.status) {
      conditions.push(eq(documentRegistry.status, filters.status));
    } else {
      conditions.push(eq(documentRegistry.status, 'active'));
    }

    // Only show current versions by default (latest version of each document group)
    conditions.push(eq(documentRegistry.isCurrentVersion, true));

    if (filters?.search) {
      conditions.push(
        sql`(${documentRegistry.name} ILIKE ${`%${filters.search}%`} OR 
             ${documentRegistry.description} ILIKE ${`%${filters.search}%`} OR
             ${documentRegistry.originalName} ILIKE ${`%${filters.search}%`})`
      );
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    return await query.orderBy(desc(documentRegistry.createdAt));
  }

  async getById(id: number): Promise<DocumentRegistry | undefined> {
    const [document] = await db
      .select()
      .from(documentRegistry)
      .where(eq(documentRegistry.id, id));
    return document || undefined;
  }

  async getByCloudFileId(cloudFileId: string, cloudProviderId: number): Promise<DocumentRegistry | undefined> {
    const [document] = await db
      .select()
      .from(documentRegistry)
      .where(and(
        eq(documentRegistry.cloudFileId, cloudFileId),
        eq(documentRegistry.cloudProviderId, cloudProviderId)
      ));
    return document || undefined;
  }

  async getByEntityLink(entityType: string, entityId: number): Promise<DocumentRegistry[]> {
    return await db
      .select()
      .from(documentRegistry)
      .where(and(
        eq(documentRegistry.linkedEntityType, entityType),
        eq(documentRegistry.linkedEntityId, entityId),
        eq(documentRegistry.status, 'active'),
        eq(documentRegistry.isCurrentVersion, true)
      ))
      .orderBy(desc(documentRegistry.createdAt));
  }

  // Get all versions of a document (for version history)
  async getVersionHistory(documentId: number): Promise<DocumentRegistry[]> {
    // Get the document to find its parent or use it as parent if it's the original
    const document = await this.getById(documentId);
    if (!document) return [];

    const parentId = document.parentDocumentId || documentId;

    return await db
      .select()
      .from(documentRegistry)
      .where(and(
        sql`(${documentRegistry.id} = ${parentId} OR ${documentRegistry.parentDocumentId} = ${parentId})`,
        eq(documentRegistry.status, 'active')
      ))
      .orderBy(desc(documentRegistry.versionNumber));
  }

  // Check if document has multiple versions
  async hasMultipleVersions(documentId: number): Promise<boolean> {
    const document = await this.getById(documentId);
    if (!document) return false;

    const parentId = document.parentDocumentId || documentId;

    const [result] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(documentRegistry)
      .where(and(
        sql`(${documentRegistry.id} = ${parentId} OR ${documentRegistry.parentDocumentId} = ${parentId})`,
        eq(documentRegistry.status, 'active')
      ));

    return (result?.count || 0) > 1;
  }

  async create(data: InsertDocumentRegistry): Promise<DocumentRegistry> {
    // For Drizzle ORM with JSONB columns, pass JavaScript objects/arrays directly
    // Drizzle handles the JSON serialization automatically
    const processedData = {
      ...data,
      tags: data.tags || [],  // Pass as JavaScript array
      customMetadata: data.customMetadata || {},  // Pass as JavaScript object
      allowedUserIds: data.allowedUserIds || null,  // Pass as JavaScript array or null
      allowedTeamIds: data.allowedTeamIds || null   // Pass as JavaScript array or null
    };

    console.log('Inserting document with JSONB data (Drizzle format):', {
      name: processedData.name,
      filePath: processedData.filePath,
      tags: processedData.tags,
      customMetadata: processedData.customMetadata,
      tagsType: typeof processedData.tags,
      tagsIsArray: Array.isArray(processedData.tags)
    });

    const [document] = await db
      .insert(documentRegistry)
      .values(processedData)
      .returning();

    // Update taxonomy document count
    const taxonomyStorage = new DocumentTaxonomyStorage();
    await taxonomyStorage.updateDocumentCount(document.taxonomyId);

    return document;
  }

  async update(id: number, data: UpdateDocumentRegistry): Promise<DocumentRegistry | undefined> {
    const [document] = await db
      .update(documentRegistry)
      .set({
        ...data,
        updatedAt: new Date()
      })
      .where(eq(documentRegistry.id, id))
      .returning();
    return document || undefined;
  }

  async updateSyncStatus(id: number, syncStatus: string, lastSyncedAt?: Date): Promise<void> {
    await db
      .update(documentRegistry)
      .set({
        syncStatus,
        lastSyncedAt: lastSyncedAt || new Date(),
        updatedAt: new Date()
      })
      .where(eq(documentRegistry.id, id));
  }

  async softDelete(id: number): Promise<boolean> {
    const result = await db
      .update(documentRegistry)
      .set({ 
        status: 'deleted',
        updatedAt: new Date()
      })
      .where(eq(documentRegistry.id, id));

    if (result.rowCount > 0) {
      // Update taxonomy document count
      const document = await this.getById(id);
      if (document) {
        const taxonomyStorage = new DocumentTaxonomyStorage();
        await taxonomyStorage.updateDocumentCount(document.taxonomyId);
      }
    }

    return result.rowCount > 0;
  }

  async hardDelete(id: number): Promise<boolean> {
    const document = await this.getById(id);
    
    const result = await db
      .delete(documentRegistry)
      .where(eq(documentRegistry.id, id));

    if (result.rowCount > 0 && document) {
      // Update taxonomy document count
      const taxonomyStorage = new DocumentTaxonomyStorage();
      await taxonomyStorage.updateDocumentCount(document.taxonomyId);
    }

    return result.rowCount > 0;
  }

  async getStatistics(): Promise<{
    totalDocuments: number;
    totalSize: number;
    documentsByType: { fileType: string; count: number }[];
    recentUploads: number;
  }> {
    const [totalStats] = await db
      .select({
        totalDocuments: sql<number>`count(*)::int`,
        totalSize: sql<number>`coalesce(sum(${documentRegistry.fileSize}), 0)::int`
      })
      .from(documentRegistry)
      .where(eq(documentRegistry.status, 'active'));

    const typeStats = await db
      .select({
        fileType: documentRegistry.fileType,
        count: sql<number>`count(*)::int`
      })
      .from(documentRegistry)
      .where(eq(documentRegistry.status, 'active'))
      .groupBy(documentRegistry.fileType)
      .orderBy(desc(sql`count(*)`));

    const [recentStats] = await db
      .select({
        recentUploads: sql<number>`count(*)::int`
      })
      .from(documentRegistry)
      .where(and(
        eq(documentRegistry.status, 'active'),
        sql`${documentRegistry.createdAt} >= NOW() - INTERVAL '7 days'`
      ));

    return {
      totalDocuments: totalStats?.totalDocuments || 0,
      totalSize: totalStats?.totalSize || 0,
      documentsByType: typeStats || [],
      recentUploads: recentStats?.recentUploads || 0
    };
  }

  // =================================
  // Document Versioning Methods (Phase 1)
  // =================================

  async createNewVersion(
    parentDocumentId: number,
    newVersionData: Omit<InsertDocumentRegistry, 'versionNumber' | 'isCurrentVersion' | 'parentDocumentId' | 'versionCreatedBy' | 'versionCreatedAt'>,
    versionLabel?: string,
    versionNotes?: string,
    userId?: number
  ): Promise<DocumentRegistry> {
    // Get the parent document to verify it exists and get document group info
    const parentDocument = await this.getById(parentDocumentId);
    if (!parentDocument) {
      throw new Error('Parent document not found');
    }

    // Determine the root document (original parent)
    const rootDocumentId = parentDocument.parentDocumentId || parentDocumentId;

    // Get next version number for this document group
    const [maxVersionResult] = await db
      .select({
        maxVersion: sql<number>`coalesce(max(${documentRegistry.versionNumber}), 0)`
      })
      .from(documentRegistry)
      .where(
        parentDocument.parentDocumentId 
          ? eq(documentRegistry.parentDocumentId, parentDocument.parentDocumentId)
          : sql`(${documentRegistry.id} = ${parentDocumentId} OR ${documentRegistry.parentDocumentId} = ${parentDocumentId})`
      );

    const nextVersionNumber = (maxVersionResult?.maxVersion || 0) + 1;

    // Set previous current version to false
    await db
      .update(documentRegistry)
      .set({ isCurrentVersion: false })
      .where(
        parentDocument.parentDocumentId
          ? and(
              eq(documentRegistry.parentDocumentId, parentDocument.parentDocumentId),
              eq(documentRegistry.isCurrentVersion, true)
            )
          : and(
              sql`(${documentRegistry.id} = ${parentDocumentId} OR ${documentRegistry.parentDocumentId} = ${parentDocumentId})`,
              eq(documentRegistry.isCurrentVersion, true)
            )
      );

    // Create new version
    const [newVersion] = await db
      .insert(documentRegistry)
      .values({
        ...newVersionData,
        versionNumber: nextVersionNumber,
        versionLabel,
        isCurrentVersion: true,
        parentDocumentId: rootDocumentId,
        versionCreatedBy: userId,
        versionNotes,
        versionCreatedAt: new Date()
      })
      .returning();

    return newVersion;
  }

  async getDocumentVersions(documentId: number): Promise<DocumentRegistry[]> {
    const document = await this.getById(documentId);
    if (!document) return [];

    // Get all versions in the document group
    const rootDocumentId = document.parentDocumentId || documentId;

    return await db
      .select()
      .from(documentRegistry)
      .where(
        sql`(${documentRegistry.id} = ${rootDocumentId} OR ${documentRegistry.parentDocumentId} = ${rootDocumentId})`
      )
      .orderBy(desc(documentRegistry.versionNumber));
  }

  async getCurrentVersion(documentId: number): Promise<DocumentRegistry | undefined> {
    const document = await this.getById(documentId);
    if (!document) return undefined;

    // If this document is already the current version, return it
    if (document.isCurrentVersion) return document;

    // Find current version in the document group
    const rootDocumentId = document.parentDocumentId || documentId;

    const [currentVersion] = await db
      .select()
      .from(documentRegistry)
      .where(
        and(
          sql`(${documentRegistry.id} = ${rootDocumentId} OR ${documentRegistry.parentDocumentId} = ${rootDocumentId})`,
          eq(documentRegistry.isCurrentVersion, true)
        )
      );

    return currentVersion || undefined;
  }

  async setCurrentVersion(documentId: number): Promise<boolean> {
    const document = await this.getById(documentId);
    if (!document) return false;

    const rootDocumentId = document.parentDocumentId || documentId;

    // Set all versions in group to not current
    await db
      .update(documentRegistry)
      .set({ isCurrentVersion: false })
      .where(
        sql`(${documentRegistry.id} = ${rootDocumentId} OR ${documentRegistry.parentDocumentId} = ${rootDocumentId})`
      );

    // Set this version as current
    const result = await db
      .update(documentRegistry)
      .set({ isCurrentVersion: true })
      .where(eq(documentRegistry.id, documentId));

    return (result.rowCount || 0) > 0;
  }

  async getVersionHistory(documentId: number): Promise<DocumentRegistry[]> {
    const document = await this.getById(documentId);
    if (!document) return [];

    const rootDocumentId = document.parentDocumentId || documentId;

    const versions = await db
      .select({
        // Complete document fields that frontend expects
        id: documentRegistry.id,
        name: documentRegistry.name,
        originalName: documentRegistry.originalName,
        description: documentRegistry.description,
        fileType: documentRegistry.fileType,
        mimeType: documentRegistry.mimeType,
        fileSize: documentRegistry.fileSize,
        filePath: documentRegistry.filePath,
        cloudProviderId: documentRegistry.cloudProviderId,
        cloudFileId: documentRegistry.cloudFileId,
        cloudFileUrl: documentRegistry.cloudFileUrl,
        downloadUrl: documentRegistry.downloadUrl,
        taxonomyId: documentRegistry.taxonomyId,
        linkedEntityType: documentRegistry.linkedEntityType,
        linkedEntityId: documentRegistry.linkedEntityId,
        versionNumber: documentRegistry.versionNumber,
        versionLabel: documentRegistry.versionLabel,
        isCurrentVersion: documentRegistry.isCurrentVersion,
        parentDocumentId: documentRegistry.parentDocumentId,
        versionCreatedBy: documentRegistry.versionCreatedBy,
        versionNotes: documentRegistry.versionNotes,
        versionCreatedAt: documentRegistry.versionCreatedAt,
        version: documentRegistry.version,
        isLatestVersion: documentRegistry.isLatestVersion,
        accessLevel: documentRegistry.accessLevel,
        allowedUserIds: documentRegistry.allowedUserIds,
        allowedTeamIds: documentRegistry.allowedTeamIds,
        tags: documentRegistry.tags,
        customMetadata: documentRegistry.customMetadata,
        status: documentRegistry.status,
        isEncrypted: documentRegistry.isEncrypted,
        lastSyncedAt: documentRegistry.lastSyncedAt,
        cloudLastModified: documentRegistry.cloudLastModified,
        syncStatus: documentRegistry.syncStatus,
        uploadedBy: documentRegistry.uploadedBy,
        lastModifiedBy: documentRegistry.lastModifiedBy,
        createdAt: documentRegistry.createdAt,
        updatedAt: documentRegistry.updatedAt,
        // Joined fields
        taxonomyName: documentTaxonomy.name,
        createdByName: sql<string>`COALESCE(${users.firstName} || ' ' || ${users.lastName}, '')`
      })
      .from(documentRegistry)
      .leftJoin(documentTaxonomy, eq(documentRegistry.taxonomyId, documentTaxonomy.id))
      .leftJoin(users, eq(documentRegistry.versionCreatedBy, users.id))
      .where(
        sql`(${documentRegistry.id} = ${rootDocumentId} OR ${documentRegistry.parentDocumentId} = ${rootDocumentId})`
      )
      .orderBy(desc(documentRegistry.versionNumber));

    return versions;
  }

  // Advanced search for documents
  async searchAdvanced(groups: AdvancedSearchGroup[]): Promise<any[]> {
    try {
      // Get table columns for building conditions
      const tableColumns = getTableColumns(documentRegistry);
      
      // Build the advanced search conditions
      const searchConditions = this.buildAdvancedSearchConditions(groups, tableColumns);

      // Build and execute the query
      let query = db
        .select({
          ...getTableColumns(documentRegistry),
          taxonomyName: documentTaxonomy.name,
          createdByName: sql<string>`COALESCE(${users.firstName} || ' ' || ${users.lastName}, '')`
        })
        .from(documentRegistry)
        .leftJoin(documentTaxonomy, eq(documentRegistry.taxonomyId, documentTaxonomy.id))
        .leftJoin(users, eq(documentRegistry.uploadedBy, users.id))
        .where(eq(documentRegistry.status, 'active'));

      // Apply search conditions if they exist
      if (searchConditions) {
        query = query.where(and(eq(documentRegistry.status, 'active'), searchConditions));
      }

      // Execute query with ordering
      const result = await query.orderBy(desc(documentRegistry.createdAt));
      
      return result;
    } catch (error) {
      console.error('Error in documents advanced search:', error);
      throw new Error('Failed to execute advanced search on documents');
    }
  }
}

// =================================
// Document Access Log Management
// =================================

export class DocumentAccessLogStorage {
  async logAccess(data: InsertDocumentAccessLog): Promise<DocumentAccessLog> {
    const [log] = await db
      .insert(documentAccessLog)
      .values(data)
      .returning();
    return log;
  }

  async getAccessHistory(documentId: number, limit: number = 50): Promise<DocumentAccessLog[]> {
    return await db
      .select({
        id: documentAccessLog.id,
        documentId: documentAccessLog.documentId,
        userId: documentAccessLog.userId,
        actionType: documentAccessLog.actionType,
        accessMethod: documentAccessLog.accessMethod,
        ipAddress: documentAccessLog.ipAddress,
        userAgent: documentAccessLog.userAgent,
        referenceEntity: documentAccessLog.referenceEntity,
        referenceEntityId: documentAccessLog.referenceEntityId,
        accessedAt: documentAccessLog.accessedAt,
        // Include user information
        userName: sql<string>`${users.firstName} || ' ' || ${users.lastName}`,
        userEmail: users.email
      })
      .from(documentAccessLog)
      .leftJoin(users, eq(documentAccessLog.userId, users.id))
      .where(eq(documentAccessLog.documentId, documentId))
      .orderBy(desc(documentAccessLog.accessedAt))
      .limit(limit);
  }

  async getUserAccessHistory(userId: number, limit: number = 50): Promise<DocumentAccessLog[]> {
    return await db
      .select()
      .from(documentAccessLog)
      .where(eq(documentAccessLog.userId, userId))
      .orderBy(desc(documentAccessLog.accessedAt))
      .limit(limit);
  }

  async getAccessStatistics(documentId: number): Promise<{
    totalAccesses: number;
    uniqueUsers: number;
    lastAccessed: Date | null;
    accessesByType: { actionType: string; count: number }[];
  }> {
    const [totalStats] = await db
      .select({
        totalAccesses: sql<number>`count(*)::int`,
        uniqueUsers: sql<number>`count(distinct ${documentAccessLog.userId})::int`,
        lastAccessed: sql<Date>`max(${documentAccessLog.accessedAt})`
      })
      .from(documentAccessLog)
      .where(eq(documentAccessLog.documentId, documentId));

    const typeStats = await db
      .select({
        actionType: documentAccessLog.actionType,
        count: sql<number>`count(*)::int`
      })
      .from(documentAccessLog)
      .where(eq(documentAccessLog.documentId, documentId))
      .groupBy(documentAccessLog.actionType)
      .orderBy(desc(sql`count(*)`));

    return {
      totalAccesses: totalStats?.totalAccesses || 0,
      uniqueUsers: totalStats?.uniqueUsers || 0,
      lastAccessed: totalStats?.lastAccessed || null,
      accessesByType: typeStats || []
    };
  }
}

// =================================
// Document Sharing Management
// =================================

export class DocumentSharingStorage {
  async getAll(): Promise<DocumentSharing[]> {
    return await db
      .select()
      .from(documentSharing)
      .where(eq(documentSharing.isActive, true))
      .orderBy(desc(documentSharing.createdAt));
  }

  async getById(id: number): Promise<DocumentSharing | undefined> {
    const [sharing] = await db
      .select()
      .from(documentSharing)
      .where(and(
        eq(documentSharing.id, id),
        eq(documentSharing.isActive, true)
      ));
    return sharing || undefined;
  }

  async getByToken(shareToken: string): Promise<DocumentSharing | undefined> {
    const [sharing] = await db
      .select()
      .from(documentSharing)
      .where(and(
        eq(documentSharing.shareToken, shareToken),
        eq(documentSharing.isActive, true)
      ));
    return sharing || undefined;
  }

  async getByDocumentId(documentId: number): Promise<DocumentSharing[]> {
    return await db
      .select()
      .from(documentSharing)
      .where(and(
        eq(documentSharing.documentId, documentId),
        eq(documentSharing.isActive, true)
      ))
      .orderBy(desc(documentSharing.createdAt));
  }

  async create(data: InsertDocumentSharing): Promise<DocumentSharing> {
    const [sharing] = await db
      .insert(documentSharing)
      .values(data)
      .returning();
    return sharing;
  }

  async update(id: number, data: UpdateDocumentSharing): Promise<DocumentSharing | undefined> {
    const [sharing] = await db
      .update(documentSharing)
      .set({
        ...data,
        updatedAt: new Date()
      })
      .where(eq(documentSharing.id, id))
      .returning();
    return sharing || undefined;
  }

  async incrementAccessCount(id: number): Promise<void> {
    await db
      .update(documentSharing)
      .set({
        accessCount: sql`${documentSharing.accessCount} + 1`,
        lastAccessedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(documentSharing.id, id));
  }

  async deactivate(id: number): Promise<boolean> {
    const result = await db
      .update(documentSharing)
      .set({ 
        isActive: false,
        updatedAt: new Date()
      })
      .where(eq(documentSharing.id, id));
    return result.rowCount > 0;
  }

  async hardDelete(id: number): Promise<boolean> {
    const result = await db
      .delete(documentSharing)
      .where(eq(documentSharing.id, id));
    return result.rowCount > 0;
  }

  async cleanupExpiredShares(): Promise<number> {
    const result = await db
      .update(documentSharing)
      .set({ 
        isActive: false,
        updatedAt: new Date()
      })
      .where(and(
        eq(documentSharing.isActive, true),
        sql`${documentSharing.expiresAt} < NOW()`
      ));
    return result.rowCount;
  }
}

// Export storage instances
export const cloudStorageConfigurationStorage = new CloudStorageConfigurationStorage();
export const documentTaxonomyStorage = new DocumentTaxonomyStorage();
export const documentRegistryStorage = new DocumentRegistryStorage();
export const documentAccessLogStorage = new DocumentAccessLogStorage();
export const documentSharingStorage = new DocumentSharingStorage();