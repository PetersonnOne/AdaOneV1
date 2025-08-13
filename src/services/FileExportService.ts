import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';
import { ContentType } from '../types/Collaboration';

// Web-compatible sharing implementation
const Sharing = Platform.OS === 'web' ? {
  isAvailableAsync: async () => true,
  shareAsync: async (filePath: string) => {
    // For web, we'll use the Web Share API or download
    if (navigator.share) {
      // Use Web Share API if available
      const response = await fetch(filePath);
      const blob = await response.blob();
      const file = new File([blob], filePath.split('/').pop() || 'export.txt');
      await navigator.share({ files: [file] });
    } else {
      // Fallback to download
      const link = document.createElement('a');
      link.href = filePath;
      link.download = filePath.split('/').pop() || 'export.txt';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }
} : require('expo-sharing');

interface ExportOptions {
  format?: 'json' | 'txt' | 'csv' | 'html' | 'md';
  filename?: string;
  includeMetadata?: boolean;
  compress?: boolean;
}

interface ExportResult {
  success: boolean;
  filePath?: string;
  filename?: string;
  size?: number;
  error?: string;
}

class FileExportService {
  private static instance: FileExportService;
  private exportDirectory: string;

  private constructor() {
    this.exportDirectory = Platform.OS === 'web' 
      ? '/exports/' 
      : `${FileSystem.documentDirectory}exports/`;
    this.ensureExportDirectoryExists();
  }

  public static getInstance(): FileExportService {
    if (!FileExportService.instance) {
      FileExportService.instance = new FileExportService();
    }
    return FileExportService.instance;
  }

  private async ensureExportDirectoryExists(): Promise<void> {
    try {
      const dirInfo = await FileSystem.getInfoAsync(this.exportDirectory);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(this.exportDirectory, { intermediates: true });
      }
    } catch (error) {
      console.error('Error creating export directory:', error);
    }
  }

  public async exportContent(
    content: any,
    contentType: ContentType,
    options: ExportOptions = {}
  ): Promise<ExportResult> {
    try {
      await this.ensureExportDirectoryExists();

      const format = options.format || this.getDefaultFormat(contentType);
      const filename = options.filename || this.generateFilename(contentType, format);
      const filePath = `${this.exportDirectory}${filename}`;

      // Prepare content for export
      const exportData = await this.prepareContentForExport(
        content,
        contentType,
        format,
        options
      );

      // Write file
      await FileSystem.writeAsStringAsync(filePath, exportData, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      // Get file info
      const fileInfo = await FileSystem.getInfoAsync(filePath);

      return {
        success: true,
        filePath,
        filename,
        size: fileInfo.size,
      };
    } catch (error) {
      console.error('Error exporting content:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private getDefaultFormat(contentType: ContentType): string {
    switch (contentType) {
      case ContentType.CONVERSATION:
        return 'json';
      case ContentType.TEXT:
        return 'txt';
      case ContentType.ANALYSIS_RESULT:
        return 'json';
      case ContentType.DOCUMENT:
        return 'txt';
      default:
        return 'json';
    }
  }

  private generateFilename(contentType: ContentType, format: string): string {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const prefix = this.getFilenamePrefix(contentType);
    return `${prefix}_${timestamp}.${format}`;
  }

  private getFilenamePrefix(contentType: ContentType): string {
    switch (contentType) {
      case ContentType.CONVERSATION:
        return 'conversation';
      case ContentType.TEXT:
        return 'text';
      case ContentType.ANALYSIS_RESULT:
        return 'analysis';
      case ContentType.DOCUMENT:
        return 'document';
      case ContentType.IMAGE:
        return 'image';
      default:
        return 'export';
    }
  }

  private async prepareContentForExport(
    content: any,
    contentType: ContentType,
    format: string,
    options: ExportOptions
  ): Promise<string> {
    switch (contentType) {
      case ContentType.CONVERSATION:
        return this.exportConversation(content, format, options);
      case ContentType.TEXT:
        return this.exportText(content, format, options);
      case ContentType.ANALYSIS_RESULT:
        return this.exportAnalysisResult(content, format, options);
      case ContentType.DOCUMENT:
        return this.exportDocument(content, format, options);
      default:
        return this.exportGeneric(content, format, options);
    }
  }

  private exportConversation(
    conversation: any,
    format: string,
    options: ExportOptions
  ): string {
    const messages = conversation.messages || [];
    const title = conversation.title || 'Conversation';
    const timestamp = new Date().toISOString();

    switch (format) {
      case 'json':
        const jsonData = {
          title,
          exportedAt: timestamp,
          messageCount: messages.length,
          messages: messages.map((msg: any) => ({
            role: msg.role,
            content: msg.content,
            timestamp: msg.timestamp,
            ...(options.includeMetadata && msg.metadata ? { metadata: msg.metadata } : {}),
          })),
          ...(options.includeMetadata ? {
            metadata: {
              exportedBy: 'Gemma AI Assistant',
              version: '1.0.0',
              platform: 'mobile',
            }
          } : {}),
        };
        return JSON.stringify(jsonData, null, 2);

      case 'txt':
        let txtContent = `${title}\n`;
        txtContent += `Exported: ${timestamp}\n`;
        txtContent += `Messages: ${messages.length}\n\n`;
        txtContent += '=' .repeat(50) + '\n\n';

        messages.forEach((msg: any, index: number) => {
          txtContent += `[${index + 1}] ${msg.role.toUpperCase()}\n`;
          txtContent += `${msg.content}\n`;
          if (msg.timestamp) {
            txtContent += `Time: ${new Date(msg.timestamp).toLocaleString()}\n`;
          }
          txtContent += '\n' + '-'.repeat(30) + '\n\n';
        });

        return txtContent;

      case 'html':
        let htmlContent = `<!DOCTYPE html>
<html>
<head>
    <title>${title}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .message { margin: 10px 0; padding: 10px; border-radius: 5px; }
        .user { background-color: #e3f2fd; }
        .assistant { background-color: #f3e5f5; }
        .timestamp { font-size: 0.8em; color: #666; }
    </style>
</head>
<body>
    <h1>${title}</h1>
    <p>Exported: ${timestamp}</p>
    <p>Messages: ${messages.length}</p>
    <hr>
`;

        messages.forEach((msg: any) => {
          htmlContent += `
    <div class="message ${msg.role}">
        <strong>${msg.role.toUpperCase()}:</strong><br>
        ${msg.content.replace(/\n/g, '<br>')}
        ${msg.timestamp ? `<div class="timestamp">${new Date(msg.timestamp).toLocaleString()}</div>` : ''}
    </div>
`;
        });

        htmlContent += `
</body>
</html>`;
        return htmlContent;

      case 'md':
        let mdContent = `# ${title}\n\n`;
        mdContent += `**Exported:** ${timestamp}  \n`;
        mdContent += `**Messages:** ${messages.length}\n\n`;
        mdContent += '---\n\n';

        messages.forEach((msg: any, index: number) => {
          mdContent += `## Message ${index + 1} - ${msg.role.toUpperCase()}\n\n`;
          mdContent += `${msg.content}\n\n`;
          if (msg.timestamp) {
            mdContent += `*${new Date(msg.timestamp).toLocaleString()}*\n\n`;
          }
        });

        return mdContent;

      default:
        return JSON.stringify({ title, messages }, null, 2);
    }
  }

  private exportText(text: any, format: string, options: ExportOptions): string {
    const content = typeof text === 'string' ? text : JSON.stringify(text);
    const timestamp = new Date().toISOString();

    switch (format) {
      case 'txt':
        return options.includeMetadata 
          ? `Exported: ${timestamp}\n\n${content}`
          : content;
      
      case 'json':
        return JSON.stringify({
          content,
          exportedAt: timestamp,
          length: content.length,
          ...(options.includeMetadata ? {
            metadata: {
              exportedBy: 'Gemma AI Assistant',
              type: 'text',
            }
          } : {}),
        }, null, 2);
      
      case 'html':
        return `<!DOCTYPE html>
<html>
<head>
    <title>Exported Text</title>
    <style>body { font-family: Arial, sans-serif; margin: 20px; }</style>
</head>
<body>
    <h1>Exported Text</h1>
    <p>Exported: ${timestamp}</p>
    <hr>
    <pre>${content}</pre>
</body>
</html>`;
      
      default:
        return content;
    }
  }

  private exportAnalysisResult(
    result: any,
    format: string,
    options: ExportOptions
  ): string {
    const timestamp = new Date().toISOString();

    switch (format) {
      case 'json':
        return JSON.stringify({
          analysisResult: result,
          exportedAt: timestamp,
          confidence: result.confidence || 0,
          ...(options.includeMetadata ? {
            metadata: {
              exportedBy: 'Gemma AI Assistant',
              analysisType: result.analysisType || 'unknown',
            }
          } : {}),
        }, null, 2);

      case 'txt':
        let txtContent = `Analysis Result\n`;
        txtContent += `Exported: ${timestamp}\n`;
        txtContent += `Confidence: ${(result.confidence || 0) * 100}%\n\n`;
        
        if (result.ocrResults) {
          txtContent += `OCR Results:\n`;
          result.ocrResults.forEach((ocr: any, index: number) => {
            txtContent += `  ${index + 1}. ${ocr.text} (${Math.round(ocr.confidence * 100)}%)\n`;
          });
          txtContent += '\n';
        }

        if (result.objectDetections) {
          txtContent += `Object Detections:\n`;
          result.objectDetections.forEach((obj: any, index: number) => {
            txtContent += `  ${index + 1}. ${obj.label} (${Math.round(obj.confidence * 100)}%)\n`;
          });
          txtContent += '\n';
        }

        if (result.sceneUnderstanding) {
          txtContent += `Scene Analysis:\n`;
          txtContent += `  ${result.sceneUnderstanding.description}\n\n`;
        }

        return txtContent;

      default:
        return JSON.stringify(result, null, 2);
    }
  }

  private exportDocument(
    document: any,
    format: string,
    options: ExportOptions
  ): string {
    return this.exportText(document, format, options);
  }

  private exportGeneric(
    content: any,
    format: string,
    options: ExportOptions
  ): string {
    const timestamp = new Date().toISOString();

    switch (format) {
      case 'json':
        return JSON.stringify({
          content,
          exportedAt: timestamp,
          ...(options.includeMetadata ? {
            metadata: {
              exportedBy: 'Gemma AI Assistant',
            }
          } : {}),
        }, null, 2);
      
      default:
        return typeof content === 'string' ? content : JSON.stringify(content, null, 2);
    }
  }

  public async shareExportedFile(filePath: string): Promise<boolean> {
    try {
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        console.log('Sharing is not available on this platform');
        return false;
      }

      await Sharing.shareAsync(filePath);
      return true;
    } catch (error) {
      console.error('Error sharing file:', error);
      return false;
    }
  }

  public async getExportedFiles(): Promise<string[]> {
    try {
      const files = await FileSystem.readDirectoryAsync(this.exportDirectory);
      return files.sort((a, b) => b.localeCompare(a)); // Sort by name (newest first due to timestamp)
    } catch (error) {
      console.error('Error reading export directory:', error);
      return [];
    }
  }

  public async deleteExportedFile(filename: string): Promise<boolean> {
    try {
      const filePath = `${this.exportDirectory}${filename}`;
      await FileSystem.deleteAsync(filePath);
      return true;
    } catch (error) {
      console.error('Error deleting file:', error);
      return false;
    }
  }

  public async getExportStatistics(): Promise<{
    totalFiles: number;
    totalSize: number;
    oldestFile?: string;
    newestFile?: string;
  }> {
    try {
      const files = await this.getExportedFiles();
      let totalSize = 0;

      for (const filename of files) {
        const filePath = `${this.exportDirectory}${filename}`;
        const fileInfo = await FileSystem.getInfoAsync(filePath);
        if (fileInfo.exists && fileInfo.size) {
          totalSize += fileInfo.size;
        }
      }

      return {
        totalFiles: files.length,
        totalSize,
        oldestFile: files.length > 0 ? files[files.length - 1] : undefined,
        newestFile: files.length > 0 ? files[0] : undefined,
      };
    } catch (error) {
      console.error('Error getting export statistics:', error);
      return {
        totalFiles: 0,
        totalSize: 0,
      };
    }
  }

  public async cleanupOldExports(maxFiles: number = 50): Promise<number> {
    try {
      const files = await this.getExportedFiles();
      
      if (files.length <= maxFiles) {
        return 0;
      }

      const filesToDelete = files.slice(maxFiles);
      let deletedCount = 0;

      for (const filename of filesToDelete) {
        if (await this.deleteExportedFile(filename)) {
          deletedCount++;
        }
      }

      return deletedCount;
    } catch (error) {
      console.error('Error cleaning up old exports:', error);
      return 0;
    }
  }
}

export default FileExportService;