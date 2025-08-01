import { Conversation, Message, AppError, ErrorType, ErrorSeverity, createAppError } from '../types';
import { storageService } from './StorageService';

export interface ExportFormat {
  type: 'text' | 'json' | 'markdown';
  extension: string;
  mimeType: string;
}

export interface ExportOptions {
  format: ExportFormat;
  includeMetadata: boolean;
  includeTimestamps: boolean;
  dateRange?: {
    start: Date;
    end: Date;
  };
  conversationIds?: string[];
}

export interface ExportProgress {
  total: number;
  completed: number;
  currentItem: string;
  percentage: number;
  status: 'preparing' | 'exporting' | 'completed' | 'error';
  error?: AppError;
}

export interface ExportResult {
  success: boolean;
  data?: string;
  filename: string;
  size: number;
  error?: AppError;
}

/**
 * ConversationExportService handles exporting conversations in various formats
 * Supports text, JSON, and markdown formats with filtering and progress tracking
 */
export class ConversationExportService {
  private static instance: ConversationExportService;
  private progressListeners: Array<(progress: ExportProgress) => void> = [];

  private constructor() {}

  /**
   * Get singleton instance
   */
  public static getInstance(): ConversationExportService {
    if (!ConversationExportService.instance) {
      ConversationExportService.instance = new ConversationExportService();
    }
    return ConversationExportService.instance;
  }

  /**
   * Export conversations with specified options
   */
  public async exportConversations(options: ExportOptions): Promise<ExportResult> {
    try {
      this.notifyProgress({
        total: 0,
        completed: 0,
        currentItem: 'Preparing export...',
        percentage: 0,
        status: 'preparing',
      });

      // Load conversations based on options
      const conversations = await this.loadConversationsForExport(options);
      
      if (conversations.length === 0) {
        throw createAppError(
          ErrorType.VALIDATION_ERROR,
          ErrorSeverity.MEDIUM,
          'No conversations found matching the specified criteria',
          'No conversations to export. Please check your selection criteria.',
          undefined,
          { options },
          true
        );
      }

      this.notifyProgress({
        total: conversations.length,
        completed: 0,
        currentItem: 'Starting export...',
        percentage: 0,
        status: 'exporting',
      });

      // Generate export data based on format
      let exportData: string;
      let filename: string;

      switch (options.format.type) {
        case 'text':
          exportData = await this.exportAsText(conversations, options);
          filename = `conversations_${this.getDateString()}.txt`;
          break;
        case 'json':
          exportData = await this.exportAsJSON(conversations, options);
          filename = `conversations_${this.getDateString()}.json`;
          break;
        case 'markdown':
          exportData = await this.exportAsMarkdown(conversations, options);
          filename = `conversations_${this.getDateString()}.md`;
          break;
        default:
          throw createAppError(
            ErrorType.VALIDATION_ERROR,
            ErrorSeverity.MEDIUM,
            `Unsupported export format: ${options.format.type}`,
            'The selected export format is not supported.',
            undefined,
            { format: options.format },
            true
          );
      }

      this.notifyProgress({
        total: conversations.length,
        completed: conversations.length,
        currentItem: 'Export completed',
        percentage: 100,
        status: 'completed',
      });

      return {
        success: true,
        data: exportData,
        filename,
        size: new Blob([exportData]).size,
      };

    } catch (error) {
      const appError = (error as any)?.type && (error as any)?.severity ? error as AppError : createAppError(
        ErrorType.UNKNOWN_ERROR,
        ErrorSeverity.HIGH,
        error instanceof Error ? error.message : 'Unknown export error',
        'Failed to export conversations. Please try again.',
        undefined,
        { options },
        true
      );

      this.notifyProgress({
        total: 0,
        completed: 0,
        currentItem: 'Export failed',
        percentage: 0,
        status: 'error',
        error: appError,
      });

      return {
        success: false,
        filename: '',
        size: 0,
        error: appError,
      };
    }
  }

  /**
   * Export single conversation
   */
  public async exportSingleConversation(
    conversationId: string,
    format: ExportFormat,
    includeMetadata: boolean = true
  ): Promise<ExportResult> {
    const options: ExportOptions = {
      format,
      includeMetadata,
      includeTimestamps: true,
      conversationIds: [conversationId],
    };

    return this.exportConversations(options);
  }

