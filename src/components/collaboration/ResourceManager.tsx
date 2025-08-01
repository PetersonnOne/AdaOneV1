import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Dimensions,
  Switch,
  FlatList,
  Modal,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import DocumentPicker from 'react-native-document-picker';

interface ResourceManagerProps {
  classroomId: string;
  resources?: ClassroomResource[];
  onUploadResource?: (config: ResourceUploadConfig, filePath: string) => void;
  onUpdateResource?: (resourceId: string, updates: Partial<ClassroomResource>) => void;
  onDeleteResource?: (resourceId: string) => void;
  onDownloadResource?: (resourceId: string) => void;
  onAccessResource?: (resourceId: string) => void;
}

interface ClassroomResource {
  id: string;
  classroomId: string;
  name: string;
  description?: string;
  type: 'document' | 'video' | 'audio' | 'link' | 'template' | 'image';
  url?: string;
  localPath?: string;
  size?: number;
  mimeType?: string;
  uploadedBy: string;
  uploadedAt: Date;
  updatedAt: Date;
  tags: string[];
  isPublic: boolean;
  downloadCount: number;
  accessCount: number;
  category: string;
  version: number;
}

interface ResourceUploadConfig {
  name: string;
  description?: string;
  type: ClassroomResource['type'];
  category: string;
  tags: string[];
  isPublic: boolean;
}

const { width } = Dimensions.get('window');

