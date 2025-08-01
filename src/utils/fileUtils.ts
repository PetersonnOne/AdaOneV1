import RNFS from 'react-native-fs';
import { Platform, Share, Alert } from 'react-native';

export interface FileShareOptions {
  filename: string;
  content: string;
  mimeType: string;
  title?: string;
  message?: string;
}

export interface FileSaveResult {
  success: boolean;
  path?: string;
  error?: string;
}

/**
 * Utility functions for file operations on mobile devices
 */
export class FileUtils {
  /**
   * Save content to a file and optionally share it
   */
  public static async saveAndShareFile(options: FileShareOptions): Promise<FileSaveResult> {
    try {
      // Create file path in documents directory
      const documentsPath = RNFS.DocumentDirectoryPath;
      const filePath = `${documentsPath}/${options.filename}`;

      // Write content to file
      await RNFS.writeFile(filePath, options.content, 'utf8');

      // Share the file
      const shareResult = await Share.share({
        url: Platform.OS === 'ios' ? filePath : `file://${filePath}`,
        title: options.title || 'Export',
        message: options.message || 'Exported conversation data',
      });

      return {
        success: true,
        path: filePath,
      };
    } catch (error) {
      console.error('Failed to save and share file:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown file error',
      };
    }
  }

  /**
   * Save content to downloads directory (Android) or documents directory (iOS)
   */
  public static async saveToDownloads(filename: string, content: string): Promise<FileSaveResult> {
    try {
      let filePath: string;

      if (Platform.OS === 'android') {
        // On Android, save to Downloads directory
        filePath = `${RNFS.DownloadDirectoryPath}/${filename}`;
      } else {
        // On iOS, save to Documents directory
        filePath = `${RNFS.DocumentDirectoryPath}/${filename}`;
      }

      await RNFS.writeFile(filePath, content, 'utf8');

      return {
        success: true,
        path: filePath,
      };
    } catch (error) {
      console.error('Failed to save file to downloads:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown file error',
      };
    }
  }

  /**
   * Get available storage space
   */
  public static async getAvailableSpace(): Promise<number> {
    try {
      const freeSpace = await RNFS.getFSInfo();
      return freeSpace.freeSpace;
    } catch (error) {
      console.error('Failed to get available space:', error);
      return 0;
    }
  }

  /**
   * Check if file exists
   */
  public static async fileExists(path: string): Promise<boolean> {
    try {
      return await RNFS.exists(path);
    } catch (error) {
      console.error('Failed to check file existence:', error);
      return false;
    }
  }

  /**
   * Delete file
   */
  public static async deleteFile(path: string): Promise<boolean> {
    try {
      if (await RNFS.exists(path)) {
        await RNFS.unlink(path);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to delete file:', error);
      return false;
    }
  }

  /**
   * Get file size
   */
  public static async getFileSize(path: string): Promise<number> {
    try {
      const stat = await RNFS.stat(path);
      return stat.size;
    } catch (error) {
      console.error('Failed to get file size:', error);
      return 0;
    }
  }

  /**
   * Format file size for display
   */
  public static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  }

  /**
   * Show file save success alert
   */
  public static showSaveSuccessAlert(filename: string, path: string): void {
    Alert.alert(
      'Export Successful',
      `File saved as ${filename}\n\nLocation: ${path}`,
      [{ text: 'OK' }]
    );
  }

  /**
   * Show file save error alert
   */
  public static showSaveErrorAlert(error: string): void {
    Alert.alert(
      'Export Failed',
      `Failed to save file: ${error}`,
      [{ text: 'OK' }]
    );
  }

  /**
   * Generate unique filename with timestamp
   */
  public static generateUniqueFilename(baseName: string, extension: string): string {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    return `${baseName}_${timestamp}${extension}`;
  }

  /**
   * Validate filename for mobile file systems
   */
  public static validateFilename(filename: string): { valid: boolean; error?: string } {
    // Check for invalid characters
    const invalidChars = /[<>:"/\\|?*]/;
    if (invalidChars.test(filename)) {
      return {
        valid: false,
        error: 'Filename contains invalid characters',
      };
    }

    // Check length
    if (filename.length > 255) {
      return {
        valid: false,
        error: 'Filename is too long',
      };
    }

    // Check for reserved names (Windows)
    const reservedNames = ['CON', 'PRN', 'AUX', 'NUL', 'COM1', 'COM2', 'COM3', 'COM4', 'COM5', 'COM6', 'COM7', 'COM8', 'COM9', 'LPT1', 'LPT2', 'LPT3', 'LPT4', 'LPT5', 'LPT6', 'LPT7', 'LPT8', 'LPT9'];
    const nameWithoutExt = filename.split('.')[0].toUpperCase();
    if (reservedNames.includes(nameWithoutExt)) {
      return {
        valid: false,
        error: 'Filename uses a reserved name',
      };
    }

    return { valid: true };
  }
}