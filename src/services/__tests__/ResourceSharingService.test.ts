import ResourceSharingService from '../ResourceSharingService';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock dependencies
jest.mock('@react-native-async-storage/async-storage');

const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

describe('ResourceSharingService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize successfully', async () => {
    mockAsyncStorage.getItem.mockResolvedValue(null);
    
    await expect(ResourceSharingService.initialize()).resolves.not.toThrow();
  });

  it('should handle resource sharing', async () => {
    const mockResource = {
      id: 'test-resource',
      name: 'Test Resource',
      type: 'document' as const,
      size: 1024,
      uri: '/test/resource.pdf'
    };

    const result = await ResourceSharingService.shareResource(mockResource, ['user1', 'user2']);
    expect(result).toBeDefined();
  });
});