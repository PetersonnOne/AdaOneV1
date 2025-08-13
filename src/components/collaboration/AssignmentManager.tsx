import React, { useState } from 'react';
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
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

interface AssignmentManagerProps {
  userRole: 'teacher' | 'student';
  classroomId: string;
  assignments?: Assignment[];
  onCreateAssignment?: (assignment: AssignmentConfig) => void;
  onUpdateAssignment?: (assignmentId: string, updates: Partial<Assignment>) => void;
  onDeleteAssignment?: (assignmentId: string) => void;
  onSubmitAssignment?: (assignmentId: string, submission: SubmissionData) => void;
  onGradeSubmission?: (submissionId: string, grade: GradeData) => void;
}

interface Assignment {
  id: string;
  classroomId: string;
  title: string;
  description: string;
  instructions: string;
  type: 'chat_template' | 'experience_ai' | 'collaboration' | 'quiz' | 'project';
  createdAt: Date;
  updatedAt: Date;
  dueDate?: Date;
  submissions: AssignmentSubmission[];
  maxScore: number;
  isPublished: boolean;
  allowLateSubmission: boolean;
  collaborationAllowed: boolean;
  aiAssistanceLevel: 'none' | 'basic' | 'advanced';
  estimatedDuration: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

interface AssignmentConfig {
  title: string;
  description: string;
  instructions: string;
  type: Assignment['type'];
  dueDate?: Date;
  maxScore: number;
  allowLateSubmission: boolean;
  collaborationAllowed: boolean;
  aiAssistanceLevel: Assignment['aiAssistanceLevel'];
  estimatedDuration: number;
  difficulty: Assignment['difficulty'];
}

interface AssignmentSubmission {
  id: string;
  studentId: string;
  studentName: string;
  assignmentId: string;
  content: string;
  submittedAt: Date;
  status: 'draft' | 'submitted' | 'graded' | 'returned';
  score?: number;
  feedback?: string;
  isLate: boolean;
  timeSpent: number;
}

interface SubmissionData {
  content: string;
  timeSpent: number;
  aiAssistanceUsed: boolean;
}

interface GradeData {
  score: number;
  feedback: string;
}

const { width } = Dimensions.get('window');

export const AssignmentManager: React.FC<AssignmentManagerProps> = ({
  userRole,
  classroomId,
  assignments = [],
  onCreateAssignment,
  onUpdateAssignment,
  onDeleteAssignment,
  onSubmitAssignment,
  onGradeSubmission,
}) => {
  const [activeView, setActiveView] = useState<'list' | 'create' | 'edit'>('list');
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [filterType, setFilterType] = useState<'all' | Assignment['type']>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [assignmentForm, setAssignmentForm] = useState<AssignmentConfig>({
    title: '',
    description: '',
    instructions: '',
    type: 'chat_template',
    maxScore: 100,
    allowLateSubmission: true,
    collaborationAllowed: false,
    aiAssistanceLevel: 'basic',
    estimatedDuration: 30,
    difficulty: 'intermediate',
  });

  const resetForm = () => {
    setAssignmentForm({
      title: '',
      description: '',
      instructions: '',
      type: 'chat_template',
      maxScore: 100,
      allowLateSubmission: true,
      collaborationAllowed: false,
      aiAssistanceLevel: 'basic',
      estimatedDuration: 30,
      difficulty: 'intermediate',
    });
  };

  const filteredAssignments = () => {
    return assignments.filter(assignment => {
      if (filterType !== 'all' && assignment.type !== filterType) return false;
      if (searchQuery && !assignment.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !assignment.description.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  };

  const handleCreateAssignment = () => {
    if (!assignmentForm.title.trim()) {
      Alert.alert('Error', 'Please enter an assignment title');
      return;
    }

    if (!assignmentForm.description.trim()) {
      Alert.alert('Error', 'Please enter an assignment description');
      return;
    }

    onCreateAssignment?.(assignmentForm);
    resetForm();
    setActiveView('list');
  };

  const handleUpdateAssignment = () => {
    if (!selectedAssignment) return;

    onUpdateAssignment?.(selectedAssignment.id, assignmentForm);
    resetForm();
    setSelectedAssignment(null);
    setActiveView('list');
  };

  const handleDeleteAssignment = (assignment: Assignment) => {
    Alert.alert(
      'Delete Assignment',
      `Are you sure you want to delete "${assignment.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDeleteAssignment?.(assignment.id),
        },
      ]
    );
  };

  const editAssignment = (assignment: Assignment) => {
    setSelectedAssignment(assignment);
    setAssignmentForm({
      title: assignment.title,
      description: assignment.description,
      instructions: assignment.instructions,
      type: assignment.type,
      dueDate: assignment.dueDate,
      maxScore: assignment.maxScore,
      allowLateSubmission: assignment.allowLateSubmission,
      collaborationAllowed: assignment.collaborationAllowed,
      aiAssistanceLevel: assignment.aiAssistanceLevel,
      estimatedDuration: assignment.estimatedDuration,
      difficulty: assignment.difficulty,
    });
    setActiveView('edit');
  };

  const renderAssignmentCard = ({ item: assignment }: { item: Assignment }) => {
    const isOverdue = assignment.dueDate && assignment.dueDate < new Date();
    const submissionCount = assignment.submissions.length;
    const gradedCount = assignment.submissions.filter(s => s.status === 'graded').length;
    const mySubmission = userRole === 'student' ? 
      assignment.submissions.find(s => s.studentId === 'current-student') : null;

    return (
      <View style={styles.assignmentCard}>
        <View style={styles.assignmentHeader}>
          <View style={styles.assignmentTitleSection}>
            <Text style={styles.assignmentTitle}>{assignment.title}</Text>
            <View style={styles.assignmentMeta}>
              <View style={styles.assignmentType}>
                <Text style={styles.assignmentTypeText}>
                  {assignment.type.replace('_', ' ').toUpperCase()}
                </Text>
              </View>
              <View style={styles.assignmentDifficulty}>
                <Text style={styles.assignmentDifficultyText}>
                  {assignment.difficulty.toUpperCase()}
                </Text>
              </View>
              {isOverdue && (
                <View style={styles.overdueTag}>
                  <Text style={styles.overdueText}>OVERDUE</Text>
                </View>
              )}
            </View>
          </View>
          <View style={styles.assignmentScore}>
            <Text style={styles.scoreText}>{assignment.maxScore} pts</Text>
          </View>
        </View>

        <Text style={styles.assignmentDescription} numberOfLines={2}>
          {assignment.description}
        </Text>

        <View style={styles.assignmentDetails}>
          <View style={styles.assignmentInfo}>
            {assignment.dueDate && (
              <View style={styles.infoItem}>
                <Icon name="schedule" size={16} color="#666" />
                <Text style={styles.infoText}>
                  Due: {assignment.dueDate.toLocaleDateString()}
                </Text>
              </View>
            )}
            <View style={styles.infoItem}>
              <Icon name="access-time" size={16} color="#666" />
              <Text style={styles.infoText}>
                {assignment.estimatedDuration} min
              </Text>
            </View>
            {assignment.collaborationAllowed && (
              <View style={styles.infoItem}>
                <Icon name="group" size={16} color="#666" />
                <Text style={styles.infoText}>Collaboration</Text>
              </View>
            )}
          </View>

          <View style={styles.assignmentStats}>
            {userRole === 'teacher' ? (
              <>
                <Text style={styles.statText}>
                  {submissionCount} submissions
                </Text>
                <Text style={styles.statText}>
                  {gradedCount} graded
                </Text>
              </>
            ) : (
              mySubmission && (
                <View style={styles.submissionStatus}>
                  <Icon 
                    name={
                      mySubmission.status === 'graded' ? 'check-circle' :
                      mySubmission.status === 'submitted' ? 'schedule' :
                      'edit'
                    } 
                    size={16} 
                    color={
                      mySubmission.status === 'graded' ? '#4CAF50' :
                      mySubmission.status === 'submitted' ? '#FF9500' :
                      '#666'
                    } 
                  />
                  <Text style={styles.statusText}>
                    {mySubmission.status.toUpperCase()}
                  </Text>
                  {mySubmission.score !== undefined && (
                    <Text style={styles.scoreText}>
                      {mySubmission.score}/{assignment.maxScore}
                    </Text>
                  )}
                </View>
              )
            )}
          </View>
        </View>

        <View style={styles.assignmentActions}>
          {userRole === 'teacher' ? (
            <>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => editAssignment(assignment)}
              >
                <Icon name="edit" size={16} color="#007AFF" />
                <Text style={styles.actionButtonText}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => handleDeleteAssignment(assignment)}
              >
                <Icon name="delete" size={16} color="#F44336" />
                <Text style={[styles.actionButtonText, { color: '#F44336' }]}>Delete</Text>
              </TouchableOpacity>
              {submissionCount > 0 && (
                <TouchableOpacity style={styles.actionButton}>
                  <Icon name="grade" size={16} color="#4CAF50" />
                  <Text style={[styles.actionButtonText, { color: '#4CAF50' }]}>Grade</Text>
                </TouchableOpacity>
              )}
            </>
          ) : (
            <TouchableOpacity
              style={[
                styles.submitButton,
                mySubmission && styles.resubmitButton,
              ]}
            >
              <Icon 
                name={mySubmission ? "refresh" : "assignment"} 
                size={16} 
                color="#FFFFFF" 
              />
              <Text style={styles.submitButtonText}>
                {mySubmission ? 'Resubmit' : 'Start Assignment'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  const renderListView = () => (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Assignment Manager</Text>
        <Text style={styles.subtitle}>
          {assignments.length} assignments in classroom
        </Text>
      </View>

      <View style={styles.filtersSection}>
        <View style={styles.searchContainer}>
          <Icon name="search" size={20} color="#666" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search assignments..."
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
            style={[styles.filterChip, filterType === 'chat_template' && styles.activeFilterChip]}
            onPress={() => setFilterType('chat_template')}
          >
            <Text style={[styles.filterChipText, filterType === 'chat_template' && styles.activeFilterChipText]}>
              Chat
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, filterType === 'experience_ai' && styles.activeFilterChip]}
            onPress={() => setFilterType('experience_ai')}
          >
            <Text style={[styles.filterChipText, filterType === 'experience_ai' && styles.activeFilterChipText]}>
              ExperienceAI
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <FlatList
        data={filteredAssignments()}
        renderItem={renderAssignmentCard}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.assignmentsList}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Icon name="assignment" size={64} color="#CCC" />
            <Text style={styles.emptyStateTitle}>No Assignments</Text>
            <Text style={styles.emptyStateSubtitle}>
              {userRole === 'teacher' 
                ? 'Create your first assignment to get started'
                : 'No assignments have been posted yet'
              }
            </Text>
          </View>
        }
      />

      {userRole === 'teacher' && (
        <TouchableOpacity
          style={styles.createButton}
          onPress={() => setActiveView('create')}
        >
          <Icon name="add" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      )}
    </View>
  );

  const renderCreateEditView = () => (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            resetForm();
            setSelectedAssignment(null);
            setActiveView('list');
          }}
        >
          <Icon name="arrow-back" size={24} color="#007AFF" />
        </TouchableOpacity>
        <Text style={styles.title}>
          {activeView === 'create' ? 'Create Assignment' : 'Edit Assignment'}
        </Text>
        <TouchableOpacity
          style={styles.saveButton}
          onPress={activeView === 'create' ? handleCreateAssignment : handleUpdateAssignment}
        >
          <Text style={styles.saveButtonText}>Save</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.formContainer}>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Title *</Text>
          <TextInput
            style={styles.textInput}
            value={assignmentForm.title}
            onChangeText={(text) => setAssignmentForm(prev => ({ ...prev, title: text }))}
            placeholder="Enter assignment title"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Description *</Text>
          <TextInput
            style={[styles.textInput, styles.textArea]}
            value={assignmentForm.description}
            onChangeText={(text) => setAssignmentForm(prev => ({ ...prev, description: text }))}
            placeholder="Describe the assignment"
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Instructions</Text>
          <TextInput
            style={[styles.textInput, styles.textArea]}
            value={assignmentForm.instructions}
            onChangeText={(text) => setAssignmentForm(prev => ({ ...prev, instructions: text }))}
            placeholder="Detailed instructions for students"
            multiline
            numberOfLines={4}
          />
        </View>

        <View style={styles.inputRow}>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Max Score</Text>
            <TextInput
              style={styles.textInput}
              value={assignmentForm.maxScore.toString()}
              onChangeText={(text) => setAssignmentForm(prev => ({ 
                ...prev, 
                maxScore: parseInt(text) || 100 
              }))}
              placeholder="100"
              keyboardType="numeric"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Duration (min)</Text>
            <TextInput
              style={styles.textInput}
              value={assignmentForm.estimatedDuration.toString()}
              onChangeText={(text) => setAssignmentForm(prev => ({ 
                ...prev, 
                estimatedDuration: parseInt(text) || 30 
              }))}
              placeholder="30"
              keyboardType="numeric"
            />
          </View>
        </View>

        <View style={styles.switchGroup}>
          <View style={styles.switchItem}>
            <Text style={styles.switchLabel}>Allow Late Submission</Text>
            <Switch
              value={assignmentForm.allowLateSubmission}
              onValueChange={(value) => setAssignmentForm(prev => ({ 
                ...prev, 
                allowLateSubmission: value 
              }))}
            />
          </View>

          <View style={styles.switchItem}>
            <Text style={styles.switchLabel}>Allow Collaboration</Text>
            <Switch
              value={assignmentForm.collaborationAllowed}
              onValueChange={(value) => setAssignmentForm(prev => ({ 
                ...prev, 
                collaborationAllowed: value 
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
      {(activeView === 'create' || activeView === 'edit') && renderCreateEditView()}
    </>
  );
};

const styles = StyleSheet.create({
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
  assignmentsList: {
    padding: 16,
  },
  assignmentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  assignmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  assignmentTitleSection: {
    flex: 1,
  },
  assignmentTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  assignmentMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  assignmentType: {
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 8,
    marginBottom: 4,
  },
  assignmentTypeText: {
    fontSize: 10,
    color: '#1976D2',
    fontWeight: '600',
  },
  assignmentDifficulty: {
    backgroundColor: '#FFF3E0',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 8,
    marginBottom: 4,
  },
  assignmentDifficultyText: {
    fontSize: 10,
    color: '#F57C00',
    fontWeight: '600',
  },
  overdueTag: {
    backgroundColor: '#FFEBEE',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 8,
    marginBottom: 4,
  },
  overdueText: {
    fontSize: 10,
    color: '#D32F2F',
    fontWeight: '600',
  },
  assignmentScore: {
    alignItems: 'flex-end',
  },
  scoreText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
  },
  assignmentDescription: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 20,
    marginBottom: 12,
  },
  assignmentDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 16,
  },
  assignmentInfo: {
    flex: 1,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  infoText: {
    fontSize: 12,
    color: '#666666',
    marginLeft: 6,
  },
  assignmentStats: {
    alignItems: 'flex-end',
  },
  statText: {
    fontSize: 12,
    color: '#666666',
    marginBottom: 2,
  },
  submissionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    fontSize: 12,
    color: '#666666',
    marginLeft: 4,
    marginRight: 8,
  },
  assignmentActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
  },
  actionButtonText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
    marginLeft: 4,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flex: 1,
    justifyContent: 'center',
  },
  resubmitButton: {
    backgroundColor: '#FF9500',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  createButton: {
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
    height: 100,
    textAlignVertical: 'top',
  },
  inputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  switchGroup: {
    marginTop: 20,
  },
  switchItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  switchLabel: {
    fontSize: 16,
    color: '#1A1A1A',
    flex: 1,
  },
});

export default AssignmentManager;