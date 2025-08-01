import { EventEmitter } from 'events';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CryptoJS from 'crypto-js';

export interface Classroom {
  id: string;
  name: string;
  description: string;
  subject: string;
  gradeLevel: string;
  accessCode: string;
  teacherId: string;
  students: Student[];
  assignments: Assignment[];
  resources: ClassroomResource[];
  settings: ClassroomSettings;
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
  maxStudents: number;
  enrollmentStatus: 'open' | 'closed' | 'invite-only';
}

export interface ClassroomConfig {
  name: string;
  description: string;
  subject: string;
  gradeLevel: string;
  maxStudents: number;
  allowLateSubmissions: boolean;
  autoGrading: boolean;
  collaborationEnabled: boolean;
  aiAssistanceLevel: 'none' | 'basic' | 'advanced';
  enrollmentStatus: 'open' | 'closed' | 'invite-only';
}

export interface ClassroomSettings {
  allowStudentChat: boolean;
  allowFileSharing: boolean;
  allowScreenSharing: boolean;
  requireApprovalForSubmissions: boolean;
  enableRealTimeCollaboration: boolean;
  aiAssistanceEnabled: boolean;
  privacyMode: 'open' | 'restricted' | 'private';
  sessionRecording: boolean;
  autoGrading: boolean;
  allowLateSubmissions: boolean;
  notificationsEnabled: boolean;
  parentalNotifications: boolean;
}

export interface Student {
  id: string;
  name: string;
  email?: string;
  avatar?: string;
  joinedAt: Date;
  lastActivity: Date;
  status: 'active' | 'inactive' | 'pending' | 'suspended';
  progress: StudentProgress;
  permissions: StudentPermissions;
  parentalControls: ParentalControls;
  deviceInfo: DeviceInfo;
}

export interface StudentProgress {
  assignmentsCompleted: number;
  totalAssignments: number;
  averageScore: number;
  lastActivity: Date;
  streakDays: number;
  badges: Badge[];
  skillLevels: SkillLevel[];
  timeSpent: number;
  participationScore: number;
}

export interface StudentPermissions {
  canSubmitAssignments: boolean;
  canAccessResources: boolean;
  canParticipateInChat: boolean;
  canShareFiles: boolean;
  canUseAIAssistance: boolean;
  canCollaborate: boolean;
  canViewOtherSubmissions: boolean;
  maxFileSize: number;
}

export interface ParentalControls {
  enabled: boolean;
  parentEmail?: string;
  allowAIInteraction: boolean;
  allowFileSharing: boolean;
  allowCollaboration: boolean;
  sessionTimeLimit: number;
  contentFiltering: boolean;
}

export interface DeviceInfo {
  deviceId: string;
  platform: string;
  version: string;
  lastSeen: Date;
  ipAddress?: string;
  location?: string;
}