  /**
   * Export all conversations
   */
  public async exportAllConversations(
    format: ExportFormat,
    includeMetadata: boolean = true
  ): Promise<ExportResult> {
    const options: ExportOptions = {
      format,
      includeMetadata,
      includeTimestamps: true,
    };

    return this.exportConversations(options);
  }

  /**
   * Export conversations within date range
   */
  public async exportConversationsByDateRange(
    startDate: Date,
    endDate: Date,
    format: ExportFormat,
    includeMetadata: boolean = true
  ): Promise<ExportResult> {
    const options: ExportOptions = {
      format,
      includeMetadata,
      includeTimestamps: true,
      dateRange: {
        start: startDate,
        end: endDate,
      },
    };

    return this.exportConversations(options);
  }

  /**
   * Get available export formats
   */
  public getAvailableFormats(): ExportFormat[] {
    return [
      {
        type: 'text',
        extension: '.txt',
        mimeType: 'text/plain',
      },
      {
        type: 'json',
        extension: '.json',
        mimeType: 'application/json',
      },
      {
        type: 'markdown',
        extension: '.md',
        mimeType: 'text/markdown',
      },
    ];
  }

  /**
   * Add progress listener
   */
  public addProgressListener(listener: (progress: ExportProgress) => void): () => void {
    this.progressListeners.push(listener);
    
    return () => {
      const index = this.progressListeners.indexOf(listener);
      if (index > -1) {
        this.progressListeners.splice(index, 1);
      }
    };
  }

  /**
   * Load conversations for export based on options
   */
  private async loadConversationsForExport(options: ExportOptions): Promise<Conversation[]> {
    let conversations: Conversation[];

    if (options.conversationIds && options.conversationIds.length > 0) {
      // Load specific conversations
      conversations = [];
      for (const id of options.conversationIds) {
        const conversation = await storageService.loadConversation(id);
        if (conversation) {
          conversations.push(conversation);
        }
      }
    } else {
      // Load all conversations
      conversations = await storageService.loadAllConversations();
    }

    // Filter by date range if specified
    if (options.dateRange) {
      conversations = conversations.filter(conv => {
        const convDate = new Date(conv.createdAt);
        return convDate >= options.dateRange!.start && convDate <= options.dateRange!.end;
      });
    }

    // Sort by creation date
    conversations.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    return conversations;
  }

  /**
   * Export conversations as plain text
   */
  private async exportAsText(conversations: Conversation[], options: ExportOptions): Promise<string> {
    let output = '';
    
    // Add header
    output += `Conversation Export\n`;
    output += `Generated: ${new Date().toLocaleString()}\n`;
    output += `Format: Plain Text\n`;
    output += `Total Conversations: ${conversations.length}\n`;
    output += `${'='.repeat(50)}\n\n`;

    for (let i = 0; i < conversations.length; i++) {
      const conversation = conversations[i];
      
      this.notifyProgress({
        total: conversations.length,
        completed: i,
        currentItem: `Exporting: ${conversation.title}`,
        percentage: Math.round((i / conversations.length) * 100),
        status: 'exporting',
      });

      output += `Conversation: ${conversation.title}\n`;
      if (options.includeTimestamps) {
        output += `Created: ${new Date(conversation.createdAt).toLocaleString()}\n`;
        output += `Updated: ${new Date(conversation.updatedAt).toLocaleString()}\n`;
      }
      if (options.includeMetadata) {
        output += `Messages: ${conversation.messages.length}\n`;
        output += `Model: ${conversation.modelConfiguration.temperature ? 'Custom' : 'Default'}\n`;
      }
      output += `${'-'.repeat(30)}\n\n`;

      // Add messages
      for (const message of conversation.messages) {
        const role = message.role === 'user' ? 'You' : 'Assistant';
        output += `${role}: ${message.content}\n`;
        
        if (options.includeTimestamps) {
          output += `Time: ${new Date(message.timestamp).toLocaleString()}\n`;
        }
        
        if (options.includeMetadata && message.metadata) {
          if (message.metadata.tokens) {
            output += `Tokens: ${message.metadata.tokens}\n`;
          }
          if (message.metadata.responseTime) {
            output += `Response Time: ${message.metadata.responseTime}ms\n`;
          }
        }
        output += '\n';
      }
      
      output += `${'='.repeat(50)}\n\n`;
    }

    return output;
  }

