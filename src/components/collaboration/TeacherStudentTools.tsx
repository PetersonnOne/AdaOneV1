import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Alert,
  Dimensions,
  Switch,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

interface TeacherStudentToolsProps {
  userRole: 'teacher' | 'student';
  classroom?: Classroom;
  assignments?: Assignment[];
  students?: Student[];
  onCreateClassroom?: (config: ClassroomConfig) => void;
  onJoinClassroom?: (accessCode: string) => void;
  onCreateAssignment?: (assignment: AssignmentConfig) => void;
  onSubmitAssignment?: (assignmentId: string, submission: AssignmentSubmission) => void;
  onUpdateClassroomSettings?: (settings: Partial<ClassroomSettings>) => void;
}

interface Classroom {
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
  isActive: boolean;
}

interface ClassroomConfig {
  name: string;
  description: string;
  subject: string;
  gradeLevel: string;
  maxStudents: number;
  allowLateSubmissions: boolean;
  autoGrading: boolean;
  collaborationEnabled: boolean;
  aiAssistanceLevel: 'none' | 'basic' | 'advanced';
}

interface ClassroomSettings {
  allowStudentChat: boolean;
  allowFileSharing: boolean;
  allowScreenSharing: boolean;
  requireApprovalForSubmissions: boolean;
  enableRealTimeCollaboration: boolean;
  aiAssistanceEnabled: boolean;
  privacyMode: 'open' | 'restricted' | 'private';
  sessionRecording: boolean;
}

interface Student {
  id: string;
  name: string;
  email?: string;
  joinedAt: Date;
  status: 'active' | 'inactive' | 'pending';
  progress: StudentProgress;
  permissions: StudentPermissions;
}

interface StudentProgress {
  assignmentsCompleted: number;
  totalAssignments: number;
  averageScore: number;
  lastActivity: Date;
  streakDays: number;
  badges: string[];
}

interface StudentPermissions {
  canSubmitAssignments: boolean;
  canAccessResources: boolean;
  canParticipateInChat: boolean;
  canShareFiles: boolean;
  canUseAIAssistance: boolean;
}

interface Assignment {
  id: string;
  title: string;
  description: string;
  type: 'chat_template' | 'experience_ai' | 'collaboration' | 'quiz' | 'project';
  dueDate?: Date;
  resources: AssignmentResource[];
  submissions: AssignmentSubmission[];
  gradingCriteria?: GradingCriteria;
  maxScore: number;
  isPublished: boolean;
  allowLateSubmission: boolean;
  collaborationAllowed: boolean;
}

interface AssignmentConfig {
  title: string;
  description: string;
  type: Assignment['type'];
  dueDate?: Date;
  maxScore: number;
  instructions: string;
  resources: string[];
  allowLateSubmission: boolean;
  collaborationAllowed: boolean;
  aiAssistanceLevel: 'none' | 'basic' | 'advanced';
}

interface AssignmentResource {
  id: string;
  name: string;
  type: 'document' | 'video' | 'audio' | 'link' | 'template';
  url?: string;
  content?: string;
  size?: number;
}

interface AssignmentSubmission {
  id: string;
  studentId: string;
  assignmentId: string;
  content: string;
  attachments: string[];
  submittedAt: Date;
  status: 'draft' | 'submitted' | 'graded' | 'returned';
  score?: number;
  feedback?: string;
  isLate: boolean;
}

interface GradingCriteria {
  criteria: GradingCriterion[];
  totalPoints: number;
  passingScore: number;
  autoGrading: boolean;
}

interface GradingCriterion {
  name: string;
  description: string;
  points: number;
  weight: number;
}

interface ClassroomResource {
  id: string;
  name: string;
  type: 'document' | 'video' | 'audio' | 'link' | 'template';
  url?: string;
  content?: string;
  uploadedBy: string;
  uploadedAt: Date;
  tags: string[];
  isPublic: boolean;
}

const { width, height } = Dimensions.get('window');

