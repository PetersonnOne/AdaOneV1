import { ContentType, SharedContent } from '../types/Collaboration';

interface QRCodeData {
  id: string;
  type: ContentType;
  content: any;
  timestamp: Date;
  expiresAt?: Date;
}

interface QRCodeOptions {
  size?: number;
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  expirationMinutes?: number;
  includeMetadata?: boolean;
}

class QRCodeSharingService {
  private static instance: QRCodeSharingService;
  private sharedContent: Map<string, QRCodeData> = new Map();

  private constructor() {}

  public static getInstance(): QRCodeSharingService {
    if (!QRCodeSharingService.instance) {
      QRCodeSharingService.instance = new QRCodeSharingService();
    }
    return QRCodeSharingService.instance;
  }

  public async generateQRCode(
    content: any,
    contentType: ContentType,
    options: QRCodeOptions = {}
  ): Promise<string> {
    try {
      // Create unique ID for this share
      const shareId = `qr-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      // Set expiration if specified
      const expiresAt = options.expirationMinutes 
        ? new Date(Date.now() + options.expirationMinutes * 60 * 1000)
        : undefined;

      // Store the content for retrieval
      const qrData: QRCodeData = {
        id: shareId,
        type: contentType,
        content: this.prepareContentForSharing(content, contentType),
        timestamp: new Date(),
        expiresAt,
      };

      this.sharedContent.set(shareId, qrData);

      // Generate QR code data URL
      const qrCodeUrl = await this.createQRCodeDataURL(shareId, options);
      
      // Clean up expired content
      this.cleanupExpiredContent();

      return qrCodeUrl;
    } catch (error) {
      console.error('Error generating QR code:', error);
      throw new Error('Failed to generate QR code');
    }
  }

  private prepareContentForSharing(content: any, contentType: ContentType): any {
    switch (contentType) {
      case ContentType.TEXT:
        return typeof content === 'string' ? content : JSON.stringify(content);
      
      case ContentType.CONVERSATION:
        return {
          messages: content.messages || [],
          title: content.title || 'Shared Conversation',
          timestamp: new Date(),
        };
      
      case ContentType.ANALYSIS_RESULT:
        return {
          result: content,
          timestamp: new Date(),
          confidence: content.confidence || 0,
        };
      
      case ContentType.IMAGE:
        return {
          uri: content.uri || content,
          metadata: content.metadata || {},
        };
      
      default:
        return content;
    }
  }

  private async createQRCodeDataURL(shareId: string, options: QRCodeOptions): Promise<string> {
    // In a real implementation, this would use a QR code library like react-native-qrcode-svg
    // For now, we'll simulate the QR code generation
    
    const qrData = {
      type: 'gemma_share',
      shareId,
      appUrl: 'gemma://share/',
      timestamp: Date.now(),
    };

    const qrString = JSON.stringify(qrData);
    
    // Simulate QR code data URL (in real implementation, use QR library)
    const mockDataURL = `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==`;
    
    console.log('Generated QR code for share ID:', shareId);
    console.log('QR code data:', qrString);
    
    return mockDataURL;
  }

  public async retrieveSharedContent(shareId: string): Promise<QRCodeData | null> {
    const data = this.sharedContent.get(shareId);
    
    if (!data) {
      return null;
    }

    // Check if content has expired
    if (data.expiresAt && new Date() > data.expiresAt) {
      this.sharedContent.delete(shareId);
      return null;
    }

    return data;
  }

  public async scanQRCode(qrCodeData: string): Promise<any> {
    try {
      // Parse QR code data
      const parsedData = JSON.parse(qrCodeData);
      
      if (parsedData.type !== 'gemma_share') {
        throw new Error('Invalid QR code format');
      }

      // Retrieve shared content
      const sharedData = await this.retrieveSharedContent(parsedData.shareId);
      
      if (!sharedData) {
        throw new Error('Shared content not found or expired');
      }

      return {
        contentType: sharedData.type,
        content: sharedData.content,
        timestamp: sharedData.timestamp,
        shareId: sharedData.id,
      };
    } catch (error) {
      console.error('Error scanning QR code:', error);
      throw new Error('Failed to scan QR code');
    }
  }

  public getActiveShares(): QRCodeData[] {
    const now = new Date();
    return Array.from(this.sharedContent.values()).filter(data => 
      !data.expiresAt || data.expiresAt > now
    );
  }

  public async revokeShare(shareId: string): Promise<boolean> {
    return this.sharedContent.delete(shareId);
  }

  public async extendShareExpiration(shareId: string, additionalMinutes: number): Promise<boolean> {
    const data = this.sharedContent.get(shareId);
    if (!data) {
      return false;
    }

    const newExpiration = new Date(Date.now() + additionalMinutes * 60 * 1000);
    data.expiresAt = newExpiration;
    
    return true;
  }

  private cleanupExpiredContent(): void {
    const now = new Date();
    for (const [shareId, data] of this.sharedContent.entries()) {
      if (data.expiresAt && data.expiresAt <= now) {
        this.sharedContent.delete(shareId);
      }
    }
  }

  public getShareStatistics(): {
    totalShares: number;
    activeShares: number;
    expiredShares: number;
    averageShareDuration: number;
  } {
    const activeShares = this.getActiveShares();
    const totalShares = this.sharedContent.size;
    
    return {
      totalShares,
      activeShares: activeShares.length,
      expiredShares: totalShares - activeShares.length,
      averageShareDuration: 0, // Could calculate based on timestamps
    };
  }

  // Utility methods for different content types
  public async shareConversation(
    messages: any[],
    title: string,
    options: QRCodeOptions = {}
  ): Promise<string> {
    const conversationData = {
      messages,
      title,
      exportedAt: new Date(),
      messageCount: messages.length,
    };

    return this.generateQRCode(conversationData, ContentType.CONVERSATION, options);
  }

  public async shareAnalysisResult(
    analysisResult: any,
    options: QRCodeOptions = {}
  ): Promise<string> {
    return this.generateQRCode(analysisResult, ContentType.ANALYSIS_RESULT, options);
  }

  public async shareText(
    text: string,
    options: QRCodeOptions = {}
  ): Promise<string> {
    return this.generateQRCode(text, ContentType.TEXT, options);
  }

  public async shareImage(
    imageUri: string,
    metadata: any = {},
    options: QRCodeOptions = {}
  ): Promise<string> {
    const imageData = {
      uri: imageUri,
      metadata,
      sharedAt: new Date(),
    };

    return this.generateQRCode(imageData, ContentType.IMAGE, options);
  }
}

export default QRCodeSharingService;