  /**
   * Export conversations as JSON
   */
  private async exportAsJSON(conversations: Conversation[], options: ExportOptions): Promise<string> {
    const exportData = {
      metadata: {
        exportDate: new Date().toISOString(),
        format: 'json',
        version: '1.0.0',
        totalConversations: conversations.length,
        includeMetadata: options.includeMetadata,
        includeTimestamps: options.includeTimestamps,
      },
      conversations: conversations.map((conversation, index) => {
        this.notifyProgress({
          total: conversations.length,
          completed: index,
          currentItem: `Processing: ${conversation.title}`,
          percentage: Math.round((index / conversations.length) * 100),
          status: 'exporting',
        });

        const exportConv: any = {
          id: conversation.id,
          title: conversation.title,
          messages: conversation.messages.map(message => ({
            id: message.id,
            role: message.role,
            content: message.content,
            ...(options.includeTimestamps && { timestamp: message.timestamp }),
            ...(options.includeMetadata && message.metadata && { metadata: message.metadata }),
          })),
        };

        if (options.includeTimestamps) {
          exportConv.createdAt = conversation.createdAt;
          exportConv.updatedAt = conversation.updatedAt;
        }

        if (options.includeMetadata) {
          exportConv.modelConfiguration = conversation.modelConfiguration;
          exportConv.contextWindow = conversation.contextWindow;
        }

        return exportConv;
      }),
    };

    return JSON.stringify(exportData, null, 2);
  }

  /**
   * Export conversations as Markdown
   */
  private async exportAsMarkdown(conversations: Conversation[], options: ExportOptions): Promise<string> {
    let output = '';
    
    // Add header
    output += `# Conversation Export\n\n`;
    output += `**Generated:** ${new Date().toLocaleString()}  \n`;
    output += `**Format:** Markdown  \n`;
    output += `**Total Conversations:** ${conversations.length}  \n\n`;
    output += `---\n\n`;

    for (let i = 0; i < conversations.length; i++) {
      const conversation = conversations[i];
      
      this.notifyProgress({
        total: conversations.length,
        completed: i,
        currentItem: `Converting: ${conversation.title}`,
        percentage: Math.round((i / conversations.length) * 100),
        status: 'exporting',
      });

      output += `## ${conversation.title}\n\n`;
      
      if (options.includeTimestamps || options.includeMetadata) {
        output += `**Details:**\n`;
        if (options.includeTimestamps) {
          output += `- Created: ${new Date(conversation.createdAt).toLocaleString()}\n`;
          output += `- Updated: ${new Date(conversation.updatedAt).toLocaleString()}\n`;
        }
        if (options.includeMetadata) {
          output += `- Messages: ${conversation.messages.length}\n`;
          output += `- Context Window: ${conversation.contextWindow}\n`;
        }
        output += '\n';
      }

      // Add messages
      for (const message of conversation.messages) {
        const role = message.role === 'user' ? '**You**' : '**Assistant**';
        output += `### ${role}\n\n`;
        output += `${message.content}\n\n`;
        
        if (options.includeTimestamps || (options.includeMetadata && message.metadata)) {
          output += `<details>\n<summary>Message Details</summary>\n\n`;
          
          if (options.includeTimestamps) {
            output += `- **Time:** ${new Date(message.timestamp).toLocaleString()}\n`;
          }
          
          if (options.includeMetadata && message.metadata) {
            if (message.metadata.tokens) {
              output += `- **Tokens:** ${message.metadata.tokens}\n`;
            }
            if (message.metadata.responseTime) {
              output += `- **Response Time:** ${message.metadata.responseTime}ms\n`;
            }
            if (message.metadata.modelUsed) {
              output += `- **Model:** ${message.metadata.modelUsed}\n`;
            }
          }
          
          output += `\n</details>\n\n`;
        }
      }
      
      output += `---\n\n`;
    }

    return output;
  }

  /**
   * Get formatted date string for filenames
   */
  private getDateString(): string {
    const now = new Date();
    return now.toISOString().split('T')[0].replace(/-/g, '');
  }

  /**
   * Notify progress listeners
   */
  private notifyProgress(progress: ExportProgress): void {
    this.progressListeners.forEach(listener => {
      try {
        listener(progress);
      } catch (error) {
        console.error('Error in export progress listener:', error);
      }
    });
  }
}

// Export singleton instance
export const conversationExportService = ConversationExportService.getInstance();