export interface Assignment {
  id: string;
  classroomId: string;
  title: string;
  description: string;
  instructions: string;
  type: 'chat_template' | 'experience_ai' | 'collaboration' | 'quiz' | 'project';
  createdAt: Date;
  updatedAt: Date;
  dueDate?: Date;
  publishedAt?: Date;
  resources: AssignmentResource[];
  submissions: AssignmentSubmission[];
  gradingCriteria?: GradingCriteria;
  maxScore: number;
  isPublished: boolean;
  allowLateSubmission: boolean;
  collaborationAllowed: boolean;
  aiAssistanceLevel: 'none' | 'basic' | 'advanced';
  estimatedDuration: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

export interface AssignmentResource {
  id: string;
  name: string;
  type: 'document' | 'video' | 'audio' | 'link' | 'template' | 'image';
  url?: string;
  content?: string;
  size?: number;
  mimeType?: string;
  uploadedAt: Date;
  isRequired: boolean;
}

export interface AssignmentSubmission {
  id: string;
  studentId: string;
  assignmentId: string;
  content: string;
  attachments: SubmissionAttachment[];
  submittedAt: Date;
  updatedAt: Date;
  status: 'draft' | 'submitted' | 'graded' | 'returned' | 'resubmitted';
  score?: number;
  feedback?: string;
  rubricScores?: RubricScore[];
  isLate: boolean;
  attempts: number;
  timeSpent: number;
  aiAssistanceUsed: boolean;
}

export interface SubmissionAttachment {
  id: string;
  name: string;
  type: string;
  size: number;
  url: string;
  uploadedAt: Date;
}

export interface GradingCriteria {
  criteria: GradingCriterion[];
  totalPoints: number;
  passingScore: number;
  autoGrading: boolean;
  rubric?: Rubric;
}

export interface GradingCriterion {
  id: string;
  name: string;
  description: string;
  points: number;
  weight: number;
}

export interface Rubric {
  id: string;
  name: string;
  criteria: RubricCriterion[];
  levels: RubricLevel[];
}

export interface RubricCriterion {
  id: string;
  name: string;
  description: string;
  weight: number;
}

export interface RubricLevel {
  id: string;
  name: string;
  description: string;
  points: number;
}

export interface RubricScore {
  criterionId: string;
  levelId: string;
  points: number;
  feedback?: string;
}

export interface ClassroomResource {
  id: string;
  classroomId: string;
  name: string;
  description?: string;
  type: 'document' | 'video' | 'audio' | 'link' | 'template' | 'image';
  url?: string;
  content?: string;
  size?: number;
  mimeType?: string;
  uploadedBy: string;
  uploadedAt: Date;
  updatedAt: Date;
  tags: string[];
  isPublic: boolean;
  downloadCount: number;
  category: string;
  version: number;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  earnedAt: Date;
  criteria: string;
}

export interface SkillLevel {
  skill: string;
  level: number;
  maxLevel: number;
  experience: number;
  nextLevelExperience: number;
}

export interface ClassroomAnalytics {
  totalStudents: number;
  activeStudents: number;
  totalAssignments: number;
  completedAssignments: number;
  averageScore: number;
  engagementRate: number;
  timeSpent: number;
  resourceUsage: ResourceUsage[];
  studentPerformance: StudentPerformanceData[];
  assignmentAnalytics: AssignmentAnalytics[];
}

export interface ResourceUsage {
  resourceId: string;
  resourceName: string;
  accessCount: number;
  downloadCount: number;
  lastAccessed: Date;
}

export interface StudentPerformanceData {
  studentId: string;
  studentName: string;
  averageScore: number;
  assignmentsCompleted: number;
  timeSpent: number;
  lastActivity: Date;
  improvementTrend: 'improving' | 'stable' | 'declining';
}

export interface AssignmentAnalytics {
  assignmentId: string;
  assignmentTitle: string;
  submissionRate: number;
  averageScore: number;
  averageTimeSpent: number;
  difficultyRating: number;
  completionRate: number;
}

class ClassroomManagementService extends EventEmitter {
  private static instance: ClassroomManagementService;
  private classrooms: Map<string, Classroom> = new Map();
  private currentUserId: string = '';
  private currentUserRole: 'teacher' | 'student' = 'student';
  private storageKey = 'classroom_data';

  private constructor() {
    super();
    this.initializeService();
  }

  public static getInstance(): ClassroomManagementService {
    if (!ClassroomManagementService.instance) {
      ClassroomManagementService.instance = new ClassroomManagementService();
    }
    return ClassroomManagementService.instance;
  }

  private async initializeService(): Promise<void> {
    try {
      await this.loadClassroomsFromStorage();
      this.emit('serviceInitialized');
    } catch (error) {
      console.error('Failed to initialize classroom service:', error);
      this.emit('serviceError', error);
    }
  }

  public setCurrentUser(userId: string, role: 'teacher' | 'student'): void {
    this.currentUserId = userId;
    this.currentUserRole = role;
    this.emit('userChanged', { userId, role });
  }

  // Classroom Management
  public async createClassroom(config: ClassroomConfig): Promise<Classroom> {
    if (this.currentUserRole !== 'teacher') {
      throw new Error('Only teachers can create classrooms');
    }

    const classroomId = this.generateId();
    const accessCode = this.generateAccessCode();

    const classroom: Classroom = {
      id: classroomId,
      name: config.name,
      description: config.description,
      subject: config.subject,
      gradeLevel: config.gradeLevel,
      accessCode,
      teacherId: this.currentUserId,
      students: [],
      assignments: [],
      resources: [],
      settings: {
        allowStudentChat: true,
        allowFileSharing: true,
        allowScreenSharing: false,
        requireApprovalForSubmissions: false,
        enableRealTimeCollaboration: config.collaborationEnabled,
        aiAssistanceEnabled: config.aiAssistanceLevel !== 'none',
        privacyMode: 'restricted',
        sessionRecording: false,
        autoGrading: config.autoGrading,
        allowLateSubmissions: config.allowLateSubmissions,
        notificationsEnabled: true,
        parentalNotifications: false,
      },
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: true,
      maxStudents: config.maxStudents,
      enrollmentStatus: config.enrollmentStatus,
    };

    this.classrooms.set(classroomId, classroom);
    await this.saveClassroomsToStorage();

    this.emit('classroomCreated', classroom);
    return classroom;
  }

