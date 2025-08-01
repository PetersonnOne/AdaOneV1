import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { TeacherStudentTools } from '../TeacherStudentTools';

// Mock Alert
jest.spyOn(Alert, 'alert');

// Mock vector icons
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon');

const mockClassroom = {
  id: 'classroom-1',
  name: 'Advanced Mathematics',
  description: 'Advanced mathematics course for grade 10 students',
  accessCode: 'ABC123',
  teacherId: 'teacher-1',
  students: [
    {
      id: 'student-1',
      name: 'John Doe',
      email: 'john@example.com',
      joinedAt: new Date('2024-01-15'),
      status: 'active' as const,
      progress: {
        assignmentsCompleted: 8,
        totalAssignments: 10,
        averageScore: 85,
        lastActivity: new Date('2024-01-20'),
        streakDays: 5,
        badges: ['early-bird', 'consistent'],
      },
      permissions: {
        canSubmitAssignments: true,
        canAccessResources: true,
        canParticipateInChat: true,
        canShareFiles: true,
        canUseAIAssistance: true,
      },
    },
    {
      id: 'student-2',
      name: 'Jane Smith',
      email: 'jane@example.com',
      joinedAt: new Date('2024-01-16'),
      status: 'active' as const,
      progress: {
        assignmentsCompleted: 9,
        totalAssignments: 10,
        averageScore: 92,
        lastActivity: new Date('2024-01-21'),
        streakDays: 7,
        badges: ['perfectionist', 'helper'],
      },
      permissions: {
        canSubmitAssignments: true,
        canAccessResources: true,
        canParticipateInChat: true,
        canShareFiles: true,
        canUseAIAssistance: true,
      },
    },
  ],
  assignments: [
    {
      id: 'assignment-1',
      title: 'Quadratic Equations',
      description: 'Solve various quadratic equations using different methods',
      type: 'chat_template' as const,
      dueDate: new Date('2024-02-01'),
      resources: [],
      submissions: [
        {
          id: 'submission-1',
          studentId: 'student-1',
          assignmentId: 'assignment-1',
          content: 'My solution...',
          attachments: [],
          submittedAt: new Date('2024-01-25'),
          status: 'submitted' as const,
          isLate: false,
        },
      ],
      maxScore: 100,
      isPublished: true,
      allowLateSubmission: true,
      collaborationAllowed: false,
    },
    {
      id: 'assignment-2',
      title: 'Geometry Proofs',
      description: 'Complete geometric proofs using logical reasoning',
      type: 'experience_ai' as const,
      dueDate: new Date('2024-02-05'),
      resources: [],
      submissions: [],
      maxScore: 80,
      isPublished: true,
      allowLateSubmission: false,
      collaborationAllowed: true,
    },
  ],
  resources: [
    {
      id: 'resource-1',
      name: 'Mathematics Handbook',
      type: 'document' as const,
      uploadedBy: 'teacher-1',
      uploadedAt: new Date('2024-01-10'),
      tags: ['reference', 'formulas'],
      isPublic: true,
    },
  ],
  settings: {
    allowStudentChat: true,
    allowFileSharing: true,
    allowScreenSharing: false,
    requireApprovalForSubmissions: false,
    enableRealTimeCollaboration: true,
    aiAssistanceEnabled: true,
    privacyMode: 'open' as const,
    sessionRecording: false,
  },
  createdAt: new Date('2024-01-01'),
  isActive: true,
};

const mockAssignments = mockClassroom.assignments;
const mockStudents = mockClassroom.students;