export const ResourceManager: React.FC<ResourceManagerProps> = ({
  classroomId,
  resources = [],
  onUploadResource,
  onUpdateResource,
  onDeleteResource,
  onDownloadResource,
  onAccessResource,
}) => {
  const [activeView, setActiveView] = useState<'list' | 'upload' | 'edit'>('list');
  const [selectedResource, setSelectedResource] = useState<ClassroomResource | null>(null);
  const [filterType, setFilterType] = useState<'all' | ClassroomResource['type']>('all');
  const [filterCategory, setFilterCategory] = useState<'all' | string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [uploadForm, setUploadForm] = useState<ResourceUploadConfig>({
    name: '',
    description: '',
    type: 'document',
    category: 'general',
    tags: [],
    isPublic: false,
  });

  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [tagInput, setTagInput] = useState('');

  const resetForm = () => {
    setUploadForm({
      name: '',
      description: '',
      type: 'document',
      category: 'general',
      tags: [],
      isPublic: false,
    });
    setSelectedFile(null);
    setTagInput('');
  };

  const filteredResources = () => {
    return resources.filter(resource => {
      if (filterType !== 'all' && resource.type !== filterType) return false;
      if (filterCategory !== 'all' && resource.category !== filterCategory) return false;
      if (searchQuery && !resource.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !resource.description?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  };

  const handleFileSelection = async () => {
    try {
      const result = await DocumentPicker.pick({
        type: [DocumentPicker.types.allFiles],
        allowMultiSelection: false,
      });

      if (result && result.length > 0) {
        const file = result[0];
        setSelectedFile(file);
        setUploadForm(prev => ({
          ...prev,
          name: file.name || 'Untitled Resource',
          type: getResourceType(file.type || ''),
        }));
      }
    } catch (error) {
      if (!DocumentPicker.isCancel(error)) {
        Alert.alert('Error', 'Failed to select file');
      }
    }
  };

  const getResourceType = (mimeType: string): ClassroomResource['type'] => {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'video';
    if (mimeType.startsWith('audio/')) return 'audio';
    if (mimeType.includes('pdf') || mimeType.includes('document')) return 'document';
    return 'document';
  };

  const handleUploadResource = () => {
    if (!selectedFile) {
      Alert.alert('Error', 'Please select a file to upload');
      return;
    }

    if (!uploadForm.name.trim()) {
      Alert.alert('Error', 'Please enter a resource name');
      return;
    }

    onUploadResource?.(uploadForm, selectedFile.uri);
    resetForm();
    setActiveView('list');
  };

  const handleDeleteResource = (resource: ClassroomResource) => {
    Alert.alert(
      'Delete Resource',
      `Are you sure you want to delete "${resource.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDeleteResource?.(resource.id),
        },
      ]
    );
  };

  const addTag = () => {
    if (tagInput.trim() && !uploadForm.tags.includes(tagInput.trim())) {
      setUploadForm(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()],
      }));
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setUploadForm(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove),
    }));
  };

  const formatFileSize = (bytes?: number): string => {
    if (!bytes) return 'Unknown size';
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getResourceIcon = (type: string): string => {
    switch (type) {
      case 'document': return 'description';
      case 'image': return 'image';
      case 'video': return 'videocam';
      case 'audio': return 'audiotrack';
      case 'link': return 'link';
      case 'template': return 'insert-drive-file';
      default: return 'insert-drive-file';
    }
  };

  const renderResourceCard = ({ item: resource }: { item: ClassroomResource }) => (
    <View style={[
      styles.resourceCard,
      viewMode === 'list' && styles.listResourceCard
    ]}>
      <View style={styles.resourceHeader}>
        <View style={styles.resourceIcon}>
          <Icon name={getResourceIcon(resource.type)} size={32} color="#007AFF" />
        </View>
        <View style={styles.resourceInfo}>
          <Text style={styles.resourceName} numberOfLines={2}>
            {resource.name}
          </Text>
          <Text style={styles.resourceType}>
            {resource.type.toUpperCase()}
          </Text>
          <Text style={styles.resourceSize}>
            {formatFileSize(resource.size)}
          </Text>
        </View>
        <View style={styles.resourceActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => onAccessResource?.(resource.id)}
          >
            <Icon name="visibility" size={20} color="#007AFF" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => onDownloadResource?.(resource.id)}
          >
            <Icon name="download" size={20} color="#4CAF50" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleDeleteResource(resource)}
          >
            <Icon name="delete" size={20} color="#F44336" />
          </TouchableOpacity>
        </View>
      </View>

      {resource.description && (
        <Text style={styles.resourceDescription} numberOfLines={2}>
          {resource.description}
        </Text>
      )}

      <View style={styles.resourceMeta}>
        <View style={styles.resourceTags}>
          {resource.tags.slice(0, 3).map((tag, index) => (
            <View key={index} style={styles.tagChip}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
          {resource.tags.length > 3 && (
            <Text style={styles.moreTagsText}>+{resource.tags.length - 3} more</Text>
          )}
        </View>
        
        <View style={styles.resourceStats}>
          <View style={styles.statItem}>
            <Icon name="visibility" size={14} color="#666" />
            <Text style={styles.statText}>{resource.accessCount}</Text>
          </View>
          <View style={styles.statItem}>
            <Icon name="download" size={14} color="#666" />
            <Text style={styles.statText}>{resource.downloadCount}</Text>
          </View>
        </View>
      </View>

      <View style={styles.resourceFooter}>
        <Text style={styles.uploadDate}>
          Uploaded {resource.uploadedAt.toLocaleDateString()}
        </Text>
        {resource.isPublic && (
          <View style={styles.publicBadge}>
            <Icon name="public" size={12} color="#4CAF50" />
            <Text style={styles.publicText}>Public</Text>
          </View>
        )}
      </View>
    </View>
  );

  const renderListView = () => (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Resource Manager</Text>
        <Text style={styles.subtitle}>
          {resources.length} resources available
        </Text>
      </View>

      <View style={styles.filtersSection}>
        <View style={styles.searchContainer}>
          <Icon name="search" size={20} color="#666" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search resources..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersScroll}>
          <TouchableOpacity
            style={[styles.filterChip, filterType === 'all' && styles.activeFilterChip]}
            onPress={() => setFilterType('all')}
          >
            <Text style={[styles.filterChipText, filterType === 'all' && styles.activeFilterChipText]}>
              All Types
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, filterType === 'document' && styles.activeFilterChip]}
            onPress={() => setFilterType('document')}
          >
            <Text style={[styles.filterChipText, filterType === 'document' && styles.activeFilterChipText]}>
              Documents
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, filterType === 'image' && styles.activeFilterChip]}
            onPress={() => setFilterType('image')}
          >
            <Text style={[styles.filterChipText, filterType === 'image' && styles.activeFilterChipText]}>
              Images
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, filterType === 'video' && styles.activeFilterChip]}
            onPress={() => setFilterType('video')}
          >
            <Text style={[styles.filterChipText, filterType === 'video' && styles.activeFilterChipText]}>
              Videos
            </Text>
          </TouchableOpacity>
        </ScrollView>

        <View style={styles.viewControls}>
          <TouchableOpacity
            style={[styles.viewButton, viewMode === 'grid' && styles.activeViewButton]}
            onPress={() => setViewMode('grid')}
          >
            <Icon name="view-module" size={20} color={viewMode === 'grid' ? '#007AFF' : '#666'} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.viewButton, viewMode === 'list' && styles.activeViewButton]}
            onPress={() => setViewMode('list')}
          >
            <Icon name="view-list" size={20} color={viewMode === 'list' ? '#007AFF' : '#666'} />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={filteredResources()}
        renderItem={renderResourceCard}
        keyExtractor={(item) => item.id}
        numColumns={viewMode === 'grid' ? 2 : 1}
        key={viewMode}
        contentContainerStyle={styles.resourcesList}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Icon name="folder" size={64} color="#CCC" />
            <Text style={styles.emptyStateTitle}>No Resources</Text>
            <Text style={styles.emptyStateSubtitle}>
              Upload your first resource to get started
            </Text>
          </View>
        }
      />

      <TouchableOpacity
        style={styles.uploadButton}
        onPress={() => setActiveView('upload')}
      >
        <Icon name="add" size={24} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );

  const renderUploadView = () => (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            resetForm();
            setActiveView('list');
          }}
        >
          <Icon name="arrow-back" size={24} color="#007AFF" />
        </TouchableOpacity>
        <Text style={styles.title}>Upload Resource</Text>
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleUploadResource}
        >
          <Text style={styles.saveButtonText}>Upload</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.formContainer}>
        <TouchableOpacity style={styles.fileSelector} onPress={handleFileSelection}>
          <Icon name="cloud-upload" size={48} color="#007AFF" />
          <Text style={styles.fileSelectorText}>
            {selectedFile ? selectedFile.name : 'Select File to Upload'}
          </Text>
          {selectedFile && (
            <Text style={styles.fileSelectorSubtext}>
              {formatFileSize(selectedFile.size)} • {selectedFile.type}
            </Text>
          )}
        </TouchableOpacity>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Resource Name *</Text>
          <TextInput
            style={styles.textInput}
            value={uploadForm.name}
            onChangeText={(text) => setUploadForm(prev => ({ ...prev, name: text }))}
            placeholder="Enter resource name"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Description</Text>
          <TextInput
            style={[styles.textInput, styles.textArea]}
            value={uploadForm.description}
            onChangeText={(text) => setUploadForm(prev => ({ ...prev, description: text }))}
            placeholder="Describe this resource"
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Category</Text>
          <TextInput
            style={styles.textInput}
            value={uploadForm.category}
            onChangeText={(text) => setUploadForm(prev => ({ ...prev, category: text }))}
            placeholder="e.g., Homework, Reference, Tutorial"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Tags</Text>
          <View style={styles.tagInputContainer}>
            <TextInput
              style={styles.tagInput}
              value={tagInput}
              onChangeText={setTagInput}
              placeholder="Add a tag"
              onSubmitEditing={addTag}
            />
            <TouchableOpacity style={styles.addTagButton} onPress={addTag}>
              <Icon name="add" size={20} color="#007AFF" />
            </TouchableOpacity>
          </View>
          <View style={styles.tagsContainer}>
            {uploadForm.tags.map((tag, index) => (
              <View key={index} style={styles.tagChip}>
                <Text style={styles.tagText}>{tag}</Text>
                <TouchableOpacity onPress={() => removeTag(tag)}>
                  <Icon name="close" size={16} color="#666" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.switchGroup}>
          <View style={styles.switchItem}>
            <Text style={styles.switchLabel}>Make Public</Text>
            <Text style={styles.switchDescription}>
              Allow all classroom members to access this resource
            </Text>
            <Switch
              value={uploadForm.isPublic}
              onValueChange={(value) => setUploadForm(prev => ({ 
                ...prev, 
                isPublic: value 
              }))}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );

  return (
    <>
      {activeView === 'list' && renderListView()}
      {activeView === 'upload' && renderUploadView()}
    </>
  );
};const sty
les = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1A1A1A',
    flex: 1,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
  },
  saveButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  filtersSection: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 20,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1A1A1A',
    marginLeft: 12,
  },
  filtersScroll: {
    paddingLeft: 20,
    marginBottom: 16,
  },
  filterChip: {
    backgroundColor: '#F8F9FA',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  activeFilterChip: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  filterChipText: {
    fontSize: 14,
    color: '#666666',
    fontWeight: '500',
  },
  activeFilterChipText: {
    color: '#FFFFFF',
  },
  viewControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  viewButton: {
    padding: 8,
    marginHorizontal: 8,
    borderRadius: 8,
    backgroundColor: '#F8F9FA',
  },
  activeViewButton: {
    backgroundColor: '#E3F2FD',
  },
  resourcesList: {
    padding: 16,
  },
  resourceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    marginHorizontal: 4,
    flex: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  listResourceCard: {
    marginHorizontal: 0,
    flex: 1,
  },
  resourceHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  resourceIcon: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#F0F8FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  resourceInfo: {
    flex: 1,
  },
  resourceName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  resourceType: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '500',
    marginBottom: 2,
  },
  resourceSize: {
    fontSize: 12,
    color: '#666666',
  },
  resourceActions: {
    flexDirection: 'row',
  },
  actionButton: {
    padding: 8,
    marginLeft: 4,
  },
  resourceDescription: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 20,
    marginBottom: 12,
  },
  resourceMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 12,
  },
  resourceTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    flex: 1,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 6,
    marginBottom: 4,
  },
  tagText: {
    fontSize: 10,
    color: '#1976D2',
    fontWeight: '500',
    marginRight: 4,
  },
  moreTagsText: {
    fontSize: 10,
    color: '#666666',
    fontStyle: 'italic',
  },
  resourceStats: {
    flexDirection: 'row',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 12,
  },
  statText: {
    fontSize: 12,
    color: '#666666',
    marginLeft: 4,
  },
  resourceFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  uploadDate: {
    fontSize: 12,
    color: '#999999',
  },
  publicBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E8',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  publicText: {
    fontSize: 10,
    color: '#4CAF50',
    fontWeight: '600',
    marginLeft: 2,
  },
  uploadButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: '#007AFF',
    borderRadius: 28,
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666666',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtitle: {
    fontSize: 14,
    color: '#999999',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 40,
  },
  formContainer: {
    flex: 1,
    padding: 20,
  },
  fileSelector: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    borderWidth: 2,
    borderColor: '#E5E5E5',
    borderStyle: 'dashed',
  },
  fileSelectorText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1A1A1A',
    marginTop: 12,
    textAlign: 'center',
  },
  fileSelectorSubtext: {
    fontSize: 14,
    color: '#666666',
    marginTop: 4,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1A1A1A',
    backgroundColor: '#FFFFFF',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  tagInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  tagInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1A1A1A',
    backgroundColor: '#FFFFFF',
    marginRight: 8,
  },
  addTagButton: {
    backgroundColor: '#F0F8FF',
    borderRadius: 8,
    padding: 12,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  switchGroup: {
    marginTop: 20,
  },
  switchItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1A1A1A',
    flex: 1,
  },
  switchDescription: {
    fontSize: 14,
    color: '#666666',
    flex: 2,
    marginRight: 16,
  },
});

export default ResourceManager;