  public async joinClassroom(accessCode: string): Promise<Classroom> {
    if (this.currentUserRole !== 'student') {
      throw new Error('Only students can join classrooms');
    }

    const classroom = Array.from(this.classrooms.values())
      .find(c => c.accessCode === accessCode && c.isActive);

    if (!classroom) {
      throw new Error('Invalid access code or classroom not found');
    }

    if (classroom.students.length >= classroom.maxStudents) {
      throw new Error('Classroom is full');
    }

    if (classroom.enrollmentStatus === 'closed') {
      throw new Error('Classroom enrollment is closed');
    }

    // Check if student is already enrolled
    const existingStudent = classroom.students.find(s => s.id === this.currentUserId);
    if (existingStudent) {
      throw new Error('Already enrolled in this classroom');
    }

    const student: Student = {
      id: this.currentUserId,
      name: `Student ${this.currentUserId.slice(-4)}`,
      joinedAt: new Date(),
      lastActivity: new Date(),
      status: classroom.settings.requireApprovalForSubmissions ? 'pending' : 'active',
      progress: {
        assignmentsCompleted: 0,
        totalAssignments: classroom.assignments.length,
        averageScore: 0,
        lastActivity: new Date(),
        streakDays: 0,
        badges: [],
        skillLevels: [],
        timeSpent: 0,
        participationScore: 0,
      },
      permissions: {
        canSubmitAssignments: true,
        canAccessResources: true,
        canParticipateInChat: classroom.settings.allowStudentChat,
        canShareFiles: classroom.settings.allowFileSharing,
        canUseAIAssistance: classroom.settings.aiAssistanceEnabled,
        canCollaborate: classroom.settings.enableRealTimeCollaboration,
        canViewOtherSubmissions: false,
        maxFileSize: 10 * 1024 * 1024,
      },
      parentalControls: {
        enabled: false,
        allowAIInteraction: true,
        allowFileSharing: true,
        allowCollaboration: true,
        sessionTimeLimit: 0,
        contentFiltering: false,
      },
      deviceInfo: {
        deviceId: 'unknown',
        platform: 'unknown',
        version: 'unknown',
        lastSeen: new Date(),
      },
    };

    classroom.students.push(student);
    classroom.updatedAt = new Date();

    this.classrooms.set(classroom.id, classroom);
    await this.saveClassroomsToStorage();

    this.emit('studentJoined', classroom, student);
    return classroom;
  }

  public async getClassroomAnalytics(classroomId: string): Promise<ClassroomAnalytics> {
    const classroom = this.classrooms.get(classroomId);
    if (!classroom) {
      throw new Error('Classroom not found');
    }

    if (classroom.teacherId !== this.currentUserId) {
      throw new Error('Unauthorized to view analytics');
    }

    const analytics: ClassroomAnalytics = {
      totalStudents: classroom.students.length,
      activeStudents: classroom.students.filter(s => s.status === 'active').length,
      totalAssignments: classroom.assignments.length,
      completedAssignments: classroom.assignments.filter(a => a.submissions.length > 0).length,
      averageScore: this.calculateAverageScore(classroom),
      engagementRate: this.calculateEngagementRate(classroom),
      timeSpent: classroom.students.reduce((sum, s) => sum + s.progress.timeSpent, 0),
      resourceUsage: this.calculateResourceUsage(classroom),
      studentPerformance: this.calculateStudentPerformance(classroom),
      assignmentAnalytics: this.calculateAssignmentAnalytics(classroom),
    };

    return analytics;
  }

  private calculateAverageScore(classroom: Classroom): number {
    const activeStudents = classroom.students.filter(s => s.status === 'active');
    if (activeStudents.length === 0) return 0;

    const totalScore = activeStudents.reduce((sum, s) => sum + s.progress.averageScore, 0);
    return Math.round(totalScore / activeStudents.length);
  }

  private calculateEngagementRate(classroom: Classroom): number {
    const activeStudents = classroom.students.filter(s => s.status === 'active');
    if (activeStudents.length === 0) return 0;

    const recentlyActive = activeStudents.filter(s => {
      const daysSinceActivity = (Date.now() - s.lastActivity.getTime()) / (1000 * 60 * 60 * 24);
      return daysSinceActivity <= 7;
    });

    return Math.round((recentlyActive.length / activeStudents.length) * 100);
  }

  private calculateResourceUsage(classroom: Classroom): ResourceUsage[] {
    return classroom.resources.map(resource => ({
      resourceId: resource.id,
      resourceName: resource.name,
      accessCount: 0,
      downloadCount: resource.downloadCount,
      lastAccessed: resource.updatedAt,
    }));
  }

