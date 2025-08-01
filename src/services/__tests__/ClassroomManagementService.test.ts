import ClassroomManagementService, { 
  Classroom, 
  ClassroomConfig, 
  Student 
} from '../ClassroomManagementService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CryptoJS from 'crypto-js';

// Mock dependencies
jest.mock('@react-native-async-storage/async-storage');
jest.mock('crypto-js');

const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;
const mockCryptoJS = CryptoJS as jest.Mocked<typeof CryptoJS>;

describe('ClassroomManagementService', () => {
  let service: ClassroomManagementService;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock CryptoJS
    mockCryptoJS.AES = {
      encrypt: jest.fn().mockReturnValue({ toString: () => 'encrypted-data' }),
      decrypt: jest.fn().mockReturnValue({ toString: () => '[]' }),
    } as any;

    // Mock AsyncStorage
    mockAsyncStorage.getItem.mockResolvedValue(null);
    mockAsyncStorage.setItem.mockResolvedValue();

    service = ClassroomManagementService.getInstance();
  });

  afterEach(async () => {
    await service.cleanup();
  });

  describe('Service Initialization', () => {
    it('should initialize service successfully', (done) => {
      service.on('serviceInitialized', () => {
        expect(service).toBeDefined();
        done();
      });
    });

    it('should handle initialization errors gracefully', (done) => {
      mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));
      
      const newService = ClassroomManagementService.getInstance();
      newService.on('serviceError', (error) => {
        expect(error).toBeDefined();
        done();
      });
    });

    it('should load existing classrooms from storage', async () => {
      const mockClassroomData = JSON.stringify([[
        'classroom-1',
        {
          id: 'classroom-1',
          name: 'Test Classroom',
          description: 'Test Description',
          subject: 'Math',
          gradeLevel: '10',
          accessCode: 'ABC123',
          teacherId: 'teacher-1',
          students: [],
          assignments: [],
          resources: [],
          settings: {},
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          isActive: true,
          maxStudents: 30,
          enrollmentStatus: 'open',
        }
      ]]);

      mockAsyncStorage.getItem.mockResolvedValue('encrypted-data');
      mockCryptoJS.AES.decrypt.mockReturnValue({
        toString: () => mockClassroomData
      } as any);

      const newService = ClassroomManagementService.getInstance();
      
      await new Promise(resolve => {
        newService.on('serviceInitialized', () => {
          const classrooms = newService.getAllClassrooms();
          expect(classrooms).toHaveLength(1);
          expect(classrooms[0].name).toBe('Test Classroom');
          resolve(undefined);
        });
      });
    });
  });

  describe('User Management', () => {
    it('should set current user correctly', (done) => {
      service.on('userChanged', ({ userId, role }) => {
        expect(userId).toBe('user-123');
        expect(role).toBe('teacher');
        done();
      });

      service.setCurrentUser('user-123', 'teacher');
      expect(service.getCurrentUserId()).toBe('user-123');
      expect(service.getCurrentUserRole()).toBe('teacher');
    });
  });

  describe('Classroom Creation', () => {
    beforeEach(() => {
      service.setCurrentUser('teacher-1', 'teacher');
    });

    it('should create classroom successfully', async () => {
      const config: ClassroomConfig = {
        name: 'Advanced Mathematics',
        description: 'Advanced math course',
        subject: 'Mathematics',
        gradeLevel: '11',
        maxStudents: 25,
        allowLateSubmissions: true,
        autoGrading: false,
        collaborationEnabled: true,
        aiAssistanceLevel: 'basic',
        enrollmentStatus: 'open',
      };

      const classroomCreatedSpy = jest.fn();
      service.on('classroomCreated', classroomCreatedSpy);

      const classroom = await service.createClassroom(config);

      expect(classroom).toBeDefined();
      expect(classroom.name).toBe(config.name);
      expect(classroom.description).toBe(config.description);
      expect(classroom.subject).toBe(config.subject);
      expect(classroom.gradeLevel).toBe(config.gradeLevel);
      expect(classroom.maxStudents).toBe(config.maxStudents);
      expect(classroom.teacherId).toBe('teacher-1');
      expect(classroom.accessCode).toMatch(/^[A-Z0-9]{6}$/);
      expect(classroom.isActive).toBe(true);
      expect(classroom.students).toEqual([]);
      expect(classroom.assignments).toEqual([]);
      expect(classroom.resources).toEqual([]);

      expect(classroomCreatedSpy).toHaveBeenCalledWith(classroom);
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
    });

    it('should prevent non-teachers from creating classrooms', async () => {
      service.setCurrentUser('student-1', 'student');

      const config: ClassroomConfig = {
        name: 'Test Classroom',
        description: 'Test',
        subject: 'Math',
        gradeLevel: '10',
        maxStudents: 30,
        allowLateSubmissions: true,
        autoGrading: false,
        collaborationEnabled: true,
        aiAssistanceLevel: 'basic',
        enrollmentStatus: 'open',
      };

      await expect(service.createClassroom(config)).rejects.toThrow(
        'Only teachers can create classrooms'
      );
    });

    it('should generate unique access codes', async () => {
      const config: ClassroomConfig = {
        name: 'Test Classroom',
        description: 'Test',
        subject: 'Math',
        gradeLevel: '10',
        maxStudents: 30,
        allowLateSubmissions: true,
        autoGrading: false,
        collaborationEnabled: true,
        aiAssistanceLevel: 'basic',
        enrollmentStatus: 'open',
      };

      const classroom1 = await service.createClassroom(config);
      const classroom2 = await service.createClassroom({ ...config, name: 'Test Classroom 2' });

      expect(classroom1.accessCode).not.toBe(classroom2.accessCode);
      expect(classroom1.accessCode).toMatch(/^[A-Z0-9]{6}$/);
      expect(classroom2.accessCode).toMatch(/^[A-Z0-9]{6}$/);
    });

    it('should set correct default settings based on config', async () => {
      const config: ClassroomConfig = {
        name: 'Test Classroom',
        description: 'Test',
        subject: 'Math',
        gradeLevel: '10',
        maxStudents: 30,
        allowLateSubmissions: false,
        autoGrading: true,
        collaborationEnabled: false,
        aiAssistanceLevel: 'none',
        enrollmentStatus: 'closed',
      };

      const classroom = await service.createClassroom(config);

      expect(classroom.settings.allowLateSubmissions).toBe(false);
      expect(classroom.settings.autoGrading).toBe(true);
      expect(classroom.settings.enableRealTimeCollaboration).toBe(false);
      expect(classroom.settings.aiAssistanceEnabled).toBe(false);
      expect(classroom.enrollmentStatus).toBe('closed');
    });
  });

  describe('Classroom Joining', () => {
    let classroom: Classroom;

    beforeEach(async () => {
      service.setCurrentUser('teacher-1', 'teacher');
      
      const config: ClassroomConfig = {
        name: 'Test Classroom',
        description: 'Test',
        subject: 'Math',
        gradeLevel: '10',
        maxStudents: 2,
        allowLateSubmissions: true,
        autoGrading: false,
        collaborationEnabled: true,
        aiAssistanceLevel: 'basic',
        enrollmentStatus: 'open',
      };

      classroom = await service.createClassroom(config);
    });

    it('should allow students to join classroom with valid access code', async () => {
      service.setCurrentUser('student-1', 'student');

      const studentJoinedSpy = jest.fn();
      service.on('studentJoined', studentJoinedSpy);

      const joinedClassroom = await service.joinClassroom(classroom.accessCode);

      expect(joinedClassroom.id).toBe(classroom.id);
      expect(joinedClassroom.students).toHaveLength(1);
      
      const student = joinedClassroom.students[0];
      expect(student.id).toBe('student-1');
      expect(student.status).toBe('active');
      expect(student.progress.totalAssignments).toBe(0);
      expect(student.permissions.canSubmitAssignments).toBe(true);
      expect(student.permissions.canAccessResources).toBe(true);

      expect(studentJoinedSpy).toHaveBeenCalledWith(joinedClassroom, student);
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
    });

    it('should prevent non-students from joining classrooms', async () => {
      service.setCurrentUser('teacher-2', 'teacher');

      await expect(service.joinClassroom(classroom.accessCode)).rejects.toThrow(
        'Only students can join classrooms'
      );
    });

    it('should reject invalid access codes', async () => {
      service.setCurrentUser('student-1', 'student');

      await expect(service.joinClassroom('INVALID')).rejects.toThrow(
        'Invalid access code or classroom not found'
      );
    });

    it('should prevent duplicate enrollment', async () => {
      service.setCurrentUser('student-1', 'student');

      await service.joinClassroom(classroom.accessCode);
      
      await expect(service.joinClassroom(classroom.accessCode)).rejects.toThrow(
        'Already enrolled in this classroom'
      );
    });

    it('should prevent joining full classrooms', async () => {
      // Fill classroom to capacity
      service.setCurrentUser('student-1', 'student');
      await service.joinClassroom(classroom.accessCode);
      
      service.setCurrentUser('student-2', 'student');
      await service.joinClassroom(classroom.accessCode);

      // Try to join when full
      service.setCurrentUser('student-3', 'student');
      await expect(service.joinClassroom(classroom.accessCode)).rejects.toThrow(
        'Classroom is full'
      );
    });

    it('should prevent joining closed classrooms', async () => {
      // Close enrollment
      classroom.enrollmentStatus = 'closed';
      
      service.setCurrentUser('student-1', 'student');
      await expect(service.joinClassroom(classroom.accessCode)).rejects.toThrow(
        'Classroom enrollment is closed'
      );
    });

    it('should set student status to pending when approval is required', async () => {
      // Update classroom settings to require approval
      classroom.settings.requireApprovalForSubmissions = true;
      
      service.setCurrentUser('student-1', 'student');
      const joinedClassroom = await service.joinClassroom(classroom.accessCode);

      const student = joinedClassroom.students[0];
      expect(student.status).toBe('pending');
    });
  });

  describe('Analytics', () => {
    let classroom: Classroom;

    beforeEach(async () => {
      service.setCurrentUser('teacher-1', 'teacher');
      
      const config: ClassroomConfig = {
        name: 'Analytics Test Classroom',
        description: 'Test',
        subject: 'Math',
        gradeLevel: '10',
        maxStudents: 30,
        allowLateSubmissions: true,
        autoGrading: false,
        collaborationEnabled: true,
        aiAssistanceLevel: 'basic',
        enrollmentStatus: 'open',
      };

      classroom = await service.createClassroom(config);

      // Add some test students
      service.setCurrentUser('student-1', 'student');
      await service.joinClassroom(classroom.accessCode);
      
      service.setCurrentUser('student-2', 'student');
      await service.joinClassroom(classroom.accessCode);

      // Update student progress for testing
      const updatedClassroom = service.getClassroom(classroom.id)!;
      updatedClassroom.students[0].progress.averageScore = 85;
      updatedClassroom.students[0].progress.assignmentsCompleted = 3;
      updatedClassroom.students[0].progress.timeSpent = 120;
      updatedClassroom.students[0].status = 'active';

      updatedClassroom.students[1].progress.averageScore = 92;
      updatedClassroom.students[1].progress.assignmentsCompleted = 4;
      updatedClassroom.students[1].progress.timeSpent = 150;
      updatedClassroom.students[1].status = 'active';

      service.setCurrentUser('teacher-1', 'teacher');
    });

    it('should generate classroom analytics for teachers', async () => {
      const analytics = await service.getClassroomAnalytics(classroom.id);

      expect(analytics.totalStudents).toBe(2);
      expect(analytics.activeStudents).toBe(2);
      expect(analytics.totalAssignments).toBe(0);
      expect(analytics.completedAssignments).toBe(0);
      expect(analytics.averageScore).toBe(89); // (85 + 92) / 2 = 88.5, rounded to 89
      expect(analytics.timeSpent).toBe(270); // 120 + 150
      expect(analytics.studentPerformance).toHaveLength(2);
      expect(analytics.assignmentAnalytics).toHaveLength(0);
      expect(analytics.resourceUsage).toHaveLength(0);
    });

    it('should prevent non-teachers from viewing analytics', async () => {
      service.setCurrentUser('student-1', 'student');

      await expect(service.getClassroomAnalytics(classroom.id)).rejects.toThrow(
        'Unauthorized to view analytics'
      );
    });

    it('should calculate engagement rate correctly', async () => {
      const analytics = await service.getClassroomAnalytics(classroom.id);

      // Both students have recent activity (just joined)
      expect(analytics.engagementRate).toBe(100);
    });

    it('should calculate student performance data correctly', async () => {
      const analytics = await service.getClassroomAnalytics(classroom.id);

      expect(analytics.studentPerformance).toHaveLength(2);
      
      const student1Performance = analytics.studentPerformance.find(p => p.studentId === 'student-1');
      expect(student1Performance).toBeDefined();
      expect(student1Performance!.averageScore).toBe(85);
      expect(student1Performance!.assignmentsCompleted).toBe(3);
      expect(student1Performance!.timeSpent).toBe(120);
      expect(student1Performance!.improvementTrend).toBe('improving');

      const student2Performance = analytics.studentPerformance.find(p => p.studentId === 'student-2');
      expect(student2Performance).toBeDefined();
      expect(student2Performance!.averageScore).toBe(92);
      expect(student2Performance!.improvementTrend).toBe('improving');
    });

    it('should handle empty classroom analytics', async () => {
      // Create empty classroom
      const emptyConfig: ClassroomConfig = {
        name: 'Empty Classroom',
        description: 'Test',
        subject: 'Math',
        gradeLevel: '10',
        maxStudents: 30,
        allowLateSubmissions: true,
        autoGrading: false,
        collaborationEnabled: true,
        aiAssistanceLevel: 'basic',
        enrollmentStatus: 'open',
      };

      const emptyClassroom = await service.createClassroom(emptyConfig);
      const analytics = await service.getClassroomAnalytics(emptyClassroom.id);

      expect(analytics.totalStudents).toBe(0);
      expect(analytics.activeStudents).toBe(0);
      expect(analytics.averageScore).toBe(0);
      expect(analytics.engagementRate).toBe(0);
      expect(analytics.timeSpent).toBe(0);
      expect(analytics.studentPerformance).toHaveLength(0);
    });
  });

  describe('Data Retrieval', () => {
    let classroom1: Classroom;
    let classroom2: Classroom;

    beforeEach(async () => {
      service.setCurrentUser('teacher-1', 'teacher');
      
      const config1: ClassroomConfig = {
        name: 'Classroom 1',
        description: 'First classroom',
        subject: 'Math',
        gradeLevel: '10',
        maxStudents: 30,
        allowLateSubmissions: true,
        autoGrading: false,
        collaborationEnabled: true,
        aiAssistanceLevel: 'basic',
        enrollmentStatus: 'open',
      };

      const config2: ClassroomConfig = {
        name: 'Classroom 2',
        description: 'Second classroom',
        subject: 'Science',
        gradeLevel: '11',
        maxStudents: 25,
        allowLateSubmissions: false,
        autoGrading: true,
        collaborationEnabled: false,
        aiAssistanceLevel: 'advanced',
        enrollmentStatus: 'closed',
      };

      classroom1 = await service.createClassroom(config1);
      classroom2 = await service.createClassroom(config2);

      // Add student to classroom1
      service.setCurrentUser('student-1', 'student');
      await service.joinClassroom(classroom1.accessCode);
    });

    it('should retrieve classroom by ID', () => {
      const retrieved = service.getClassroom(classroom1.id);
      expect(retrieved).toBeDefined();
      expect(retrieved!.id).toBe(classroom1.id);
      expect(retrieved!.name).toBe('Classroom 1');
    });

    it('should return undefined for non-existent classroom', () => {
      const retrieved = service.getClassroom('non-existent-id');
      expect(retrieved).toBeUndefined();
    });

    it('should retrieve classrooms by teacher', () => {
      const teacherClassrooms = service.getClassroomsByTeacher('teacher-1');
      expect(teacherClassrooms).toHaveLength(2);
      expect(teacherClassrooms.map(c => c.name)).toContain('Classroom 1');
      expect(teacherClassrooms.map(c => c.name)).toContain('Classroom 2');
    });

    it('should retrieve classrooms by student', () => {
      const studentClassrooms = service.getClassroomsByStudent('student-1');
      expect(studentClassrooms).toHaveLength(1);
      expect(studentClassrooms[0].name).toBe('Classroom 1');
    });

    it('should retrieve all classrooms', () => {
      const allClassrooms = service.getAllClassrooms();
      expect(allClassrooms).toHaveLength(2);
    });

    it('should return empty arrays for non-existent users', () => {
      const teacherClassrooms = service.getClassroomsByTeacher('non-existent-teacher');
      const studentClassrooms = service.getClassroomsByStudent('non-existent-student');
      
      expect(teacherClassrooms).toHaveLength(0);
      expect(studentClassrooms).toHaveLength(0);
    });
  });

  describe('Data Persistence', () => {
    it('should save classrooms to storage when created', async () => {
      service.setCurrentUser('teacher-1', 'teacher');
      
      const config: ClassroomConfig = {
        name: 'Persistent Classroom',
        description: 'Test persistence',
        subject: 'Math',
        gradeLevel: '10',
        maxStudents: 30,
        allowLateSubmissions: true,
        autoGrading: false,
        collaborationEnabled: true,
        aiAssistanceLevel: 'basic',
        enrollmentStatus: 'open',
      };

      await service.createClassroom(config);

      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        'classroom_data',
        'encrypted-data'
      );
      expect(mockCryptoJS.AES.encrypt).toHaveBeenCalled();
    });

    it('should save classrooms to storage when student joins', async () => {
      service.setCurrentUser('teacher-1', 'teacher');
      
      const config: ClassroomConfig = {
        name: 'Join Test Classroom',
        description: 'Test',
        subject: 'Math',
        gradeLevel: '10',
        maxStudents: 30,
        allowLateSubmissions: true,
        autoGrading: false,
        collaborationEnabled: true,
        aiAssistanceLevel: 'basic',
        enrollmentStatus: 'open',
      };

      const classroom = await service.createClassroom(config);
      
      // Clear previous calls
      jest.clearAllMocks();

      service.setCurrentUser('student-1', 'student');
      await service.joinClassroom(classroom.accessCode);

      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        'classroom_data',
        'encrypted-data'
      );
    });

    it('should handle storage errors gracefully', async () => {
      mockAsyncStorage.setItem.mockRejectedValue(new Error('Storage full'));

      service.setCurrentUser('teacher-1', 'teacher');
      
      const config: ClassroomConfig = {
        name: 'Error Test Classroom',
        description: 'Test',
        subject: 'Math',
        gradeLevel: '10',
        maxStudents: 30,
        allowLateSubmissions: true,
        autoGrading: false,
        collaborationEnabled: true,
        aiAssistanceLevel: 'basic',
        enrollmentStatus: 'open',
      };

      await expect(service.createClassroom(config)).rejects.toThrow('Storage full');
    });
  });

  describe('Error Handling', () => {
    it('should handle classroom not found errors', async () => {
      await expect(service.getClassroomAnalytics('non-existent-id')).rejects.toThrow(
        'Classroom not found'
      );
    });

    it('should handle unauthorized access attempts', async () => {
      service.setCurrentUser('teacher-1', 'teacher');
      
      const config: ClassroomConfig = {
        name: 'Private Classroom',
        description: 'Test',
        subject: 'Math',
        gradeLevel: '10',
        maxStudents: 30,
        allowLateSubmissions: true,
        autoGrading: false,
        collaborationEnabled: true,
        aiAssistanceLevel: 'basic',
        enrollmentStatus: 'open',
      };

      const classroom = await service.createClassroom(config);

      // Try to access as different teacher
      service.setCurrentUser('teacher-2', 'teacher');
      
      await expect(service.getClassroomAnalytics(classroom.id)).rejects.toThrow(
        'Unauthorized to view analytics'
      );
    });
  });

  describe('Cleanup', () => {
    it('should cleanup resources properly', async () => {
      service.setCurrentUser('teacher-1', 'teacher');
      
      const config: ClassroomConfig = {
        name: 'Cleanup Test',
        description: 'Test',
        subject: 'Math',
        gradeLevel: '10',
        maxStudents: 30,
        allowLateSubmissions: true,
        autoGrading: false,
        collaborationEnabled: true,
        aiAssistanceLevel: 'basic',
        enrollmentStatus: 'open',
      };

      await service.createClassroom(config);
      expect(service.getAllClassrooms()).toHaveLength(1);

      await service.cleanup();
      
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
      expect(service.getAllClassrooms()).toHaveLength(0);
    });
  });
});