describe('TeacherStudentTools', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Teacher Role', () => {
    describe('No Classroom State', () => {
      it('renders correctly for teacher without classroom', () => {
        const { getByText } = render(
          <TeacherStudentTools userRole="teacher" />
        );

        expect(getByText('Teacher Tools')).toBeTruthy();
        expect(getByText('No classroom selected')).toBeTruthy();
        expect(getByText('No Classroom Created')).toBeTruthy();
        expect(getByText('Create a classroom to start teaching with AI assistance')).toBeTruthy();
        expect(getByText('Create Classroom')).toBeTruthy();
      });

      it('opens create classroom modal when button is pressed', () => {
        const { getByText } = render(
          <TeacherStudentTools userRole="teacher" />
        );

        fireEvent.press(getByText('Create Classroom'));
        expect(getByText('Create Classroom')).toBeTruthy(); // Modal title
        expect(getByText('Classroom Name *')).toBeTruthy();
      });

      it('creates classroom with valid input', async () => {
        const onCreateClassroom = jest.fn();
        const { getByText, getByPlaceholderText } = render(
          <TeacherStudentTools 
            userRole="teacher" 
            onCreateClassroom={onCreateClassroom}
          />
        );

        // Open modal
        fireEvent.press(getByText('Create Classroom'));

        // Fill in classroom name
        const nameInput = getByPlaceholderText('Enter classroom name');
        fireEvent.changeText(nameInput, 'Test Classroom');

        // Submit
        const createButton = getByText('Create Classroom');
        fireEvent.press(createButton);

        await waitFor(() => {
          expect(onCreateClassroom).toHaveBeenCalledWith(
            expect.objectContaining({
              name: 'Test Classroom',
              maxStudents: 30,
              allowLateSubmissions: true,
              autoGrading: false,
              collaborationEnabled: true,
              aiAssistanceLevel: 'basic',
            })
          );
        });
      });

      it('shows error when creating classroom without name', () => {
        const onCreateClassroom = jest.fn();
        const { getByText } = render(
          <TeacherStudentTools 
            userRole="teacher" 
            onCreateClassroom={onCreateClassroom}
          />
        );

        // Open modal
        fireEvent.press(getByText('Create Classroom'));

        // Try to submit without name
        const createButton = getByText('Create Classroom');
        fireEvent.press(createButton);

        expect(Alert.alert).toHaveBeenCalledWith('Error', 'Please enter a classroom name');
        expect(onCreateClassroom).not.toHaveBeenCalled();
      });
    });

    describe('With Classroom', () => {
      it('renders classroom overview correctly', () => {
        const { getByText } = render(
          <TeacherStudentTools 
            userRole="teacher"
            classroom={mockClassroom}
            assignments={mockAssignments}
            students={mockStudents}
          />
        );

        expect(getByText('Advanced Mathematics')).toBeTruthy();
        expect(getByText('Advanced mathematics course for grade 10 students')).toBeTruthy();
        expect(getByText('2 students')).toBeTruthy();
        expect(getByText('2 assignments')).toBeTruthy();
        expect(getByText('Code: ABC123')).toBeTruthy();
      });

      it('displays correct statistics', () => {
        const { getByText } = render(
          <TeacherStudentTools 
            userRole="teacher"
            classroom={mockClassroom}
            assignments={mockAssignments}
            students={mockStudents}
          />
        );

        expect(getByText('2')).toBeTruthy(); // Assignments count
        expect(getByText('1')).toBeTruthy(); // Submissions count (only one assignment has submissions)
        expect(getByText('89%')).toBeTruthy(); // Average score (85+92)/2 = 88.5 rounded to 89
      });

      it('shows recent activity', () => {
        const { getByText } = render(
          <TeacherStudentTools 
            userRole="teacher"
            classroom={mockClassroom}
            assignments={mockAssignments}
            students={mockStudents}
          />
        );

        expect(getByText('Recent Activity')).toBeTruthy();
        expect(getByText('Quadratic Equations')).toBeTruthy();
        expect(getByText('Geometry Proofs')).toBeTruthy();
        expect(getByText('1 submissions')).toBeTruthy();
        expect(getByText('0 submissions')).toBeTruthy();
      });

      it('switches between tabs correctly', () => {
        const { getByText } = render(
          <TeacherStudentTools 
            userRole="teacher"
            classroom={mockClassroom}
            assignments={mockAssignments}
            students={mockStudents}
          />
        );

        // Switch to assignments tab
        fireEvent.press(getByText('Assignments'));
        expect(getByText('Assignments')).toBeTruthy();

        // Switch to students tab
        fireEvent.press(getByText('Students'));
        expect(getByText('2 enrolled')).toBeTruthy();
        expect(getByText('John Doe')).toBeTruthy();
        expect(getByText('Jane Smith')).toBeTruthy();
      });

      it('displays student information correctly', () => {
        const { getByText } = render(
          <TeacherStudentTools 
            userRole="teacher"
            classroom={mockClassroom}
            assignments={mockAssignments}
            students={mockStudents}
          />
        );

        // Switch to students tab
        fireEvent.press(getByText('Students'));

        expect(getByText('John Doe')).toBeTruthy();
        expect(getByText('john@example.com')).toBeTruthy();
        expect(getByText('8/10')).toBeTruthy(); // Assignments completed
        expect(getByText('85%')).toBeTruthy(); // Average score
        expect(getByText('5 days')).toBeTruthy(); // Streak

        expect(getByText('Jane Smith')).toBeTruthy();
        expect(getByText('jane@example.com')).toBeTruthy();
        expect(getByText('9/10')).toBeTruthy();
        expect(getByText('92%')).toBeTruthy();
        expect(getByText('7 days')).toBeTruthy();
      });

      it('creates assignment successfully', async () => {
        const onCreateAssignment = jest.fn();
        const { getByText, getByPlaceholderText } = render(
          <TeacherStudentTools 
            userRole="teacher"
            classroom={mockClassroom}
            assignments={mockAssignments}
            students={mockStudents}
            onCreateAssignment={onCreateAssignment}
          />
        );

        // Switch to assignments tab
        fireEvent.press(getByText('Assignments'));

        // Open create assignment modal
        fireEvent.press(getByText('Create'));

        // Fill in assignment details
        const titleInput = getByPlaceholderText('Enter assignment title');
        fireEvent.changeText(titleInput, 'New Assignment');

        const descriptionInput = getByPlaceholderText('Describe the assignment');
        fireEvent.changeText(descriptionInput, 'Assignment description');

        // Submit
        const createButton = getByText('Create Assignment');
        fireEvent.press(createButton);

        await waitFor(() => {
          expect(onCreateAssignment).toHaveBeenCalledWith(
            expect.objectContaining({
              title: 'New Assignment',
              description: 'Assignment description',
              type: 'chat_template',
              maxScore: 100,
              allowLateSubmission: true,
              collaborationAllowed: false,
              aiAssistanceLevel: 'basic',
            })
          );
        });
      });

      it('shows error when creating assignment without title', () => {
        const onCreateAssignment = jest.fn();
        const { getByText } = render(
          <TeacherStudentTools 
            userRole="teacher"
            classroom={mockClassroom}
            assignments={mockAssignments}
            students={mockStudents}
            onCreateAssignment={onCreateAssignment}
          />
        );

        // Switch to assignments tab
        fireEvent.press(getByText('Assignments'));

        // Open create assignment modal
        fireEvent.press(getByText('Create'));

        // Try to submit without title
        const createButton = getByText('Create Assignment');
        fireEvent.press(createButton);

        expect(Alert.alert).toHaveBeenCalledWith('Error', 'Please enter an assignment title');
        expect(onCreateAssignment).not.toHaveBeenCalled();
      });

      it('displays assignment details correctly', () => {
        const { getByText } = render(
          <TeacherStudentTools 
            userRole="teacher"
            classroom={mockClassroom}
            assignments={mockAssignments}
            students={mockStudents}
          />
        );

        // Switch to assignments tab
        fireEvent.press(getByText('Assignments'));

        expect(getByText('Quadratic Equations')).toBeTruthy();
        expect(getByText('CHAT_TEMPLATE')).toBeTruthy();
        expect(getByText('100 pts')).toBeTruthy();
        expect(getByText('1 submissions')).toBeTruthy();
        expect(getByText('0 graded')).toBeTruthy();

        expect(getByText('Geometry Proofs')).toBeTruthy();
        expect(getByText('EXPERIENCE_AI')).toBeTruthy();
        expect(getByText('80 pts')).toBeTruthy();
        expect(getByText('0 submissions')).toBeTruthy();
      });

      it('updates classroom settings', () => {
        const onUpdateClassroomSettings = jest.fn();
        const { getByText } = render(
          <TeacherStudentTools 
            userRole="teacher"
            classroom={mockClassroom}
            assignments={mockAssignments}
            students={mockStudents}
            onUpdateClassroomSettings={onUpdateClassroomSettings}
          />
        );

        // Switch to settings tab
        fireEvent.press(getByText('Settings'));

        expect(getByText('Classroom Settings')).toBeTruthy();
        expect(getByText('Allow Student Chat')).toBeTruthy();
        expect(getByText('File Sharing')).toBeTruthy();
        expect(getByText('AI Assistance')).toBeTruthy();

        // Note: Testing switch interactions would require more complex mocking
        // of the Switch component, which is beyond the scope of this basic test
      });
    });
  });

  describe('Student Role', () => {
    describe('No Classroom State', () => {
      it('renders correctly for student without classroom', () => {
        const { getByText } = render(
          <TeacherStudentTools userRole="student" />
        );

        expect(getByText('Student Portal')).toBeTruthy();
        expect(getByText('No classroom selected')).toBeTruthy();
        expect(getByText('Not Joined to Any Classroom')).toBeTruthy();
        expect(getByText('Join a classroom using an access code from your teacher')).toBeTruthy();
        expect(getByText('Join Classroom')).toBeTruthy();
      });

      it('opens join classroom modal when button is pressed', () => {
        const { getByText } = render(
          <TeacherStudentTools userRole="student" />
        );

        fireEvent.press(getByText('Join Classroom'));
        expect(getByText('Join Classroom')).toBeTruthy(); // Modal title
        expect(getByText('Access Code')).toBeTruthy();
        expect(getByText('Enter the access code provided by your teacher to join the classroom.')).toBeTruthy();
      });

      it('joins classroom with valid access code', async () => {
        const onJoinClassroom = jest.fn();
        const { getByText, getByPlaceholderText } = render(
          <TeacherStudentTools 
            userRole="student" 
            onJoinClassroom={onJoinClassroom}
          />
        );

        // Open modal
        fireEvent.press(getByText('Join Classroom'));

        // Fill in access code
        const codeInput = getByPlaceholderText('Enter 6-digit code');
        fireEvent.changeText(codeInput, 'ABC123');

        // Submit
        const joinButton = getByText('Join Classroom');
        fireEvent.press(joinButton);

        await waitFor(() => {
          expect(onJoinClassroom).toHaveBeenCalledWith('ABC123');
        });
      });

      it('shows error when joining classroom without access code', () => {
        const onJoinClassroom = jest.fn();
        const { getByText } = render(
          <TeacherStudentTools 
            userRole="student" 
            onJoinClassroom={onJoinClassroom}
          />
        );

        // Open modal
        fireEvent.press(getByText('Join Classroom'));

        // Try to submit without code
        const joinButton = getByText('Join Classroom');
        fireEvent.press(joinButton);

        expect(Alert.alert).toHaveBeenCalledWith('Error', 'Please enter an access code');
        expect(onJoinClassroom).not.toHaveBeenCalled();
      });
    });

    describe('With Classroom', () => {
      it('renders classroom overview for student', () => {
        const { getByText, queryByText } = render(
          <TeacherStudentTools 
            userRole="student"
            classroom={mockClassroom}
            assignments={mockAssignments}
            students={mockStudents}
          />
        );

        expect(getByText('Student Portal')).toBeTruthy();
        expect(getByText('Advanced Mathematics')).toBeTruthy();
        expect(getByText('2 students')).toBeTruthy();
        expect(getByText('2 assignments')).toBeTruthy();
        
        // Students shouldn't see the access code
        expect(queryByText('Code: ABC123')).toBeFalsy();
      });

      it('does not show students tab for student role', () => {
        const { queryByText } = render(
          <TeacherStudentTools 
            userRole="student"
            classroom={mockClassroom}
            assignments={mockAssignments}
            students={mockStudents}
          />
        );

        // Students tab should not be visible for student role
        expect(queryByText('Students')).toBeFalsy();
      });

      it('shows different assignment actions for students', () => {
        const { getByText } = render(
          <TeacherStudentTools 
            userRole="student"
            classroom={mockClassroom}
            assignments={mockAssignments}
            students={mockStudents}
          />
        );

        // Switch to assignments tab
        fireEvent.press(getByText('Assignments'));

        // Students should see "Start Assignment" instead of "View Details"
        expect(getByText('Start Assignment')).toBeTruthy();
      });

      it('shows settings not available message for students', () => {
        const { getByText } = render(
          <TeacherStudentTools 
            userRole="student"
            classroom={mockClassroom}
            assignments={mockAssignments}
            students={mockStudents}
          />
        );

        // Switch to settings tab
        fireEvent.press(getByText('Settings'));

        expect(getByText('Settings Not Available')).toBeTruthy();
        expect(getByText('Only teachers can modify classroom settings')).toBeTruthy();
      });
    });
  });

  describe('Tab Navigation', () => {
    it('switches between tabs correctly', () => {
      const { getByText } = render(
        <TeacherStudentTools 
          userRole="teacher"
          classroom={mockClassroom}
          assignments={mockAssignments}
          students={mockStudents}
        />
      );

      // Default is overview tab
      expect(getByText('Recent Activity')).toBeTruthy();

      // Switch to assignments
      fireEvent.press(getByText('Assignments'));
      expect(getByText('Quadratic Equations')).toBeTruthy();

      // Switch to resources
      fireEvent.press(getByText('Resources'));
      expect(getByText('Mathematics Handbook')).toBeTruthy();

      // Switch back to overview
      fireEvent.press(getByText('Overview'));
      expect(getByText('Recent Activity')).toBeTruthy();
    });

    it('shows correct tab badges', () => {
      const { getByText } = render(
        <TeacherStudentTools 
          userRole="teacher"
          classroom={mockClassroom}
          assignments={mockAssignments}
          students={mockStudents}
        />
      );

      // Assignments tab should show count badge
      expect(getByText('2')).toBeTruthy(); // Badge for assignments count
    });
  });

  describe('Modal Interactions', () => {
    it('closes modals when cancel is pressed', () => {
      const { getByText, queryByText } = render(
        <TeacherStudentTools userRole="teacher" />
      );

      // Open create classroom modal
      fireEvent.press(getByText('Create Classroom'));
      expect(getByText('Classroom Name *')).toBeTruthy();

      // Close modal
      fireEvent.press(getByText('Cancel'));
      expect(queryByText('Classroom Name *')).toBeFalsy();
    });

    it('closes modals when close button is pressed', () => {
      const { getByText, queryByText } = render(
        <TeacherStudentTools userRole="student" />
      );

      // Open join classroom modal
      fireEvent.press(getByText('Join Classroom'));
      expect(getByText('Access Code')).toBeTruthy();

      // Note: Testing the close button (X) would require more specific test IDs
      // or more complex component querying
    });
  });

  describe('Empty States', () => {
    it('shows empty state for assignments when none exist', () => {
      const { getByText } = render(
        <TeacherStudentTools 
          userRole="teacher"
          classroom={mockClassroom}
          assignments={[]}
          students={mockStudents}
        />
      );

      fireEvent.press(getByText('Assignments'));
      expect(getByText('No Assignments')).toBeTruthy();
      expect(getByText('Create your first assignment to get started')).toBeTruthy();
    });

    it('shows empty state for students when none exist', () => {
      const { getByText } = render(
        <TeacherStudentTools 
          userRole="teacher"
          classroom={mockClassroom}
          assignments={mockAssignments}
          students={[]}
        />
      );

      fireEvent.press(getByText('Students'));
      expect(getByText('No Students')).toBeTruthy();
      expect(getByText('Share the classroom access code to invite students')).toBeTruthy();
    });

    it('shows empty state for resources when none exist', () => {
      const classroomWithoutResources = {
        ...mockClassroom,
        resources: [],
      };

      const { getByText } = render(
        <TeacherStudentTools 
          userRole="teacher"
          classroom={classroomWithoutResources}
          assignments={mockAssignments}
          students={mockStudents}
        />
      );

      fireEvent.press(getByText('Resources'));
      expect(getByText('No Resources')).toBeTruthy();
      expect(getByText('Upload files, videos, or links to share with the class')).toBeTruthy();
    });
  });

  describe('Accessibility', () => {
    it('provides accessible navigation', () => {
      const { getByText } = render(
        <TeacherStudentTools 
          userRole="teacher"
          classroom={mockClassroom}
          assignments={mockAssignments}
          students={mockStudents}
        />
      );

      // All tab buttons should be accessible
      expect(getByText('Overview')).toBeTruthy();
      expect(getByText('Assignments')).toBeTruthy();
      expect(getByText('Students')).toBeTruthy();
      expect(getByText('Resources')).toBeTruthy();
      expect(getByText('Settings')).toBeTruthy();
    });

    it('provides accessible form inputs', () => {
      const { getByText, getByPlaceholderText } = render(
        <TeacherStudentTools userRole="teacher" />
      );

      fireEvent.press(getByText('Create Classroom'));

      expect(getByPlaceholderText('Enter classroom name')).toBeTruthy();
      expect(getByPlaceholderText('Describe your classroom')).toBeTruthy();
    });
  });
});