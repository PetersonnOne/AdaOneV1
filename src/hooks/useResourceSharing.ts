import { useState, useEffect, useCallback } from 'react';
import ResourceSharingService from '../services/ResourceSharingService';

export const useResourceSharing = () => {
  const [resourceService] = useState(() => ResourceSharingService.getInstance());

  // Resource state
  const [resources, setResources] = useState([]);
  const [currentResource, setCurrentResource] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  // Search state
  const [searchResults, setSearchResults] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);

  // Collections state
  const [collections, setCollections] = useState([]);
  const [currentCollection, setCurrentCollection] = useState(null);
  const [isCreatingCollection, setIsCreatingCollection] = useState(false);
  const [collectionError, setCollectionError] = useState(null);

  // Comments state
  const [resourceComments, setResourceComments] = useState({});
  const [isAddingComment, setIsAddingComment] = useState(false);
  const [commentError, setCommentError] = useState(null);

  // Sharing state
  const [isSharing, setIsSharing] = useState(false);
  const [sharingError, setSharingError] = useState(null);

  // Initialize data
  useEffect(() => {
    const initializeData = () => {
      setCollections(resourceService.getCollections());
    };

    initializeData();
  }, [resourceService]);

  // Event listeners
  useEffect(() => {
    const handleResourceUploaded = (resource) => {
      setResources(prev => [...prev, resource]);
      setCurrentResource(resource);
      setIsUploading(false);
      setUploadError(null);
    };

    const handleUploadError = (data) => {
      setUploadError(data.error.message);
      setIsUploading(false);
    };

    const handleSearchCompleted = (data) => {
      setSearchResults(data.result);
      setIsSearching(false);
      setSearchError(null);
    };

    const handleSearchError = (data) => {
      setSearchError(data.error.message);
      setIsSearching(false);
    };

    const handleResourceAccessed = (data) => {
      // Update resource analytics in local state if needed
      console.log('Resource accessed:', data);
    };

    const handleResourceAccessError = (data) => {
      console.error('Resource access error:', data.error.message);
    };

    const handleResourceShared = (shareRequest) => {
      setIsSharing(false);
      setSharingError(null);
      console.log('Resource shared:', shareRequest);
    };

    const handleResourceSharingError = (data) => {
      setSharingError(data.error.message);
      setIsSharing(false);
    };

    const handleCommentAdded = (comment) => {
      setResourceComments(prev => ({
        ...prev,
        [comment.resourceId]: [...(prev[comment.resourceId] || []), comment]
      }));
      setIsAddingComment(false);
      setCommentError(null);
    };

    const handleCommentError = (data) => {
      setCommentError(data.error.message);
      setIsAddingComment(false);
    };

    const handleCollectionCreated = (collection) => {
      setCollections(prev => [...prev, collection]);
      setCurrentCollection(collection);
      setIsCreatingCollection(false);
      setCollectionError(null);
    };

    const handleCollectionError = (data) => {
      setCollectionError(data.error.message);
      setIsCreatingCollection(false);
    };

    // Add event listeners
    resourceService.on('resourceUploaded', handleResourceUploaded);
    resourceService.on('uploadError', handleUploadError);
    resourceService.on('searchCompleted', handleSearchCompleted);
    resourceService.on('searchError', handleSearchError);
    resourceService.on('resourceAccessed', handleResourceAccessed);
    resourceService.on('resourceAccessError', handleResourceAccessError);
    resourceService.on('resourceShared', handleResourceShared);
    resourceService.on('resourceSharingError', handleResourceSharingError);
    resourceService.on('commentAdded', handleCommentAdded);
    resourceService.on('commentError', handleCommentError);
    resourceService.on('collectionCreated', handleCollectionCreated);
    resourceService.on('collectionError', handleCollectionError);

    return () => {
      resourceService.removeAllListeners();
    };
  }, [resourceService]);

  // Resource upload methods
  const uploadResource = useCallback(async (
    filePath,
    metadata,
    permissions,
    title,
    description,
    type,
    category,
    tags = []
  ) => {
    setIsUploading(true);
    setUploadError(null);
    
    try {
      const resourceId = await resourceService.uploadResource(
        filePath,
        metadata,
        permissions,
        title,
        description,
        type,
        category,
        tags
      );
      return resourceId;
    } catch (error) {
      setUploadError(error.message);
      setIsUploading(false);
      throw error;
    }
  }, [resourceService]);

  // Search methods
  const searchResources = useCallback(async (query) => {
    setIsSearching(true);
    setSearchError(null);
    
    try {
      const results = await resourceService.searchResources(query);
      return results;
    } catch (error) {
      setSearchError(error.message);
      setIsSearching(false);
      throw error;
    }
  }, [resourceService]);

  // Resource access methods
  const accessResource = useCallback(async (resourceId, userId, action) => {
    try {
      await resourceService.accessResource(resourceId, userId, action);
    } catch (error) {
      console.error('Resource access failed:', error);
      throw error;
    }
  }, [resourceService]);

  // Resource sharing methods
  const shareResource = useCallback(async (shareRequest) => {
    setIsSharing(true);
    setSharingError(null);
    
    try {
      await resourceService.shareResource(shareRequest);
    } catch (error) {
      setSharingError(error.message);
      setIsSharing(false);
      throw error;
    }
  }, [resourceService]);

  // Comment methods
  const addComment = useCallback(async (resourceId, userId, userName, content, rating) => {
    setIsAddingComment(true);
    setCommentError(null);
    
    try {
      const comment = await resourceService.addComment(resourceId, userId, userName, content, rating);
      return comment;
    } catch (error) {
      setCommentError(error.message);
      setIsAddingComment(false);
      throw error;
    }
  }, [resourceService]);

  // Collection methods
  const createCollection = useCallback(async (name, description, resourceIds, isPublic = false) => {
    setIsCreatingCollection(true);
    setCollectionError(null);
    
    try {
      const collection = await resourceService.createCollection(name, description, resourceIds, isPublic);
      return collection;
    } catch (error) {
      setCollectionError(error.message);
      setIsCreatingCollection(false);
      throw error;
    }
  }, [resourceService]);

  // Utility methods
  const getResource = useCallback((resourceId) => {
    return resourceService.getResource(resourceId);
  }, [resourceService]);

  const getResourcesByCategory = useCallback((category) => {
    return resourceService.getResourcesByCategory(category);
  }, [resourceService]);

  const getResourcesByType = useCallback((type) => {
    return resourceService.getResourcesByType(type);
  }, [resourceService]);

  const getResourceComments = useCallback((resourceId) => {
    const comments = resourceService.getResourceComments(resourceId);
    setResourceComments(prev => ({
      ...prev,
      [resourceId]: comments
    }));
    return comments;
  }, [resourceService]);

  const clearSearchResults = useCallback(() => {
    setSearchResults(null);
    setSearchError(null);
  }, []);

  const clearUploadError = useCallback(() => {
    setUploadError(null);
  }, []);

  const clearSharingError = useCallback(() => {
    setSharingError(null);
  }, []);

  const clearCommentError = useCallback(() => {
    setCommentError(null);
  }, []);

  const clearCollectionError = useCallback(() => {
    setCollectionError(null);
  }, []);

  const refreshData = useCallback(() => {
    setCollections(resourceService.getCollections());
  }, [resourceService]);

  return {
    // Resource state
    resources,
    currentResource,
    isUploading,
    uploadError,

    // Search state
    searchResults,
    isSearching,
    searchError,

    // Collections state
    collections,
    currentCollection,
    isCreatingCollection,
    collectionError,

    // Comments state
    resourceComments,
    isAddingComment,
    commentError,

    // Sharing state
    isSharing,
    sharingError,

    // Methods
    uploadResource,
    searchResources,
    accessResource,
    shareResource,
    addComment,
    createCollection,
    getResource,
    getResourcesByCategory,
    getResourcesByType,
    getResourceComments,
    clearSearchResults,
    clearUploadError,
    clearSharingError,
    clearCommentError,
    clearCollectionError,
    refreshData,
  };
};

export default useResourceSharing;