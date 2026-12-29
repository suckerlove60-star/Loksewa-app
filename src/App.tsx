import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { AuthModal } from './components/AuthModal';
import { HomeView } from './components/HomeView';
import { ExamView } from './components/ExamView';
import { ResultReviewView } from './components/ResultReviewView';
import { CustomPracticeView } from './components/CustomPracticeView';
import { SubjectsView } from './components/SubjectsView';
import { BookmarksView } from './components/BookmarksView';
import { MaterialsView } from './components/MaterialsView';
import { PreviousPapersView } from './components/PreviousPapersView';
import { NoticesView } from './components/NoticesView';
import { UserDashboardView } from './components/UserDashboardView';
import { AdminPanelView } from './components/AdminPanelView';
import { DailyPracticeSetsView } from './components/DailyPracticeSetsView';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { UserFeedbackModal } from './components/UserFeedbackModal';

import { 
  Subject, Topic, MCQQuestion, StudyMaterial, 
  PreviousQuestionPaper, Notice, AdminSettings, PracticeResult, PracticeSession, PracticeSet 
} from './types';
import { 
  getSubjects, getTopics, getQuestions, getStudyMaterials, 
  getPreviousPapers, getNotices, getSettings, getPracticeSets, getActiveSessionFromStorage, clearActiveSessionFromStorage,
  loadLocal, getLocalQuestionsSync 
} from './services/storageService';
import { 
  SEED_SUBJECTS, SEED_TOPICS, SEED_QUESTIONS, SEED_MATERIALS, 
  SEED_PREVIOUS_PAPERS, SEED_NOTICES, INITIAL_SETTINGS 
} from './data/seedData';
import { useLanguage } from './context/LanguageContext';
import { useAuth } from './context/AuthContext';