  private calculateStudentPerformance(classroom: Classroom): StudentPerformanceData[] {
    return classroom.students.map(student => ({
      studentId: student.id,
      studentName: student.name,
      averageScore: student.progress.averageScore,
      assignmentsCompleted: student.progress.assignmentsCompleted,
      timeSpent: student.progress.timeSpent,
      lastActivity: student.lastActivity,
      improvementTrend: this.calculateImprovementTrend(student),
    }));
  }

  private calculateImprovementTrend(student: Student): 'improving' | 'stable' | 'declining' {
    if (student.progress.averageScore >= 80) return 'improving';
    if (student.progress.averageScore >= 60) return 'stable';
    return 'declining';
  }

  private calculateAssignmentAnalytics(classroom: Classroom): AssignmentAnalytics[] {
    return classroom.assignments.map(assignment => {
      const submissions = assignment.submissions;
      const submissionRate = classroom.students.length > 0 
        ? (submissions.length / classroom.students.length) * 100 
        : 0;
      
      const gradedSubmissions = submissions.filter(s => s.score !== undefined);
      const averageScore = gradedSubmissions.length > 0
        ? gradedSubmissions.reduce((sum, s) => sum + (s.score || 0), 0) / gradedSubmissions.length
        : 0;

      const averageTimeSpent = submissions.length > 0
        ? submissions.reduce((sum, s) => sum + s.timeSpent, 0) / submissions.length
        : 0;

      return {
        assignmentId: assignment.id,
        assignmentTitle: assignment.title,
        submissionRate: Math.round(submissionRate),
        averageScore: Math.round(averageScore),
        averageTimeSpent: Math.round(averageTimeSpent),
        difficultyRating: assignment.difficulty === 'beginner' ? 1 : 
                         assignment.difficulty === 'intermediate' ? 2 : 3,
        completionRate: Math.round(submissionRate),
      };
    });
  }

  // Utility Methods
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateAccessCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  private async saveClassroomsToStorage(): Promise<void> {
    try {
      const classroomsData = Array.from(this.classrooms.entries());
      const encryptedData = this.encryptData(JSON.stringify(classroomsData));
      await AsyncStorage.setItem(this.storageKey, encryptedData);
    } catch (error) {
      console.error('Failed to save classrooms to storage:', error);
      throw error;
    }
  }

  private async loadClassroomsFromStorage(): Promise<void> {
    try {
      const encryptedData = await AsyncStorage.getItem(this.storageKey);
      if (encryptedData) {
        const decryptedData = this.decryptData(encryptedData);
        const classroomsData = JSON.parse(decryptedData);
        
        this.classrooms = new Map(classroomsData.map(([id, classroom]: [string, any]) => [
          id,
          {
            ...classroom,
            createdAt: new Date(classroom.createdAt),
            updatedAt: new Date(classroom.updatedAt),
            students: classroom.students.map((s: any) => ({
              ...s,
              joinedAt: new Date(s.joinedAt),
              lastActivity: new Date(s.lastActivity),
              progress: {
                ...s.progress,
                lastActivity: new Date(s.progress.lastActivity),
                badges: s.progress.badges.map((b: any) => ({
                  ...b,
                  earnedAt: new Date(b.earnedAt),
                })),
              },
              deviceInfo: {
                ...s.deviceInfo,
                lastSeen: new Date(s.deviceInfo.lastSeen),
              },
            })),
          },
        ]));
      }
    } catch (error) {
      console.error('Failed to load classrooms from storage:', error);
    }
  }

  private encryptData(data: string): string {
    const key = 'classroom-encryption-key';
    return CryptoJS.AES.encrypt(data, key).toString();
  }

  private decryptData(encryptedData: string): string {
    const key = 'classroom-encryption-key';
    const bytes = CryptoJS.AES.decrypt(encryptedData, key);
    return bytes.toString(CryptoJS.enc.Utf8);
  }

  // Getters
  public getClassroom(classroomId: string): Classroom | undefined {
    return this.classrooms.get(classroomId);
  }

  public getClassroomsByTeacher(teacherId: string): Classroom[] {
    return Array.from(this.classrooms.values())
      .filter(c => c.teacherId === teacherId);
  }

  public getClassroomsByStudent(studentId: string): Classroom[] {
    return Array.from(this.classrooms.values())
      .filter(c => c.students.some(s => s.id === studentId));
  }

  public getAllClassrooms(): Classroom[] {
    return Array.from(this.classrooms.values());
  }

  public getCurrentUserRole(): 'teacher' | 'student' {
    return this.currentUserRole;
  }

  public getCurrentUserId(): string {
    return this.currentUserId;
  }

  // Cleanup
  public async cleanup(): Promise<void> {
    await this.saveClassroomsToStorage();
    this.classrooms.clear();
    this.removeAllListeners();
  }
}

export default ClassroomManagementService;