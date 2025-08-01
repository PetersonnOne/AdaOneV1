import { EventEmitter } from 'events';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CryptoJS from 'crypto-js';

class ResourceSharingService extends EventEmitter {
  private static instance: ResourceSharingService;
  private resources: Map<string, any> = new Map();
  private collections: Map<string, any> = new Map();
  private comments: Map<string, any[]> = new Map();
  private uploadQueue: Map<string, any> = new Map();
  private encryptionKey = 'resource_sharing_key';
  private storageKey = 'resource_data';

  private constructor() {
    super();
    this.loadPersistedData();
    this.setupEventHandlers();
  }

  public static getInstance(): ResourceSharingService {
    if (!ResourceSharingService.instance) {
      ResourceSharingService.instance = new ResourceSharingService();
    }
    return ResourceSharingService.instance;
  }

  // Resource Upload and Management
  public async uploadResource(
    filePath: string,
    metadata: any,
    permissions: any,
    title: string,
    description: string,
    type: string,
    category: string,
    tags: string[] = []
  ): Promise<string> {
    try {
      const resourceId = this.generateResourceId();
      const fileName = filePath.split('/').pop() || 'unknown';
      
      const resource = {
        id: resourceId,
        title,
        description,
        type,
        category,
        tags,
        filePath,
        fileName,
        metadata,
        permissions,
        analytics: this.initializeAnalytics(),
        createdBy: 'current_user',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      this.resources.set(resourceId, resource);
      await this.persistData();

      this.emit('resourceUploaded', resource);
      return resourceId;
    } catch (error) {
      console.error('Resource upload failed:', error);
      this.emit('uploadError', { error, filePath });
      throw error;
    }
  }

  // Resource Search and Discovery
  public async searchResources(query: any): Promise<any> {
    try {
      let filteredResources = Array.from(this.resources.values());

      if (query.query) {
        const searchTerm = query.query.toLowerCase();
        filteredResources = filteredResources.filter((resource: any) =>
          resource.title.toLowerCase().includes(searchTerm) ||
          resource.description.toLowerCase().includes(searchTerm) ||
          resource.tags.some((tag: string) => tag.toLowerCase().includes(searchTerm))
        );
      }

      const result = {
        resources: filteredResources,
        totalCount: filteredResources.length,
        facets: this.generateSearchFacets(Array.from(this.resources.values())),
        suggestions: [],
        relatedQueries: [],
      };

      this.emit('searchCompleted', { query, result });
      return result;
    } catch (error) {
      console.error('Resource search failed:', error);
      this.emit('searchError', { error, query });
      throw error;
    }
  }

  // Resource Access and Analytics
  public async accessResource(resourceId: string, userId: string, action: string): Promise<void> {
    try {
      const resource = this.resources.get(resourceId);
      if (!resource) {
        throw new Error('Resource not found');
      }

      // Record access
      const accessRecord = {
        userId,
        timestamp: new Date(),
        action,
      };

      if (!resource.analytics.accessHistory) {
        resource.analytics.accessHistory = [];
      }
      resource.analytics.accessHistory.push(accessRecord);

      // Update counters
      switch (action) {
        case 'view':
          resource.analytics.viewCount = (resource.analytics.viewCount || 0) + 1;
          break;
        case 'download':
          resource.analytics.downloadCount = (resource.analytics.downloadCount || 0) + 1;
          break;
        case 'share':
          resource.analytics.shareCount = (resource.analytics.shareCount || 0) + 1;
          break;
      }

      await this.persistData();
      this.emit('resourceAccessed', { resourceId, userId, action });
    } catch (error) {
      console.error('Resource access failed:', error);
      this.emit('resourceAccessError', { error, resourceId, userId });
      throw error;
    }
  }

  // Resource Sharing
  public async shareResource(shareRequest: any): Promise<void> {
    try {
      const resource = this.resources.get(shareRequest.resourceId);
      if (!resource) {
        throw new Error('Resource not found');
      }

      if (!resource.permissions.allowedUsers) {
        resource.permissions.allowedUsers = [];
      }

      shareRequest.recipientIds.forEach((recipientId: string) => {
        if (!resource.permissions.allowedUsers.includes(recipientId)) {
          resource.permissions.allowedUsers.push(recipientId);
        }
      });

      await this.persistData();
      this.emit('resourceShared', shareRequest);
    } catch (error) {
      console.error('Resource sharing failed:', error);
      this.emit('resourceSharingError', { error, shareRequest });
      throw error;
    }
  }

  // Comments and Ratings
  public async addComment(
    resourceId: string,
    userId: string,
    userName: string,
    content: string,
    rating?: number
  ): Promise<any> {
    try {
      const comment = {
        id: this.generateCommentId(),
        resourceId,
        userId,
        userName,
        content,
        rating,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const resourceComments = this.comments.get(resourceId) || [];
      resourceComments.push(comment);
      this.comments.set(resourceId, resourceComments);

      // Update resource analytics
      const resource = this.resources.get(resourceId);
      if (resource) {
        resource.analytics.commentCount = (resource.analytics.commentCount || 0) + 1;
        if (rating) {
          resource.analytics.ratingCount = (resource.analytics.ratingCount || 0) + 1;
          resource.analytics.averageRating = this.calculateAverageRating(resourceId, rating);
        }
      }

      await this.persistData();
      this.emit('commentAdded', comment);
      return comment;
    } catch (error) {
      console.error('Comment addition failed:', error);
      this.emit('commentError', { error, resourceId });
      throw error;
    }
  }

  // Collections Management
  public async createCollection(
    name: string,
    description: string,
    resourceIds: string[],
    isPublic: boolean = false
  ): Promise<any> {
    try {
      const collection = {
        id: this.generateCollectionId(),
        name,
        description,
        resources: resourceIds,
        owner: 'current_user',
        isPublic,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      this.collections.set(collection.id, collection);
      await this.persistData();

      this.emit('collectionCreated', collection);
      return collection;
    } catch (error) {
      console.error('Collection creation failed:', error);
      this.emit('collectionError', { error, name });
      throw error;
    }
  }

  // Public API Methods
  public getResource(resourceId: string): any {
    return this.resources.get(resourceId);
  }

  public getResourcesByCategory(category: string): any[] {
    return Array.from(this.resources.values()).filter((r: any) => r.category === category);
  }

  public getResourcesByType(type: string): any[] {
    return Array.from(this.resources.values()).filter((r: any) => r.type === type);
  }

  public getResourceComments(resourceId: string): any[] {
    return this.comments.get(resourceId) || [];
  }

  public getCollections(): any[] {
    return Array.from(this.collections.values());
  }

  // Private helper methods
  private initializeAnalytics(): any {
    return {
      viewCount: 0,
      downloadCount: 0,
      shareCount: 0,
      commentCount: 0,
      averageRating: 0,
      ratingCount: 0,
      accessHistory: [],
    };
  }

  private generateSearchFacets(resources: any[]): any {
    const facets = {
      types: {},
      categories: {},
      tags: {},
    };

    resources.forEach((resource: any) => {
      facets.types[resource.type] = (facets.types[resource.type] || 0) + 1;
      facets.categories[resource.category] = (facets.categories[resource.category] || 0) + 1;
      
      resource.tags.forEach((tag: string) => {
        facets.tags[tag] = (facets.tags[tag] || 0) + 1;
      });
    });

    return facets;
  }

  private calculateAverageRating(resourceId: string, newRating: number): number {
    const resource = this.resources.get(resourceId);
    if (!resource) return newRating;
    
    const totalRating = (resource.analytics.averageRating || 0) * (resource.analytics.ratingCount || 0) + newRating;
    return totalRating / ((resource.analytics.ratingCount || 0) + 1);
  }

  // ID Generation
  private generateResourceId(): string {
    return `resource_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  private generateCommentId(): string {
    return `comment_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  private generateCollectionId(): string {
    return `collection_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  // Data Persistence
  private async persistData(): Promise<void> {
    try {
      const data = {
        resources: Array.from(this.resources.entries()),
        collections: Array.from(this.collections.entries()),
        comments: Array.from(this.comments.entries()),
      };

      const encryptedData = CryptoJS.AES.encrypt(
        JSON.stringify(data),
        this.encryptionKey
      ).toString();

      await AsyncStorage.setItem(this.storageKey, encryptedData);
    } catch (error) {
      console.error('Failed to persist resource data:', error);
    }
  }

  private async loadPersistedData(): Promise<void> {
    try {
      const encryptedData = await AsyncStorage.getItem(this.storageKey);
      if (encryptedData) {
        const decryptedData = CryptoJS.AES.decrypt(encryptedData, this.encryptionKey).toString(CryptoJS.enc.Utf8);
        const data = JSON.parse(decryptedData);

        this.resources = new Map(data.resources || []);
        this.collections = new Map(data.collections || []);
        this.comments = new Map(data.comments || []);
      }
    } catch (error) {
      console.error('Failed to load persisted resource data:', error);
    }
  }

  private setupEventHandlers(): void {
    // Setup event handlers for integration with other services
  }

  public async cleanup(): Promise<void> {
    this.resources.clear();
    this.collections.clear();
    this.comments.clear();
    this.uploadQueue.clear();
    await this.persistData();
    this.removeAllListeners();
  }
}

export default ResourceSharingService;