export default function App() {
  const { language, t } = useLanguage();
  const { user } = useAuth();

  // Navigation state
  const [currentView, setCurrentView] = useState<string>('home');
  // Open authentication modal by default if logged out so Firebase login/register can be tested immediately
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(() => {
    try {
      return !localStorage.getItem('agri_user_profile');
    } catch {
      return true;
    }
  });
  const [searchModalOpen, setSearchModalOpen] = useState<boolean>(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState<boolean>(false);

  // App data state - initialized synchronously so active questions are immediately available on frame 1
  const [subjects, setSubjects] = useState<Subject[]>(() => loadLocal('subjects', SEED_SUBJECTS));
  const [topics, setTopics] = useState<Topic[]>(() => loadLocal('topics', SEED_TOPICS));
  const [questions, setQuestions] = useState<MCQQuestion[]>(() => getLocalQuestionsSync());
  const [materials, setMaterials] = useState<StudyMaterial[]>(() => loadLocal('materials', SEED_MATERIALS));
  const [papers, setPapers] = useState<PreviousQuestionPaper[]>(() => loadLocal('papers', SEED_PREVIOUS_PAPERS));
  const [notices, setNotices] = useState<Notice[]>(() => loadLocal('notices', SEED_NOTICES));
  const [settings, setSettings] = useState<AdminSettings>(() => loadLocal('settings', INITIAL_SETTINGS));
  const [practiceSets, setPracticeSets] = useState<PracticeSet[]>(() => loadLocal('practiceSets', []));

  // Active exam / result state
  const [activeExamData, setActiveExamData] = useState<{
    questions: MCQQuestion[];
    title: string;
    duration: number;
    practiceType: any;
    savedSession?: PracticeSession | null;
    subjectId?: string;
    topicId?: string;
  } | null>(null);

  const [lastResult, setLastResult] = useState<PracticeResult | null>(null);
  const [activeSessionInStorage, setActiveSessionInStorage] = useState<boolean>(() => !!getActiveSessionFromStorage());
  
  // Navigation states for 3-level Study by Subjects (Level 1: Subjects -> Level 2: Topics -> Level 3: Reading Material)
  const [navSubjectId, setNavSubjectId] = useState<string | null>(null);
  const [navTopicId, setNavTopicId] = useState<string | null>(null);

  // Load all data asynchronously and update without blocking initial render
  const refreshAllData = async () => {
    try {
      const results = await Promise.allSettled([
        getSubjects(),
        getTopics(),
        getQuestions(),
        getStudyMaterials(),
        getPreviousPapers(),
        getNotices(),
        getSettings(),
        getPracticeSets()
      ]);

      if (results[0].status === 'fulfilled') setSubjects(results[0].value);
      if (results[1].status === 'fulfilled') setTopics(results[1].value);
      if (results[2].status === 'fulfilled') setQuestions(results[2].value);
      if (results[3].status === 'fulfilled') setMaterials(results[3].value);
      if (results[4].status === 'fulfilled') setPapers(results[4].value);
      if (results[5].status === 'fulfilled') setNotices(results[5].value);
      if (results[6].status === 'fulfilled') setSettings(results[6].value);
      if (results[7].status === 'fulfilled') setPracticeSets(results[7].value);

      const saved = getActiveSessionFromStorage();
      setActiveSessionInStorage(!!saved);
    } catch (e) {
      console.warn('Initial data load warning:', e);
    }
  };

  useEffect(() => {
    refreshAllData();
  }, []);

  // Handler to start Daily Practice (supports both specific Set and random 50 questions, strictly 50 unique questions, 45 minutes)
  const handleStartDailyPractice = (targetSetId?: string) => {
    // Deduplicate active questions by ID to guarantee 100% uniqueness
    const activeMap = new Map<string, MCQQuestion>();
    for (const q of questions) {
      if (q.active && !activeMap.has(q.id)) {
        activeMap.set(q.id, q);
      }
    }
    const uniqueActive = Array.from(activeMap.values());
    
    // Check if resuming active session (only if not starting a specific set explicitly)
    if (!targetSetId) {
      const existing = getActiveSessionFromStorage();
      if (existing && existing.status === 'in_progress') {
        const sessionQuestions = existing.questionIds
          .map(id => uniqueActive.find(q => q.id === id) || questions.find(q => q.id === id))
          .filter((q): q is MCQQuestion => !!q);

        if (sessionQuestions.length === 50) {
          setActiveExamData({
            questions: sessionQuestions,
            title: language === 'ne' ? 'दैनिक ५० प्रश्न मोडल अभ्यास' : 'Daily 50 Questions Model Exam',
            duration: existing.durationMinutes,
            practiceType: 'daily',
            savedSession: existing
          });
          setCurrentView('exam');
          return;
        }
      }
    }

    if (uniqueActive.length < 50) {
      alert(language === 'ne' 
        ? `दैनिक अभ्यासका लागि कम्तीमा ५० सक्रिय प्रश्न आवश्यक छन्। हाल ${uniqueActive.length} वटा मात्र उपलब्ध छन्।`
        : `At least 50 active questions are required for daily practice. Only ${uniqueActive.length} available.`);
      return;
    }

    let finalQuestions: MCQQuestion[] = [];
    let examTitle = language === 'ne' ? 'दैनिक ५० प्रश्न मोडल अभ्यास' : 'Daily 50 Questions Model Exam';

    if (targetSetId) {
      const targetSet = practiceSets.find(s => s.id === targetSetId);
      if (targetSet) {
        examTitle = language === 'ne' 
          ? `दैनिक अभ्यास: सेट ${targetSet.setNumber} (${targetSet.titleNepali})` 
          : `Daily Practice: Set ${targetSet.setNumber} (${targetSet.titleEnglish})`;
      }

      // Filter questions belonging to this specific set
      const setQuestions = uniqueActive.filter(q => q.setId === targetSetId);
      // Sort in designated order
      setQuestions.sort((a, b) => (a.setOrder || 999) - (b.setOrder || 999));

      if (setQuestions.length >= 50) {
        finalQuestions = setQuestions.slice(0, 50);
      } else {
        // If set has fewer than 50 questions, pad from the general active question pool
        // to guarantee the candidate always receives exactly 50 MCQs
        const setQuestionIds = new Set(setQuestions.map(q => q.id));
        const remainingPool = uniqueActive.filter(q => !setQuestionIds.has(q.id));
        
        // Shuffle remaining
        for (let i = remainingPool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [remainingPool[i], remainingPool[j]] = [remainingPool[j], remainingPool[i]];
        }

        finalQuestions = [
          ...setQuestions,
          ...remainingPool.slice(0, 50 - setQuestions.length)
        ];
      }
    } else {
      // Modern Fisher-Yates shuffle to pick exactly 50 unique questions with no repetition
      const pool = [...uniqueActive];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      finalQuestions = pool.slice(0, 50);
    }

    setActiveExamData({
      questions: finalQuestions,
      title: examTitle,
      duration: 45, // 45 minutes countdown
      practiceType: 'daily'
    });
    setCurrentView('exam');
  };

  const handleStartCustomExam = (filteredQuestions: MCQQuestion[], title: string, duration: number) => {
    setActiveExamData({
      questions: filteredQuestions,
      title,
      duration,
      practiceType: 'custom'
    });
    setCurrentView('exam');
  };

  const handleExamFinish = (res: PracticeResult) => {
    clearActiveSessionFromStorage();
    setActiveSessionInStorage(false);
    setLastResult(res);
    setCurrentView('result');
  };

  const handleExamExit = () => {
    setActiveExamData(null);
    setCurrentView('home');
  };

  const handleSelectSearchResult = (type: string, id: string) => {
    setSearchModalOpen(false);
    if (type === 'subject') {
      setNavSubjectId(id);
      setNavTopicId(null);
      setCurrentView('subjects');
    } else if (type === 'topic') {
      const top = topics.find(t => t.id === id);
      if (top) {
        setNavSubjectId(top.subjectId);
        setNavTopicId(top.id);
      }
      setCurrentView('subjects');
    }
    else if (type === 'material') setCurrentView('materials');
    else if (type === 'paper') setCurrentView('previous');
    else if (type === 'notice') setCurrentView('notices');
    else if (type === 'question') {
      const q = questions.find(item => item.id === id);
      if (q) {
        setActiveExamData({
          questions: [q],
          title: 'खोज गरिएको प्रश्न (Searched Question)',
          duration: 5,
          practiceType: 'custom'
        });
        setCurrentView('exam');
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7F2] flex flex-col selection:bg-[#4A7C44] selection:text-white font-sans text-[#2C3E2D]">
      
      {/* Top Application Header */}
      {currentView !== 'exam' && (
        <Header 
          onNavigate={(v) => {
            if (v === 'subjects') {
              setNavSubjectId(null);
              setNavTopicId(null);
            }
            if (v === 'daily') {
              setCurrentView('daily-sets');
            } else {
              setCurrentView(v);
            }
          }} 
          activeView={currentView === 'daily-sets' ? 'daily' : currentView}
          onOpenAuth={() => setAuthModalOpen(true)}
          onOpenSearch={() => setSearchModalOpen(true)}
          onOpenFeedback={() => setFeedbackModalOpen(true)}
        />
      )}

      {/* Main Viewport Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-4 sm:pt-6">
        
        {/* VIEW: HOME */}
        {currentView === 'home' && (
          <HomeView
            onNavigate={(v, extra) => {
              if (v === 'daily' || v === 'daily-sets') {
                setCurrentView('daily-sets');
              } else if (v === 'custom' && extra?.selectedSubjectId) {
                // navigate to custom practice with pre-selected subject
                setCurrentView('custom');
              } else if (v === 'subjects') {
                setNavSubjectId(extra?.selectedSubjectId || null);
                setNavTopicId(null);
                setCurrentView('subjects');
              } else {
                setCurrentView(v);
              }
            }}
            subjects={subjects}
            questions={questions}
            notices={notices}
            materials={materials}
            practiceSets={practiceSets}
            onOpenAuth={() => setAuthModalOpen(true)}
            hasActiveSession={activeSessionInStorage}
          />
        )}

        {/* VIEW: DAILY PRACTICE SETS SELECTION */}
        {currentView === 'daily-sets' && (
          <DailyPracticeSetsView
            sets={practiceSets}
            questions={questions}
            onStartSetPractice={(setId) => handleStartDailyPractice(setId)}
            onStartRandomPractice={() => handleStartDailyPractice()}
            onBack={() => setCurrentView('home')}
            onOpenAdminSets={() => setCurrentView('admin')}
          />
        )}

        {/* VIEW: EXAM SCREEN */}
        {currentView === 'exam' && activeExamData && (
          <ExamView
            questions={activeExamData.questions}
            practiceType={activeExamData.practiceType}
            title={activeExamData.title}
            durationMinutes={activeExamData.duration}
            negativeMarkingPercentage={settings.negativeMarkingPercentage ?? 20}
            onFinish={handleExamFinish}
            onExit={handleExamExit}
            savedSession={activeExamData.savedSession}
          />
        )}

        {/* VIEW: RESULT & REVIEW */}
        {currentView === 'result' && lastResult && (
          <ResultReviewView
            result={lastResult}
            onRetake={() => {
              const qs = lastResult.questionReviews
                .map(r => questions.find(q => q.id === r.questionId))
                .filter((q): q is MCQQuestion => !!q);
              setActiveExamData({
                questions: qs,
                title: 'पुनः अभ्यास (Retake Exam)',
                duration: 45,
                practiceType: 'custom'
              });
              setCurrentView('exam');
            }}
            onPracticeWrong={(wrongQs) => {
              setActiveExamData({
                questions: wrongQs,
                title: 'गलत भएका प्रश्नहरू अभ्यास',
                duration: Math.max(5, Math.round(wrongQs.length * 0.9)),
                practiceType: 'wrong'
              });
              setCurrentView('exam');
            }}
            onPracticeUnattempted={(unQs) => {
              setActiveExamData({
                questions: unQs,
                title: 'छोडेका प्रश्नहरू अभ्यास',
                duration: Math.max(5, Math.round(unQs.length * 0.9)),
                practiceType: 'unattempted'
              });
              setCurrentView('exam');
            }}
            onHome={() => setCurrentView('home')}
            allQuestions={questions}
          />
        )}

        {/* VIEW: CUSTOM PRACTICE */}
        {currentView === 'custom' && (
          <CustomPracticeView
            subjects={subjects}
            topics={topics}
            questions={questions}
            onStartCustomExam={handleStartCustomExam}
            onBack={() => setCurrentView('home')}
          />
        )}

        {/* VIEW: DYNAMIC SUBJECTS & TOPICS (3-LEVEL NAVIGATION: Subject -> Topic -> Reading Material) */}
        {currentView === 'subjects' && (
          <SubjectsView
            subjects={subjects}
            topics={topics}
            questions={questions}
            materials={materials}
            initialSubjectId={navSubjectId}
            initialTopicId={navTopicId}
            onSelectTopic={(subId, topId) => {
              const matching = questions.filter(q => {
                if (!q.active) return false;
                if (topId) return q.topicId === topId;
                return q.subjectId === subId;
              });

              if (matching.length === 0) {
                alert(language === 'ne' ? 'यस शीर्षकमा हाल कुनै सक्रिय प्रश्नहरू उपलब्ध छैनन्।' : 'No active questions available for this topic yet.');
                return;
              }

              const subj = subjects.find(s => s.id === subId);
              const top = topics.find(t => t.id === topId);
              let title = '';
              if (language === 'ne') {
                title = top ? `${top.nameNepali} अभ्यास` : `${subj?.nameNepali || 'विषय'} अभ्यास`;
              } else {
                title = top ? `${top.nameEnglish} Practice` : `${subj?.nameEnglish || 'Subject'} Practice`;
              }
              handleStartCustomExam(matching, title, Math.max(5, Math.round(matching.length * 0.9)));
            }}
            onBack={() => {
              setNavSubjectId(null);
              setNavTopicId(null);
              setCurrentView('home');
            }}
          />
        )}

        {/* VIEW: BOOKMARKS */}
        {currentView === 'bookmarks' && (
          <BookmarksView
            questions={questions}
            onStartBookmarkExam={(bmQs) => {
              setActiveExamData({
                questions: bmQs,
                title: 'सुरक्षित प्रश्नहरू अभ्यास (Bookmarks Practice)',
                duration: Math.max(5, Math.round(bmQs.length * 0.9)),
                practiceType: 'bookmark'
              });
              setCurrentView('exam');
            }}
            onBack={() => setCurrentView('home')}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}

        {/* VIEW: STUDY MATERIALS */}
        {currentView === 'materials' && (
          <MaterialsView
            materials={materials}
            subjects={subjects}
            onBack={() => setCurrentView('home')}
          />
        )}

        {/* VIEW: PAST PAPERS */}
        {currentView === 'previous' && (
          <PreviousPapersView
            papers={papers}
            questions={questions}
            onStartExam={(qs, title, dur) => {
              setActiveExamData({
                questions: qs,
                title,
                duration: dur,
                practiceType: 'previous'
              });
              setCurrentView('exam');
            }}
            onBack={() => setCurrentView('home')}
          />
        )}

        {/* VIEW: NOTICES */}
        {currentView === 'notices' && (
          <NoticesView
            notices={notices}
            onBack={() => setCurrentView('home')}
          />
        )}

        {/* VIEW: USER DASHBOARD */}
        {currentView === 'dashboard' && (
          <UserDashboardView
            subjects={subjects}
            onOpenResult={(r) => {
              setLastResult(r);
              setCurrentView('result');
            }}
            onBack={() => setCurrentView('home')}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}

        {/* VIEW: MOBILE ADMIN PANEL */}
        {currentView === 'admin' && settings && (
          <AdminPanelView
            subjects={subjects}
            topics={topics}
            questions={questions}
            materials={materials}
            papers={papers}
            notices={notices}
            settings={settings}
            practiceSets={practiceSets}
            onRefreshData={refreshAllData}
            onBack={() => setCurrentView('home')}
          />
        )}

      </main>

      {/* Mobile Bottom Navigation (Hidden in Exam Mode for focus) */}
      {currentView !== 'exam' && (
        <BottomNav
          activeTab={currentView === 'daily-sets' ? 'daily' : currentView}
          onSelectTab={(tabId) => {
            if (tabId === 'daily') {
              setCurrentView('daily-sets');
            } else {
              if (tabId === 'subjects') {
                setNavSubjectId(null);
                setNavTopicId(null);
              }
              setCurrentView(tabId);
            }
          }}
        />
      )}

      {/* Global Authentication Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />

      {/* Global Quick Search Modal */}
      <GlobalSearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        onSelectResult={handleSelectSearchResult}
        subjects={subjects}
        topics={topics}
        questions={questions}
        materials={materials}
        papers={papers}
        notices={notices}
      />

      {/* Global User Feedback / Bug Report Modal */}
      <UserFeedbackModal
        isOpen={feedbackModalOpen}
        onClose={() => setFeedbackModalOpen(false)}
      />

    </div>
  );
}
