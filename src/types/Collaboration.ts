export interface SharingMethod {
  id: string;
  name: string;
  icon: string;
  description: string;
  isAvailable: boolean;
  requiresPermissions: string[];
  supportedContentTypes: ContentType[];
}

export interface CollaborationSession {
  id: string;
  type: 'teacher_student' | 'peer_sharing' | 'group_collaboration';
  participants: Participant[];
  startTime: Date;
  status: 'active' | 'paused' | 'ended';
  sharedContent: SharedContent[];
  permissions: SessionPermissions;
}

export interface Participant {
  id: string;
  name: string;
  role: 'teacher' | 'student' | 'peer' | 'moderator';
  deviceId: string;
  connectionStatus: 'connected' | 'disconnected' | 'reconnecting';
  joinTime: Date;
  permissions: ParticipantPermissions;
}

export interface SharedContent {
  id: string;
  type: ContentType;
  title: string;
  data: any;
  sharedBy: string;
  sharedAt: Date;
  permissions: ContentPermissions;
  syncStatus: 'synced' | 'pending' | 'failed';
}

export enum ContentType {
  TEXT = 'text',
  IMAGE = 'image',
  VIDEO = 'video',
  AUDIO = 'audio',
  DOCUMENT = 'document',
  CONVERSATION = 'conversation',
  ANALYSIS_RESULT = 'analysis_result',
}

export interface SessionPermissions {
  canInviteParticipants: boolean;
  canShareContent: boolean;
  canModerateSession: boolean;
  canEndSession: boolean;
  maxParticipants: number;
}

export interface ParticipantPermissions {
  canShare: boolean;
  canReceive: boolean;
  canModerate: boolean;
  canViewAnalytics: boolean;
}

export interface ContentPermissions {
  canView: boolean;
  canEdit: boolean;
  canShare: boolean;
  canDelete: boolean;
  expiresAt?: Date;
}

export interface ConnectedDevice {
  id: string;
  name: string;
  type: 'mobile' | 'tablet' | 'desktop';
  platform: 'ios' | 'android' | 'web';
  connectionType: 'wifi' | 'bluetooth' | 'internet';
  signalStrength: number;
  lastSeen: Date;
  capabilities: DeviceCapabilities;
}

export interface DeviceCapabilities {
  supportsCamera: boolean;
  supportsAudio: boolean;
  supportsFileSharing: boolean;
  supportsRealTimeSync: boolean;
  maxFileSize: number;
}

export interface MediaFile {
  id: string;
  name: string;
  type: 'image' | 'video' | 'audio' | 'document';
  size: number;
  path: string;
  thumbnail?: string;
  metadata: MediaMetadata;
  createdAt: Date;
}

export interface MediaMetadata {
  duration?: number;
  dimensions?: { width: number; height: number };
  format: string;
  quality?: string;
  tags?: string[];
}

export interface FileTransfer {
  id: string;
  sourceDeviceId: string;
  targetDeviceId: string;
  files: MediaFile[];
  progress: number;
  status: 'pending' | 'transferring' | 'completed' | 'failed' | 'cancelled';
  startTime: Date;
  estimatedTimeRemaining?: number;
  transferSpeed: number;
}

export interface SharingStatistics {
  totalShares: number;
  successfulShares: number;
  failedShares: number;
  averageTransferSpeed: number;
  totalDataTransferred: number;
  activeConnections: number;
  popularContentTypes: { type: ContentType; count: number }[];
}

// Educational specific types
export interface Classroom {
  id: string;
  name: string;
  description: string;
  accessCode: string;
  teacherId: string;
  students: Student[];
  assignments: Assignment[];
  resources: ClassroomResource[];
  settings: ClassroomSettings;
  createdAt: Date;
}

export interface Student {
  id: string;
  name: string;
  email?: string;
  joinDate: Date;
  progress: StudentProgress;
  submissions: AssignmentSubmission[];
}

export interface Assignment {
  id: string;
  title: string;
  description: string;
  type: 'chat_template' | 'experience_ai' | 'collaboration';
  dueDate?: Date;
  resources: AssignmentResource[];
  submissions: AssignmentSubmission[];
  gradingCriteria?: GradingCriteria;
  maxScore: number;
}

export interface AssignmentResource {
  id: string;
  title: string;
  type: ContentType;
  url?: string;
  data?: any;
  description: string;
}

export interface AssignmentSubmission {
  id: string;
  studentId: string;
  assignmentId: string;
  content: any;
  submittedAt: Date;
  score?: number;
  feedback?: string;
  status: 'submitted' | 'graded' | 'returned';
}

export interface GradingCriteria {
  criteria: GradingCriterion[];
  totalPoints: number;
  passingScore: number;
}

export interface GradingCriterion {
  id: string;
  name: string;
  description: string;
  maxPoints: number;
  weight: number;
}

export interface StudentProgress {
  assignmentsCompleted: number;
  totalAssignments: number;
  averageScore: number;
  lastActivity: Date;
  engagementLevel: 'low' | 'medium' | 'high';
}

export interface ClassroomResource {
  id: string;
  title: string;
  description: string;
  type: ContentType;
  url?: string;
  data?: any;
  uploadedBy: string;
  uploadedAt: Date;
  accessLevel: 'public' | 'students' | 'teachers';
  version: number;
}

export interface ClassroomSettings {
  allowStudentSharing: boolean;
  requireApprovalForSharing: boolean;
  maxFileSize: number;
  allowedContentTypes: ContentType[];
  sessionTimeout: number;
  enableAnalytics: boolean;
}

export interface CollaborationContext {
  sessionId: string;
  participants: Participant[];
  sharedBy?: string;
  permissions: ContentPermissions;
  syncStatus: 'synced' | 'pending' | 'failed';
}

export default CollaborationSession;