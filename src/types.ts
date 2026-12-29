export type Language = 'ne' | 'en';

export type UserRole = 'user' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  photoURL?: string;
  createdAt?: string;
  phone?: string;
}

export interface Subject {
  id: string;
  nameNepali: string;
  nameEnglish: string;
  code?: string;
  order: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Topic {
  id: string;
  subjectId: string;
  nameNepali: string;
  nameEnglish: string;
  order: number;
  active: boolean;
  textContent?: string;
  imageUrl?: string; // Photo / Diagram for reading material
  imageCaption?: string; // Caption or description for photo
  fileUrl?: string;
  fileName?: string;
  fileSizeBytes?: number;
  materials?: StudyMaterial[];
  createdAt: string;
  updatedAt: string;
}

export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type CorrectOption = 'A' | 'B' | 'C' | 'D';

export interface PracticeSet {
  id: string;
  setNumber: number;
  titleNepali: string;
  titleEnglish: string;
  descriptionNepali?: string;
  descriptionEnglish?: string;
  targetQuestionCount: number; // exactly 50
  durationMinutes: number; // 45
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MCQQuestion {
  id: string;
  questionNepali: string;
  questionEnglish: string;
  optionA: { ne: string; en: string };
  optionB: { ne: string; en: string };
  optionC: { ne: string; en: string };
  optionD: { ne: string; en: string };
  correctAnswer: CorrectOption;
  explanationNepali: string;
  explanationEnglish: string;
  subjectId: string;
  topicId?: string;
  setId?: string; // Reference to PracticeSet (e.g. 'set-1')
  setOrder?: number; // Position inside the set (1 to 50)
  difficulty: DifficultyLevel;
  questionType?: 'mcq' | 'previous' | 'custom';
  source?: string;
  examName?: string;
  year?: string;
  imageUrl?: string;
  imageCaption?: string;
  category?: string;
  active: boolean;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PracticeType = 'daily' | 'custom' | 'wrong' | 'unattempted' | 'bookmark' | 'previous';

export interface PracticeSession {
  id: string;
  userId: string;
  practiceType: PracticeType;
  title: string;
  questionIds: string[];
  totalQuestions: number;
  durationMinutes: number;
  timeRemainingSeconds: number;
  answers: Record<string, CorrectOption>; // questionId -> selectedOption
  status: 'in_progress' | 'completed' | 'abandoned';
  currentQuestionIndex: number;
  startedAt: string;
  completedAt?: string;
  subjectId?: string;
  topicId?: string;
  setId?: string;
}

export interface PracticeResult {
  id: string;
  userId: string;
  sessionId: string;
  practiceType: PracticeType;
  setId?: string;
  setTitle?: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  unattemptedCount: number;
  negativePenalty?: number;
  score: number;
  percentage: number;
  accuracy: number;
  timeUsedSeconds: number;
  date: string;
  subjectId?: string;
  questionReviews: {
    questionId: string;
    questionNepali: string;
    questionEnglish: string;
    options: {
      A: { ne: string; en: string };
      B: { ne: string; en: string };
      C: { ne: string; en: string };
      D: { ne: string; en: string };
    };
    userAnswer?: CorrectOption;
    correctAnswer: CorrectOption;
    isCorrect: boolean;
    explanationNepali: string;
    explanationEnglish: string;
  }[];
}

export interface BookmarkItem {
  id: string;
  userId: string;
  questionId: string;
  question?: MCQQuestion;
  savedAt: string;
}

export interface StudyMaterial {
  id: string;
  titleNepali: string;
  titleEnglish: string;
  descriptionNepali: string;
  descriptionEnglish: string;
  subjectId: string;
  topicId?: string;
  fileUrl: string;
  fileName?: string;
  fileSizeBytes?: number;
  fileType: 'pdf' | 'image' | 'notes';
  textContent?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PreviousQuestionPaper {
  id: string;
  examTitleNepali: string;
  examTitleEnglish: string;
  year: string;
  level?: string;
  subjectId?: string;
  topicId?: string;
  descriptionNepali: string;
  descriptionEnglish: string;
  source?: string;
  fileUrl?: string;
  fileName?: string;
  fileSizeBytes?: number;
  active: boolean;
  questionCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Notice {
  id: string;
  titleNepali: string;
  titleEnglish: string;
  contentNepali: string;
  contentEnglish: string;
  date: string;
  published: boolean;
  priority?: 'high' | 'normal' | 'low';
  linkUrl?: string;
  isImportant?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface QuestionReport {
  id: string;
  questionId: string;
  questionNepali?: string;
  questionSnippet?: string;
  userId?: string;
  userEmail?: string;
  reason: 'wrong_answer' | 'typo' | 'duplicate' | 'incorrect_explanation' | 'ambiguous' | 'wrong_explanation' | 'other';
  comment?: string;
  details?: string;
  status: 'pending' | 'reviewed' | 'fixed' | 'rejected';
  createdAt: string;
  updatedAt?: string;
}

export interface UserFeedback {
  id: string;
  userId?: string;
  name?: string;
  userName?: string;
  email?: string;
  userEmail?: string;
  subject?: string;
  type: 'feedback' | 'suggestion' | 'bug' | 'question_error' | 'content_request' | 'general';
  message: string;
  status: 'new' | 'in_review' | 'reviewed' | 'resolved' | 'archived';
  createdAt: string;
}

export interface AdminLog {
  id: string;
  adminId: string;
  adminEmail: string;
  action: string;
  targetType: 'question' | 'subject' | 'topic' | 'material' | 'paper' | 'notice' | 'user' | 'import' | 'backup' | 'settings' | 'set';
  details?: string;
  createdAt: string;
}

export interface AdminSettings {
  siteNameNepali: string;
  siteNameEnglish: string;
  taglineNepali: string;
  taglineEnglish: string;
  defaultLanguage: Language;
  dailyPracticeQuestionCount: number; // default 50
  dailyPracticeDurationMinutes: number; // default 45
  negativeMarkingPercentage: number; // default 20 (20% penalty per wrong question)
  bannerNoticeNepali?: string;
  bannerNoticeEnglish?: string;
  bannerActive: boolean;
  maintenanceMode: boolean;
}

export interface UserAnalytics {
  totalSessions: number;
  totalQuestionsAttempted: number;
  totalCorrect: number;
  totalWrong: number;
  accuracy: number;
  currentStreak: number;
  bestStreak: number;
  subjectAccuracy: { subjectId: string; subjectName: string; correct: number; total: number; accuracy: number }[];
}
