import { ContentType } from '../types/Collaboration';

interface ShareLink {
  id: string;
  url: string;
  contentType: ContentType;
  content: any;
  createdAt: Date;
  expiresAt?: Date;
  accessCount: number;
  maxAccess?: number;
  password?: string;
  isPublic: boolean;
}

interface LinkSharingOptions {
  expirationHours?: number;
  maxAccess?: number;
  password?: string;
  isPublic?: boolean;
  customSlug?: string;
}

class LinkSharingService {
  private static instance: LinkSharingService;
  private sharedLinks: Map<string, ShareLink> = new Map();
  private baseUrl = 'https://gemma-share.app'; // In production, this would be your actual domain

  private constructor() {}

  public static getInstance(): LinkSharingService {
    if (!LinkSharingService.instance) {
      LinkSharingService.instance = new LinkSharingService();
    }
    return LinkSharingService.instance;
  }

  public async createShareLink(
    content: any,
    contentType: ContentType,
    options: LinkSharingOptions = {}
  ): Promise<ShareLink> {
    try {
      // Generate unique link ID
      const linkId = options.customSlug || this.generateLinkId();
      
      // Check if custom slug is already taken
      if (options.customSlug && this.sharedLinks.has(linkId)) {
        throw new Error('Custom slug is already taken');
      }

      // Set expiration if specified
      const expiresAt = options.expirationHours 
        ? new Date(Date.now() + options.expirationHours * 60 * 60 * 1000)
        : undefined;

      // Create share link
      const shareLink: ShareLink = {
        id: linkId,
        url: `${this.baseUrl}/s/${linkId}`,
        contentType,
        content: this.prepareContentForSharing(content, contentType),
        createdAt: new Date(),
        expiresAt,
        accessCount: 0,
        maxAccess: options.maxAccess,
        password: options.password,
        isPublic: options.isPublic ?? true,
      };

      this.sharedLinks.set(linkId, shareLink);

      // Clean up expired links
      this.cleanupExpiredLinks();

      return shareLink;
    } catch (error) {
      console.error('Error creating share link:', error);
      throw error;
    }
  }