export const TeacherStudentTools: React.FC<TeacherStudentToolsProps> = ({
  userRole,
  classroom,
  assignments = [],
  students = [],
  onCreateClassroom,
  onJoinClassroom,
  onCreateAssignment,
  onSubmitAssignment,
  onUpdateClassroomSettings,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'assignments' | 'students' | 'resources' | 'settings'>('overview');
  const [showCreateClassroomModal, setShowCreateClassroomModal] = useState(false);
  const [showJoinClassroomModal, setShowJoinClassroomModal] = useState(false);
  const [showCreateAssignmentModal, setShowCreateAssignmentModal] = useState(false);
  const [accessCode, setAccessCode] = useState('');
  const [classroomConfig, setClassroomConfig] = useState<ClassroomConfig>({
    name: '',
    description: '',
    subject: '',
    gradeLevel: '',
    maxStudents: 30,
    allowLateSubmissions: true,
    autoGrading: false,
    collaborationEnabled: true,
    aiAssistanceLevel: 'basic',
  });
  const [assignmentConfig, setAssignmentConfig] = useState<AssignmentConfig>({
    title: '',
    description: '',
    type: 'chat_template',
    maxScore: 100,
    instructions: '',
    resources: [],
    allowLateSubmission: true,
    collaborationAllowed: false,
    aiAssistanceLevel: 'basic',
  });

  const handleCreateClassroom = () => {
    if (!classroomConfig.name.trim()) {
      Alert.alert('Error', 'Please enter a classroom name');
      return;
    }

    onCreateClassroom?.(classroomConfig);
    setShowCreateClassroomModal(false);
    setClassroomConfig({
      name: '',
      description: '',
      subject: '',
      gradeLevel: '',
      maxStudents: 30,
      allowLateSubmissions: true,
      autoGrading: false,
      collaborationEnabled: true,
      aiAssistanceLevel: 'basic',
    });
  };

  const handleJoinClassroom = () => {
    if (!accessCode.trim()) {
      Alert.alert('Error', 'Please enter an access code');
      return;
    }

    onJoinClassroom?.(accessCode);
    setShowJoinClassroomModal(false);
    setAccessCode('');
  };

  const handleCreateAssignment = () => {
    if (!assignmentConfig.title.trim()) {
      Alert.alert('Error', 'Please enter an assignment title');
      return;
    }

    onCreateAssignment?.(assignmentConfig);
    setShowCreateAssignmentModal(false);
    setAssignmentConfig({
      title: '',
      description: '',
      type: 'chat_template',
      maxScore: 100,
      instructions: '',
      resources: [],
      allowLateSubmission: true,
      collaborationAllowed: false,
      aiAssistanceLevel: 'basic',
    });
  };

  const handleSettingsUpdate = (key: keyof ClassroomSettings, value: any) => {
    if (classroom && onUpdateClassroomSettings) {
      onUpdateClassroomSettings({ [key]: value });
    }
  };

  const renderTabButton = (
    tab: typeof activeTab,
    icon: string,
    label: string,
    count?: number
  ) => (
    <TouchableOpacity
      key={tab}
      style={[styles.tabButton, activeTab === tab && styles.activeTabButton]}
      onPress={() => setActiveTab(tab)}
    >
      <Icon
        name={icon}
        size={20}
        color={activeTab === tab ? '#007AFF' : '#666'}
      />
      <Text style={[styles.tabLabel, activeTab === tab && styles.activeTabLabel]}>
        {label}
      </Text>
      {count !== undefined && count > 0 && (
        <View style={styles.tabBadge}>
          <Text style={styles.tabBadgeText}>{count}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const renderOverviewTab = () => (
    <ScrollView style={styles.tabContent}>
      {!classroom ? (
        <View style={styles.noClassroomContainer}>
          <Icon name="school" size={64} color="#CCC" />
          <Text style={styles.noClassroomTitle}>
            {userRole === 'teacher' ? 'No Classroom Created' : 'Not Joined to Any Classroom'}
          </Text>
          <Text style={styles.noClassroomSubtitle}>
            {userRole === 'teacher' 
              ? 'Create a classroom to start teaching with AI assistance'
              : 'Join a classroom using an access code from your teacher'
            }
          </Text>
          
          {userRole === 'teacher' ? (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => setShowCreateClassroomModal(true)}
            >
              <Icon name="add" size={20} color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>Create Classroom</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => setShowJoinClassroomModal(true)}
            >
              <Icon name="login" size={20} color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>Join Classroom</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <View style={styles.classroomOverview}>
          <View style={styles.classroomHeader}>
            <View style={styles.classroomInfo}>
              <Text style={styles.classroomName}>{classroom.name}</Text>
              <Text style={styles.classroomDescription}>{classroom.description}</Text>
              <View style={styles.classroomMeta}>
                <View style={styles.metaItem}>
                  <Icon name="people" size={16} color="#666" />
                  <Text style={styles.metaText}>{classroom.students.length} students</Text>
                </View>
                <View style={styles.metaItem}>
                  <Icon name="assignment" size={16} color="#666" />
                  <Text style={styles.metaText}>{classroom.assignments.length} assignments</Text>
                </View>
                {userRole === 'teacher' && (
                  <View style={styles.metaItem}>
                    <Icon name="vpn-key" size={16} color="#666" />
                    <Text style={styles.metaText}>Code: {classroom.accessCode}</Text>
                  </View>
                )}
              </View>
            </View>
            <View style={styles.classroomActions}>
              <TouchableOpacity style={styles.actionButton}>
                <Icon name="share" size={20} color="#007AFF" />
              </TouchableOpacity>
              {userRole === 'teacher' && (
                <TouchableOpacity style={styles.actionButton}>
                  <Icon name="settings" size={20} color="#007AFF" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          <View style={styles.quickStats}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{assignments.length}</Text>
              <Text style={styles.statLabel}>Assignments</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{students.length}</Text>
              <Text style={styles.statLabel}>Students</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>
                {assignments.filter(a => a.submissions.length > 0).length}
              </Text>
              <Text style={styles.statLabel}>Submissions</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>
                {Math.round(
                  students.reduce((sum, s) => sum + s.progress.averageScore, 0) / 
                  Math.max(students.length, 1)
                )}%
              </Text>
              <Text style={styles.statLabel}>Avg Score</Text>
            </View>
          </View>

          <View style={styles.recentActivity}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <View style={styles.activityList}>
              {assignments.slice(0, 3).map((assignment) => (
                <View key={assignment.id} style={styles.activityItem}>
                  <Icon name="assignment" size={20} color="#007AFF" />
                  <View style={styles.activityContent}>
                    <Text style={styles.activityTitle}>{assignment.title}</Text>
                    <Text style={styles.activitySubtitle}>
                      {assignment.submissions.length} submissions
                    </Text>
                  </View>
                  <Text style={styles.activityTime}>
                    {assignment.dueDate ? new Date(assignment.dueDate).toLocaleDateString() : 'No due date'}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {userRole === 'teacher' ? 'Teacher Tools' : 'Student Portal'}
        </Text>
        <Text style={styles.subtitle}>
          {classroom ? classroom.name : 'No classroom selected'}
        </Text>
      </View>

      <View style={styles.tabBar}>
        {renderTabButton('overview', 'dashboard', 'Overview')}
        {renderTabButton('assignments', 'assignment', 'Assignments', assignments.length)}
        {userRole === 'teacher' && renderTabButton('students', 'people', 'Students', students.length)}
        {renderTabButton('resources', 'folder', 'Resources')}
        {renderTabButton('settings', 'settings', 'Settings')}
      </View>

      <View style={styles.content}>
        {activeTab === 'overview' && renderOverviewTab()}
      </View>

      {/* Create Classroom Modal */}
      <Modal
        visible={showCreateClassroomModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCreateClassroomModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create Classroom</Text>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowCreateClassroomModal(false)}
              >
                <Icon name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalBody}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Classroom Name *</Text>
                <TextInput
                  style={styles.textInput}
                  value={classroomConfig.name}
                  onChangeText={(text) => setClassroomConfig(prev => ({ ...prev, name: text }))}
                  placeholder="Enter classroom name"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Description</Text>
                <TextInput
                  style={[styles.textInput, styles.textArea]}
                  value={classroomConfig.description}
                  onChangeText={(text) => setClassroomConfig(prev => ({ ...prev, description: text }))}
                  placeholder="Describe your classroom"
                  multiline
                  numberOfLines={3}
                />
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setShowCreateClassroomModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.createButton}
                onPress={handleCreateClassroom}
              >
                <Text style={styles.createButtonText}>Create Classroom</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Join Classroom Modal */}
      <Modal
        visible={showJoinClassroomModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowJoinClassroomModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Join Classroom</Text>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowJoinClassroomModal(false)}
              >
                <Icon name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.modalBody}>
              <Text style={styles.joinInstructions}>
                Enter the access code provided by your teacher to join the classroom.
              </Text>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Access Code</Text>
                <TextInput
                  style={[styles.textInput, styles.accessCodeInput]}
                  value={accessCode}
                  onChangeText={setAccessCode}
                  placeholder="Enter 6-digit code"
                  maxLength={6}
                  autoCapitalize="characters"
                />
              </View>
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setShowJoinClassroomModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.joinButton}
                onPress={handleJoinClassroom}
              >
                <Text style={styles.joinButtonText}>Join Classroom</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#666666',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
    paddingHorizontal: 10,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    position: 'relative',
  },
  activeTabButton: {
    borderBottomColor: '#007AFF',
  },
  tabLabel: {
    fontSize: 14,
    color: '#666666',
    marginLeft: 6,
    fontWeight: '500',
  },
  activeTabLabel: {
    color: '#007AFF',
    fontWeight: '600',
  },
  tabBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBadgeText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  tabContent: {
    flex: 1,
    padding: 16,
  },
  noClassroomContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  noClassroomTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#666666',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  noClassroomSubtitle: {
    fontSize: 16,
    color: '#999999',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
    paddingHorizontal: 40,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  classroomOverview: {
    flex: 1,
  },
  classroomHeader: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  classroomInfo: {
    flex: 1,
  },
  classroomName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  classroomDescription: {
    fontSize: 16,
    color: '#666666',
    marginBottom: 12,
    lineHeight: 22,
  },
  classroomMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
    marginBottom: 4,
  },
  metaText: {
    fontSize: 14,
    color: '#666666',
    marginLeft: 4,
  },
  classroomActions: {
    flexDirection: 'row',
  },
  actionButton: {
    padding: 8,
    marginLeft: 8,
  },
  quickStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 4,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
  },
  recentActivity: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 16,
  },
  activityList: {
    flex: 1,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  activityContent: {
    flex: 1,
    marginLeft: 12,
  },
  activityTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1A1A1A',
    marginBottom: 2,
  },
  activitySubtitle: {
    fontSize: 14,
    color: '#666666',
  },
  activityTime: {
    fontSize: 12,
    color: '#999999',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#666666',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F8FF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  addButtonText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
    marginLeft: 6,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: height * 0.8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  modalCloseButton: {
    padding: 4,
  },
  modalBody: {
    flex: 1,
    padding: 20,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  inputGroup: {
    marginBottom: 16,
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
  accessCodeInput: {
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: 4,
  },
  joinInstructions: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginRight: 8,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666666',
  },
  createButton: {
    flex: 1,
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginLeft: 8,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  joinButton: {
    flex: 1,
    backgroundColor: '#34C759',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginLeft: 8,
  },
  joinButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default TeacherStudentTools;