  private generateLinkId(): string {
    // Generate a random, URL-safe ID
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  private prepareContentForSharing(content: any, contentType: ContentType): any {
    switch (contentType) {
      case ContentType.CONVERSATION:
        return {
          messages: content.messages || [],
          title: content.title || 'Shared Conversation',
          participantCount: content.participantCount || 1,
          duration: content.duration,
          sharedAt: new Date(),
        };
      
      case ContentType.ANALYSIS_RESULT:
        return {
          result: content,
          confidence: content.confidence || 0,
          analysisType: content.analysisType,
          timestamp: content.timestamp || new Date(),
          metadata: content.metadata || {},
        };
      
      case ContentType.TEXT:
        return {
          text: typeof content === 'string' ? content : JSON.stringify(content),
          length: content.length || 0,
          sharedAt: new Date(),
        };
      
      case ContentType.IMAGE:
        return {
          uri: content.uri || content,
          metadata: content.metadata || {},
          size: content.size,
          format: content.format,
        };
      
      default:
        return content;
    }
  }

  public async accessShareLink(
    linkId: string,
    password?: string
  ): Promise<{ content: any; contentType: ContentType } | null> {
    const shareLink = this.sharedLinks.get(linkId);
    
    if (!shareLink) {
      return null;
    }

    // Check if link has expired
    if (shareLink.expiresAt && new Date() > shareLink.expiresAt) {
      this.sharedLinks.delete(linkId);
      return null;
    }

    // Check access limit
    if (shareLink.maxAccess && shareLink.accessCount >= shareLink.maxAccess) {
      return null;
    }

    // Check password if required
    if (shareLink.password && shareLink.password !== password) {
      return null;
    }

    // Increment access count
    shareLink.accessCount++;

    return {
      content: shareLink.content,
      contentType: shareLink.contentType,
    };
  }

  public async revokeShareLink(linkId: string): Promise<boolean> {
    return this.sharedLinks.delete(linkId);
  }

  public async updateShareLink(
    linkId: string,
    updates: Partial<LinkSharingOptions>
  ): Promise<boolean> {
    const shareLink = this.sharedLinks.get(linkId);
    if (!shareLink) {
      return false;
    }

    // Update expiration
    if (updates.expirationHours !== undefined) {
      shareLink.expiresAt = updates.expirationHours > 0
        ? new Date(Date.now() + updates.expirationHours * 60 * 60 * 1000)
        : undefined;
    }

    // Update other properties
    if (updates.maxAccess !== undefined) {
      shareLink.maxAccess = updates.maxAccess;
    }
    if (updates.password !== undefined) {
      shareLink.password = updates.password;
    }
    if (updates.isPublic !== undefined) {
      shareLink.isPublic = updates.isPublic;
    }

    return true;
  }

  public getActiveLinks(): ShareLink[] {
    const now = new Date();
    return Array.from(this.sharedLinks.values()).filter(link => 
      !link.expiresAt || link.expiresAt > now
    );
  }

  public getLinkStatistics(linkId: string): ShareLink | null {
    return this.sharedLinks.get(linkId) || null;
  }

  public getAllLinkStatistics(): {
    totalLinks: number;
    activeLinks: number;
    expiredLinks: number;
    totalAccesses: number;
    averageAccessesPerLink: number;
  } {
    const activeLinks = this.getActiveLinks();
    const totalLinks = this.sharedLinks.size;
    const totalAccesses = Array.from(this.sharedLinks.values())
      .reduce((sum, link) => sum + link.accessCount, 0);

    return {
      totalLinks,
      activeLinks: activeLinks.length,
      expiredLinks: totalLinks - activeLinks.length,
      totalAccesses,
      averageAccessesPerLink: totalLinks > 0 ? totalAccesses / totalLinks : 0,
    };
  }

  private cleanupExpiredLinks(): void {
    const now = new Date();
    for (const [linkId, link] of this.sharedLinks.entries()) {
      if (link.expiresAt && link.expiresAt <= now) {
        this.sharedLinks.delete(linkId);
      }
    }
  }

  // Utility methods for different content types
  public async shareConversationAsLink(
    messages: any[],
    title: string,
    options: LinkSharingOptions = {}
  ): Promise<ShareLink> {
    const conversationData = {
      messages,
      title,
      messageCount: messages.length,
      exportedAt: new Date(),
    };

    return this.createShareLink(conversationData, ContentType.CONVERSATION, options);
  }

  public async shareAnalysisResultAsLink(
    analysisResult: any,
    options: LinkSharingOptions = {}
  ): Promise<ShareLink> {
    return this.createShareLink(analysisResult, ContentType.ANALYSIS_RESULT, options);
  }

  public async shareTextAsLink(
    text: string,
    options: LinkSharingOptions = {}
  ): Promise<ShareLink> {
    return this.createShareLink(text, ContentType.TEXT, options);
  }

  public async shareImageAsLink(
    imageUri: string,
    metadata: any = {},
    options: LinkSharingOptions = {}
  ): Promise<ShareLink> {
    const imageData = {
      uri: imageUri,
      metadata,
      sharedAt: new Date(),
    };

    return this.createShareLink(imageData, ContentType.IMAGE, options);
  }

  // Batch operations
  public async createMultipleShareLinks(
    items: Array<{ content: any; contentType: ContentType; options?: LinkSharingOptions }>
  ): Promise<ShareLink[]> {
    const results: ShareLink[] = [];
    
    for (const item of items) {
      try {
        const shareLink = await this.createShareLink(
          item.content,
          item.contentType,
          item.options || {}
        );
        results.push(shareLink);
      } catch (error) {
        console.error('Error creating share link for item:', error);
      }
    }

    return results;
  }

  public async revokeMultipleLinks(linkIds: string[]): Promise<number> {
    let revokedCount = 0;
    
    for (const linkId of linkIds) {
      if (await this.revokeShareLink(linkId)) {
        revokedCount++;
      }
    }

    return revokedCount;
  }

  // Security and privacy methods
  public async generateSecureLink(
    content: any,
    contentType: ContentType,
    expirationMinutes: number = 60
  ): Promise<ShareLink> {
    const options: LinkSharingOptions = {
      expirationHours: expirationMinutes / 60,
      maxAccess: 1, // Single use
      password: this.generateSecurePassword(),
      isPublic: false,
    };

    return this.createShareLink(content, contentType, options);
  }

  private generateSecurePassword(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  }
}

export default LinkSharingService;