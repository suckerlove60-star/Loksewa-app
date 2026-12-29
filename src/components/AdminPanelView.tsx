import React, { useState } from 'react';
import { 
  Shield, Plus, Edit, Trash2, Save, X, Upload, 
  Settings as SettingsIcon, Users, BookOpen, Layers, 
  HelpCircle, FileText, Bell, Check, ArrowLeft, AlertCircle, FileUp,
  Copy, ArrowUp, ArrowDown, Database, ClipboardList, AlertTriangle, MessageSquare, RotateCcw,
  ChevronDown, ChevronUp, Camera, ArrowRight, Image as ImageIcon
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { 
  Subject, Topic, MCQQuestion, StudyMaterial, 
  PreviousQuestionPaper, Notice, AdminSettings, CorrectOption,
  PracticeSet 
} from '../types';
import { 
  saveSubject, deleteSubject, saveTopic, deleteTopic, 
  saveQuestion, deleteQuestion, saveQuestionsBatch,
  saveStudyMaterial, deleteStudyMaterial, savePreviousPaper, 
  deletePreviousPaper, saveNotice, deleteNotice, saveSettings,
  toggleQuestionActive, syncSeedQuestionsToFirestore,
  deleteAllDemoQuestions, restoreDemoQuestions,
  deleteAllQuestions, deleteQuestionsBySubject,
  reorderSubjects, reorderTopics, deleteFileFromFirebaseStorage
} from '../services/storageService';
import { PdfUploadZone } from './admin/PdfUploadZone';
import { ImageUploadZone } from './common/ImageUploadZone';
import { TopicEditorModal } from './admin/TopicEditorModal';
import { AdminReportsTab } from './admin/AdminReportsTab';
import { AdminFeedbackTab } from './admin/AdminFeedbackTab';
import { AdminUsersTab } from './admin/AdminUsersTab';
import { AdminBackupTab } from './admin/AdminBackupTab';
import { AdminLogsTab } from './admin/AdminLogsTab';
import { AdminSetsTab } from './admin/AdminSetsTab';
import { PhotoQuestionImporter } from './admin/PhotoQuestionImporter';

interface AdminPanelViewProps {
  subjects: Subject[];
  topics: Topic[];
  questions: MCQQuestion[];
  materials: StudyMaterial[];
  papers: PreviousQuestionPaper[];
  notices: Notice[];
  settings: AdminSettings;
  practiceSets: PracticeSet[];
  onRefreshData: () => void;
  onBack: () => void;
}

type AdminTab = 
  | 'overview' 
  | 'sets'
  | 'photo-import'
  | 'subjects' 
  | 'topics' 
  | 'questions' 
  | 'import' 
  | 'materials' 
  | 'previous' 
  | 'notices' 
  | 'reports'
  | 'feedback'
  | 'users'
  | 'backup'
  | 'logs'
  | 'settings';

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  subjects,
  topics,
  questions,
  materials,
  papers,
  notices,
  settings,
  practiceSets,
  onRefreshData,
  onBack
}) => {
  const { language, t } = useLanguage();
  const { user, isAdmin } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto p-8 text-center bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4 my-8 animate-in fade-in">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600">
          <Shield className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            {language === 'ne' ? 'प्रशासकीय पहुँच निषेध (Access Denied)' : 'Admin Access Denied'}
          </h2>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            {language === 'ne' 
              ? 'यो पृष्ठ केवल अधिकृत व्यवस्थापक (aashishmandal02567@gmail.com) का लागि मात्र सुरक्षित छ। कृपया व्यवस्थापक खाताबाट लगइन गर्नुहोस्।' 
              : 'This section is strictly restricted to authorized administrators (aashishmandal02567@gmail.com). Please log in with the admin account.'}
          </p>
        </div>
        <button
          onClick={onBack}
          className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs transition-colors"
        >
          {language === 'ne' ? 'गृहपृष्ठमा फर्कनुहोस् (Return Home)' : 'Return Home'}
        </button>
      </div>
    );
  }

  // Modal / Form states
  const [editingSubject, setEditingSubject] = useState<Partial<Subject> | null>(null);
  const [editingTopic, setEditingTopic] = useState<Partial<Topic> | null>(null);
  const [expandedSubjectId, setExpandedSubjectId] = useState<string | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<Partial<MCQQuestion> | null>(null);
  const [editingMaterial, setEditingMaterial] = useState<Partial<StudyMaterial> | null>(null);
  const [editingPaper, setEditingPaper] = useState<Partial<PreviousQuestionPaper> | null>(null);
  const [editingNotice, setEditingNotice] = useState<Partial<Notice> | null>(null);

  // Bulk import state
  const [importText, setImportText] = useState('');
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importValidRows, setImportValidRows] = useState<MCQQuestion[]>([]);
  const [importSuccessMsg, setImportSuccessMsg] = useState<string | null>(null);
  const [importTargetSetId, setImportTargetSetId] = useState<string>('');

  // Filter state for questions & topics
  const [topicSubjFilter, setTopicSubjFilter] = useState('all');
  const [qSearch, setQSearch] = useState('');
  const [qSubjFilter, setQSubjFilter] = useState('all');
  const [qTopicFilter, setQTopicFilter] = useState('all');
  const [qSetFilter, setQSetFilter] = useState('all');
  const [qActiveFilter, setQActiveFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [qTypeFilter, setQTypeFilter] = useState<'all' | 'demo' | 'live'>('all');
  const [qDiffFilter, setQDiffFilter] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [qFormatFilter, setQFormatFilter] = useState<'all' | 'mcq' | 'previous' | 'custom'>('all');
  const [qPageLimit, setQPageLimit] = useState<number>(50);

  // Sync state
  const [syncingSeed, setSyncingSeed] = useState(false);
  const [syncSeedMsg, setSyncSeedMsg] = useState<string | null>(null);

  const handleToggleQuestionActive = async (id: string) => {
    await toggleQuestionActive(id);
    onRefreshData();
  };

  const handleToggleSubjectActive = async (s: Subject) => {
    const updated: Subject = { ...s, active: !s.active, updatedAt: new Date().toISOString() };
    await saveSubject(updated);
    onRefreshData();
  };

  const handleToggleTopicActive = async (t: Topic) => {
    const updated: Topic = { ...t, active: !t.active, updatedAt: new Date().toISOString() };
    await saveTopic(updated);
    onRefreshData();
  };

  const handleSyncSeedQuestions = async () => {
    setSyncingSeed(true);
    setSyncSeedMsg(null);
    try {
      const res = await syncSeedQuestionsToFirestore();
      setSyncSeedMsg(`५२ वटा नमूना प्रश्नहरू सफलतापूर्वक प्रमाणीकरण तथा सिंक गरियो! (${res.synced} questions ready in database)`);
      onRefreshData();
    } catch (err: any) {
      setSyncSeedMsg('सिंक गर्दा त्रुटि: ' + (err?.message || 'unknown error'));
    } finally {
      setSyncingSeed(false);
    }
  };

  const handleDeleteAllDemo = async () => {
    if (confirm('के तपाईं सबै नमूना (DEMO) प्रश्नहरू मेटाउन निश्चित हुनुहुन्छ? आधिकारिक रूपमा थपिएका प्रश्नहरू सुरक्षित रहनेछन्।')) {
      const res = await deleteAllDemoQuestions();
      setSyncSeedMsg(`${res.deleted} वटा नमूना प्रश्नहरू सफलतापूर्वक मेटाइयो।`);
      onRefreshData();
    }
  };

  const handleRestoreDemo = async () => {
    if (confirm('के तपाईं पूर्वनिर्धारित ५२ नमूना (DEMO) प्रश्नहरू पुनःस्थापना गर्न चाहनुहुन्छ?')) {
      const count = await restoreDemoQuestions();
      setSyncSeedMsg(`${count} वटा नमूना प्रश्नहरू सफलतापूर्वक पुनःस्थापना गरियो।`);
      onRefreshData();
    }
  };

  const handleMoveSubject = async (index: number, direction: 'up' | 'down') => {
    const newIdx = direction === 'up' ? index - 1 : index + 1;
    if (newIdx < 0 || newIdx >= subjects.length) return;
    const reordered = [...subjects];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(newIdx, 0, moved);
    await reorderSubjects(reordered.map(s => s.id));
    onRefreshData();
  };

  const handleMoveTopic = async (topicList: Topic[], index: number, direction: 'up' | 'down') => {
    const newIdx = direction === 'up' ? index - 1 : index + 1;
    if (newIdx < 0 || newIdx >= topicList.length) return;
    const reordered = [...topicList];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(newIdx, 0, moved);
    await reorderTopics(reordered.map(t => t.id));
    onRefreshData();
  };

  // Guard: if not admin
  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto p-8 text-center bg-white rounded-3xl border border-slate-200 shadow-sm space-y-3 my-8">
        <Shield className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900">प्रशासक अनुमति आवश्यक</h2>
        <p className="text-xs text-slate-500">
          तपाईंको खातामा प्रशासक अधिकार छैन। कृपया अधिकृत प्रशासक खाताबाट लगइन गर्नुहोस्।
        </p>
        <button onClick={onBack} className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold">
          गृहपृष्ठ फर्कनुहोस्
        </button>
      </div>
    );
  }

  // ------------------ SUBJECT HANDLERS ------------------
  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSubject?.nameNepali) return;

    const sub: Subject = {
      id: editingSubject.id || `sub_${Date.now()}`,
      nameNepali: editingSubject.nameNepali,
      nameEnglish: editingSubject.nameEnglish || editingSubject.nameNepali,
      code: editingSubject.code || '',
      order: Number(editingSubject.order) || subjects.length + 1,
      active: editingSubject.active !== undefined ? editingSubject.active : true,
      createdAt: editingSubject.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await saveSubject(sub);
    setEditingSubject(null);
    onRefreshData();
  };

  const handleDeleteSubject = async (id: string) => {
    if (confirm(t.confirmDelete)) {
      await deleteSubject(id);
      onRefreshData();
    }
  };

  // ------------------ TOPIC HANDLERS ------------------
  const handleSaveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTopic?.nameNepali || !editingTopic?.subjectId) return;

    const top: Topic = {
      id: editingTopic.id || `top_${Date.now()}`,
      subjectId: editingTopic.subjectId,
      nameNepali: editingTopic.nameNepali,
      nameEnglish: editingTopic.nameEnglish || editingTopic.nameNepali,
      order: Number(editingTopic.order) || topics.length + 1,
      active: editingTopic.active !== undefined ? editingTopic.active : true,
      textContent: editingTopic.textContent || '',
      fileUrl: editingTopic.fileUrl || '',
      fileName: editingTopic.fileName || '',
      fileSizeBytes: editingTopic.fileSizeBytes,
      createdAt: editingTopic.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await saveTopic(top);
    setEditingTopic(null);
    onRefreshData();
  };

  const handleDeleteTopic = async (id: string) => {
    if (confirm(t.confirmDelete)) {
      await deleteTopic(id);
      onRefreshData();
    }
  };

  // ------------------ QUESTION HANDLERS ------------------
  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion?.questionNepali || !editingQuestion?.subjectId || !editingQuestion?.correctAnswer) return;

    // Duplicate ID check if user manually specified an ID
    const newId = editingQuestion.id?.trim() || `q_${Date.now()}`;
    const isNew = !questions.some(q => q.id === editingQuestion.id);
    if (isNew && questions.some(q => q.id === newId)) {
      alert('यो प्रश्न ID पहिले नै अवस्थित छ। कृपया नयाँ वा फरक ID प्रयोग गर्नुहोस्।');
      return;
    }

    const q: MCQQuestion = {
      id: newId,
      questionNepali: editingQuestion.questionNepali,
      questionEnglish: editingQuestion.questionEnglish || editingQuestion.questionNepali,
      optionA: editingQuestion.optionA || { ne: '', en: '' },
      optionB: editingQuestion.optionB || { ne: '', en: '' },
      optionC: editingQuestion.optionC || { ne: '', en: '' },
      optionD: editingQuestion.optionD || { ne: '', en: '' },
      correctAnswer: editingQuestion.correctAnswer as CorrectOption,
      explanationNepali: editingQuestion.explanationNepali || '',
      explanationEnglish: editingQuestion.explanationEnglish || '',
      subjectId: editingQuestion.subjectId,
      topicId: editingQuestion.topicId || '',
      difficulty: editingQuestion.difficulty || 'medium',
      questionType: editingQuestion.questionType || 'mcq',
      examName: editingQuestion.examName || '',
      imageUrl: editingQuestion.imageUrl || '',
      imageCaption: editingQuestion.imageCaption || '',
      source: editingQuestion.source || '',
      year: editingQuestion.year || '',
      active: editingQuestion.active !== undefined ? editingQuestion.active : true,
      setId: editingQuestion.setId || undefined,
      setOrder: editingQuestion.setOrder ? Number(editingQuestion.setOrder) : undefined,
      isDemo: false, // User authored questions are never fake demo
      createdAt: editingQuestion.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await saveQuestion(q);
    setEditingQuestion(null);
    onRefreshData();
  };

  const handleDeleteQuestion = async (id: string) => {
    if (confirm(t.confirmDelete)) {
      await deleteQuestion(id);
      onRefreshData();
    }
  };

  const handleDeleteAllQuestions = async () => {
    if (window.confirm('के तपाईं प्रश्न बैंकका सबै प्रश्नहरू मेटाउन चाहनुहुन्छ? यो कार्य फिर्ता गर्न सकिँदैन।')) {
      await deleteAllQuestions();
      onRefreshData();
      setSyncSeedMsg('सबै प्रश्नहरू सफलतापूर्वक मेटाइयो।');
    }
  };

  const handleDeleteSubjectQuestions = async (subId: string, subName: string) => {
    if (window.confirm(`के तपाईं "${subName}" विषयका सबै प्रश्नहरू मेटाउन चाहनुहुन्छ?`)) {
      await deleteQuestionsBySubject(subId);
      onRefreshData();
      setSyncSeedMsg(`"${subName}" विषयका सबै प्रश्नहरू मेटाइयो।`);
    }
  };

  // ------------------ STUDY MATERIAL HANDLERS ------------------
  const handleSaveMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMaterial?.titleNepali || !editingMaterial?.subjectId) return;

    const mat: StudyMaterial = {
      id: editingMaterial.id || `mat_${Date.now()}`,
      titleNepali: editingMaterial.titleNepali,
      titleEnglish: editingMaterial.titleEnglish || editingMaterial.titleNepali,
      descriptionNepali: editingMaterial.descriptionNepali || '',
      descriptionEnglish: editingMaterial.descriptionEnglish || '',
      subjectId: editingMaterial.subjectId,
      topicId: editingMaterial.topicId || '',
      fileUrl: editingMaterial.fileUrl || '',
      fileName: editingMaterial.fileName || '',
      fileSizeBytes: editingMaterial.fileSizeBytes,
      fileType: editingMaterial.fileType || (editingMaterial.fileUrl ? 'pdf' : 'notes'),
      textContent: editingMaterial.textContent || '',
      active: editingMaterial.active !== undefined ? editingMaterial.active : true,
      createdAt: editingMaterial.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await saveStudyMaterial(mat);
    setEditingMaterial(null);
    onRefreshData();
  };

  const handleDeleteMaterial = async (id: string) => {
    if (confirm(t.confirmDelete)) {
      const target = materials.find(m => m.id === id);
      if (target?.fileUrl) {
        await deleteFileFromFirebaseStorage(target.fileUrl).catch(() => {});
      }
      await deleteStudyMaterial(id);
      onRefreshData();
    }
  };

  // ------------------ PREVIOUS QUESTION PAPERS HANDLERS ------------------
  const handleSavePaper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPaper?.examTitleNepali || !editingPaper?.year) return;

    const p: PreviousQuestionPaper = {
      id: editingPaper.id || `paper_${Date.now()}`,
      examTitleNepali: editingPaper.examTitleNepali,
      examTitleEnglish: editingPaper.examTitleEnglish || editingPaper.examTitleNepali,
      year: editingPaper.year,
      subjectId: editingPaper.subjectId || '',
      descriptionNepali: editingPaper.descriptionNepali || '',
      descriptionEnglish: editingPaper.descriptionEnglish || '',
      fileUrl: editingPaper.fileUrl || '',
      fileName: editingPaper.fileName || '',
      fileSizeBytes: editingPaper.fileSizeBytes,
      questionCount: Number(editingPaper.questionCount) || 50,
      active: editingPaper.active !== undefined ? editingPaper.active : true,
      createdAt: editingPaper.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await savePreviousPaper(p);
    setEditingPaper(null);
    onRefreshData();
  };

  const handleDeletePaper = async (id: string) => {
    if (confirm(t.confirmDelete)) {
      const target = papers.find(p => p.id === id);
      if (target?.fileUrl) {
        await deleteFileFromFirebaseStorage(target.fileUrl).catch(() => {});
      }
      await deletePreviousPaper(id);
      onRefreshData();
    }
  };

  // ------------------ NOTICES HANDLERS ------------------
  const handleSaveNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNotice?.titleNepali) return;

    const not: Notice = {
      id: editingNotice.id || `not_${Date.now()}`,
      titleNepali: editingNotice.titleNepali,
      titleEnglish: editingNotice.titleEnglish || editingNotice.titleNepali,
      contentNepali: editingNotice.contentNepali || '',
      contentEnglish: editingNotice.contentEnglish || '',
      date: editingNotice.date || new Date().toISOString().split('T')[0],
      published: editingNotice.published !== undefined ? editingNotice.published : true,
      isImportant: editingNotice.isImportant || false,
      createdAt: editingNotice.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await saveNotice(not);
    setEditingNotice(null);
    onRefreshData();
  };

  const handleDeleteNotice = async (id: string) => {
    if (confirm(t.confirmDelete)) {
      await deleteNotice(id);
      onRefreshData();
    }
  };

  // ------------------ BULK IMPORT VALIDATION ------------------
  const handleParseImport = (content: string) => {
    setImportText(content);
    setImportErrors([]);
    setImportValidRows([]);
    setImportSuccessMsg(null);

    try {
      const existingIds = new Set(questions.map(q => q.id));
      const batchIds = new Set<string>();

      // Attempt JSON parse first
      if (content.trim().startsWith('[') || content.trim().startsWith('{')) {
        const parsed = JSON.parse(content);
        const array = Array.isArray(parsed) ? parsed : [parsed];
        const valid: MCQQuestion[] = [];
        const errors: string[] = [];

        array.forEach((row, i) => {
          const rowNum = i + 1;
          if (!row.questionNepali) {
            errors.push(`पंक्ति ${rowNum}: questionNepali फिल्ड आवश्यक छ।`);
            return;
          }
          if (!row.optionA?.ne || !row.optionB?.ne || !row.optionC?.ne || !row.optionD?.ne) {
            errors.push(`पंक्ति ${rowNum}: चारवटै विकल्पहरू (optionA..D) आवश्यक छन्।`);
            return;
          }
          if (!['A', 'B', 'C', 'D'].includes(row.correctAnswer)) {
            errors.push(`पंक्ति ${rowNum}: correctAnswer 'A', 'B', 'C' वा 'D' हुनुपर्छ।`);
            return;
          }

          let qId = row.id?.trim();
          if (qId) {
            if (existingIds.has(qId) || batchIds.has(qId)) {
              errors.push(`पंक्ति ${rowNum}: ID "${qId}" पहिले नै डेटाबेसमा अवस्थित छ वा दोहोरिएको छ (Duplicate ID)।`);
              return;
            }
            batchIds.add(qId);
          } else {
            qId = `q_imp_${Date.now()}_${i}`;
            batchIds.add(qId);
          }

          valid.push({
            id: qId,
            questionNepali: row.questionNepali,
            questionEnglish: row.questionEnglish || row.questionNepali,
            optionA: { ne: row.optionA.ne, en: row.optionA.en || row.optionA.ne },
            optionB: { ne: row.optionB.ne, en: row.optionB.en || row.optionB.ne },
            optionC: { ne: row.optionC.ne, en: row.optionC.en || row.optionC.ne },
            optionD: { ne: row.optionD.ne, en: row.optionD.en || row.optionD.ne },
            correctAnswer: row.correctAnswer,
            explanationNepali: row.explanationNepali || '',
            explanationEnglish: row.explanationEnglish || '',
            subjectId: row.subjectId || subjects[0]?.id || 'sub-agronomy',
            topicId: row.topicId || '',
            difficulty: row.difficulty || 'medium',
            questionType: row.questionType || 'mcq',
            examName: row.examName || '',
            imageUrl: row.imageUrl || '',
            source: row.source || '',
            year: row.year || '',
            active: true,
            isDemo: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
        });

        setImportValidRows(valid);
        setImportErrors(errors);
        return;
      }

      // Simple CSV line parser
      const lines = content.trim().split('\n');
      if (lines.length <= 1) {
        setImportErrors(['CSV फाइलमा कम्तिमा १ वटा डेटा पंक्ति हुनुपर्छ।']);
        return;
      }

      const valid: MCQQuestion[] = [];
      const errors: string[] = [];

      // Expected CSV header format:
      // questionNepali,optionA,optionB,optionC,optionD,correctAnswer,explanationNepali,subjectId
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const cols = line.split(',').map(s => s.trim().replace(/^"|"$/g, ''));

        if (cols.length < 6) {
          errors.push(`पंक्ति ${i + 1}: पर्याप्त स्तम्भहरू छैनन् (कम्तिमा ६ वटा आवश्यक)।`);
          continue;
        }

        const [qNe, opA, opB, opC, opD, corr, expNe, subId] = cols;
        const letter = corr?.toUpperCase() as CorrectOption;

        if (!['A', 'B', 'C', 'D'].includes(letter)) {
          errors.push(`पंक्ति ${i + 1}: सही उत्तर '${corr}' अमान्य छ (A, B, C, वा D हुनुपर्छ)`);
          continue;
        }

        const qId = `q_csv_${Date.now()}_${i}`;

        valid.push({
          id: qId,
          questionNepali: qNe,
          questionEnglish: qNe,
          optionA: { ne: opA, en: opA },
          optionB: { ne: opB, en: opB },
          optionC: { ne: opC, en: opC },
          optionD: { ne: opD, en: opD },
          correctAnswer: letter,
          explanationNepali: expNe || '',
          explanationEnglish: '',
          subjectId: subId || subjects[0]?.id || 'sub-agronomy',
          difficulty: 'medium',
          questionType: 'mcq',
          active: true,
          isDemo: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      }

      setImportValidRows(valid);
      setImportErrors(errors);
    } catch (err: any) {
      setImportErrors([`पार्सिङ त्रुटि: ${err.message}`]);
    }
  };

  const handleExecuteImport = async () => {
    if (importValidRows.length === 0) return;

    let rowsToImport = [...importValidRows];
    if (importTargetSetId) {
      const existingInSet = questions.filter(q => q.setId === importTargetSetId);
      let order = existingInSet.length;
      rowsToImport = rowsToImport.map(r => {
        order++;
        return {
          ...r,
          setId: importTargetSetId,
          setOrder: order
        };
      });
    }

    const { added, updated } = await saveQuestionsBatch(rowsToImport);
    setImportSuccessMsg(`सफलतापूर्वक ${added} वटा नयाँ प्रश्न थपियो र ${updated} वटा अद्यावधिक गरियो।${importTargetSetId ? ' (चयन गरिएको सेटमा तोकियो)' : ''}`);
    setImportValidRows([]);
    setImportText('');
    setImportTargetSetId('');
    onRefreshData();
  };

  return (
    <div className="max-w-4xl mx-auto pb-16 space-y-5 animate-in fade-in duration-200">
      
      {/* Top Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={onBack}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900">
                {t.adminDashboard}
              </h1>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                Mobile Admin
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {t.adminSubtitle}
            </p>
          </div>
        </div>
      </div>

      {/* Horizontal Scrollable Tabs Bar for Mobile */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none border-b border-slate-200 text-xs font-bold">
        {[
          { id: 'overview', label: 'Dashboard' },
          { id: 'sets', label: language === 'ne' ? 'अभ्यास सेटहरू (५० MCQs)' : 'Practice Sets' },
          { id: 'photo-import', label: language === 'ne' ? 'फोटो स्क्यानर (OCR)' : 'Photo OCR' },
          { id: 'subjects', label: t.subjects },
          { id: 'topics', label: t.topics },
          { id: 'questions', label: t.questions },
          { id: 'import', label: 'Bulk Import' },
          { id: 'previous', label: 'Past Papers' },
          { id: 'materials', label: 'Materials' },
          { id: 'notices', label: 'Notices' },
          { id: 'reports', label: 'Reports' },
          { id: 'feedback', label: 'Feedback' },
          { id: 'users', label: 'Users' },
          { id: 'backup', label: 'Backup' },
          { id: 'logs', label: 'Logs' },
          { id: 'settings', label: t.settings },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as AdminTab)}
            className={`px-3 py-2 rounded-xl whitespace-nowrap transition-all ${
              activeTab === tab.id
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ------------------ TAB: OVERVIEW ------------------ */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
              <span className="text-xs text-slate-500 font-semibold">{t.activeQuestions}</span>
              <div className="text-2xl font-black text-emerald-800 mt-1">{questions.filter(q => q.active).length}</div>
            </div>
            <div 
              onClick={() => setActiveTab('sets')}
              className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs cursor-pointer hover:border-emerald-300 transition-colors"
            >
              <span className="text-xs text-slate-500 font-semibold">अभ्यास सेटहरू</span>
              <div className="text-2xl font-black text-emerald-800 mt-1">{practiceSets.length} वटा</div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
              <span className="text-xs text-slate-500 font-semibold">{t.totalSubjects}</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{subjects.length}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
              <span className="text-xs text-slate-500 font-semibold">{t.totalTopics}</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{topics.length}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
              <span className="text-xs text-slate-500 font-semibold">{t.totalMaterials}</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{materials.length}</div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900">द्रुत कार्यहरू (Quick Actions)</h3>
              <span className="text-xs text-slate-500">
                उपलब्ध सक्रिय प्रश्न: <strong className="text-emerald-700">{questions.filter(q => q.active).length}</strong>/50
              </span>
            </div>

            {syncSeedMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl text-xs flex items-center justify-between gap-2 animate-in fade-in">
                <span>{syncSeedMsg}</span>
                <button onClick={() => setSyncSeedMsg(null)} className="p-1 hover:bg-emerald-100 rounded-lg">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <button
                onClick={() => setActiveTab('sets')}
                className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-emerald-100 transition-colors cursor-pointer"
              >
                <Layers className="w-4 h-4 text-emerald-700" />
                <span>सेट व्यवस्थापन</span>
              </button>
              <button
                onClick={() => { setActiveTab('questions'); setEditingQuestion({ subjectId: subjects[0]?.id }); }}
                className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-slate-100 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>{t.addQuestion}</span>
              </button>
              <button
                onClick={() => setActiveTab('import')}
                className="p-3 rounded-2xl bg-teal-50 border border-teal-200 text-teal-900 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-teal-100 transition-colors"
              >
                <FileUp className="w-4 h-4" />
                <span>CSV आयात</span>
              </button>
              <button
                onClick={() => { setActiveTab('subjects'); setEditingSubject({}); }}
                className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-amber-100 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>{t.addSubject}</span>
              </button>
              <button
                onClick={handleSyncSeedQuestions}
                disabled={syncingSeed}
                className="p-3 rounded-2xl bg-sky-50 border border-sky-200 text-sky-900 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-sky-100 transition-colors disabled:opacity-50"
                title="५२ वटा नमूना प्रश्नहरू क्लाउड/लोकलमा सुनिश्चित गर्नुहोस्"
              >
                <Upload className="w-4 h-4" />
                <span>{syncingSeed ? 'सिंक हुँदैछ...' : '५२ प्रश्न सिंक'}</span>
              </button>
            </div>
          </div>

          {/* Demo Content Management Box */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <h3 className="font-bold text-sm text-slate-900">नमूना सामग्री व्यवस्थापन (Demo Content Controls)</h3>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                  आधिकारिक (Live): {questions.filter(q => !q.isDemo).length}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                  नमूना (Demo): {questions.filter(q => q.isDemo).length}
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              प्रशासकले आधिकारिक वास्तविक प्रश्नहरू प्रविष्ट गरिसकेपछि प्रणालीबाट सबै नमूना प्रश्नहरू एकैपटक हटाउन सक्नुहुन्छ।
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                onClick={handleDeleteAllDemo}
                className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                <span>सबै नमूना प्रश्नहरू मेटाउनुहोस् (Delete All Demo)</span>
              </button>
              <button
                onClick={handleRestoreDemo}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>नमूना प्रश्नहरू पुनःस्थापना (Restore Demo)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ------------------ TAB: SETS CRUD ------------------ */}
      {activeTab === 'sets' && (
        <AdminSetsTab
          sets={practiceSets}
          questions={questions}
          onRefreshData={onRefreshData}
          onOpenQuestionEditor={(q) => {
            setEditingQuestion({
              ...q,
              subjectId: q.subjectId || subjects[0]?.id,
              correctAnswer: q.correctAnswer || 'A',
              difficulty: q.difficulty || 'medium',
              active: true
            });
            setActiveTab('questions');
          }}
        />
      )}

      {/* ------------------ TAB: PHOTO QUESTION IMPORTER (OCR) ------------------ */}
      {activeTab === 'photo-import' && (
        <PhotoQuestionImporter
          subjects={subjects}
          topics={topics}
          practiceSets={practiceSets}
          existingQuestions={questions}
          onRefreshData={onRefreshData}
          onDone={() => setActiveTab('questions')}
        />
      )}

      {/* ------------------ TAB: SUBJECTS CRUD ------------------ */}
      {activeTab === 'subjects' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              विषय व्यवस्थापन ({subjects.length})
            </h2>
            <button
              onClick={() => setEditingSubject({ order: subjects.length + 1, active: true })}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.addSubject}</span>
            </button>
          </div>

          <div className="space-y-3">
            {subjects.map((sub, idx) => {
              const subTopics = topics.filter(t => t.subjectId === sub.id);
              const isExpanded = expandedSubjectId === sub.id;

              return (
                <div key={sub.id} className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden transition-all">
                  <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex flex-col gap-0.5">
                        <button
                          onClick={() => handleMoveSubject(idx, 'up')}
                          disabled={idx === 0}
                          className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-20"
                          title="माथि सार्नुहोस्"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleMoveSubject(idx, 'down')}
                          disabled={idx === subjects.length - 1}
                          className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-20"
                          title="तल सार्नुहोस्"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-slate-900">{sub.nameNepali}</span>
                          <button
                            type="button"
                            onClick={() => handleToggleSubjectActive(sub)}
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors cursor-pointer ${
                              sub.active 
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' 
                                : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                            }`}
                            title="सक्रिय / निष्क्रिय स्विच गर्नुहोस्"
                          >
                            {sub.active ? 'Active' : 'Inactive'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setExpandedSubjectId(isExpanded ? null : sub.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-0.5 rounded-full transition-colors"
                          >
                            <span>{subTopics.length} शीर्षकहरू (Topics)</span>
                            {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                          </button>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{sub.nameEnglish}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setEditingTopic({ subjectId: sub.id, order: subTopics.length + 1, active: true })}
                        className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors border border-emerald-200/60"
                        title="यस विषयभित्र नयाँ शीर्षक थप्नुहोस्"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>शीर्षक थप्नुहोस्</span>
                      </button>
                      <button
                        onClick={() => setEditingSubject(sub)}
                        className="p-2 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg"
                        title="विषय सम्पादन गर्नुहोस्"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteSubject(sub.id)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                        title="विषय मेटाउनुहोस्"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Nested Topics Accordion */}
                  {isExpanded && (
                    <div className="border-t border-slate-100 bg-slate-50/60 p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">
                          «{sub.nameNepali}» अन्तर्गतका शीर्षकहरू:
                        </span>
                        <button
                          onClick={() => setEditingTopic({ subjectId: sub.id, order: subTopics.length + 1, active: true })}
                          className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>नयाँ शीर्षक थप्नुहोस्</span>
                        </button>
                      </div>

                      {subTopics.length === 0 ? (
                        <div className="p-4 rounded-xl bg-white border border-dashed border-slate-200 text-center">
                          <p className="text-xs text-slate-500 mb-2">यस विषयमा हालसम्म कुनै शीर्षक थपिएको छैन।</p>
                          <button
                            onClick={() => setEditingTopic({ subjectId: sub.id, order: 1, active: true })}
                            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1 shadow-xs"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>पहिलो शीर्षक र अध्ययन सामग्री थप्नुहोस्</span>
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {subTopics.map(top => (
                            <div key={top.id} className="p-3 bg-white rounded-xl border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="font-bold text-xs text-slate-900">{top.nameNepali}</h4>
                                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                                    top.active ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                                  }`}>
                                    {top.active ? 'Active' : 'Inactive'}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-500">{top.nameEnglish}</p>

                                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                                  {top.textContent ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/60">
                                      📝 लिखित सामग्री ({top.textContent.length > 30 ? top.textContent.slice(0, 30) + '...' : top.textContent})
                                    </span>
                                  ) : null}
                                  {top.fileUrl ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-800 border border-rose-200/60">
                                      📄 PDF: {top.fileName || 'फाइल'}
                                    </span>
                                  ) : null}
                                  {!top.textContent && !top.fileUrl && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/60">
                                      ⚠️ सामग्री थप्न बाँकी
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  onClick={() => setEditingTopic(top)}
                                  className="px-2 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg flex items-center gap-1"
                                  title="शीर्षक तथा सामग्री सम्पादन गर्नुहोस्"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                  <span>सम्पादन</span>
                                </button>
                                <button
                                  onClick={() => handleDeleteTopic(top.id)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                                  title="शीर्षक मेटाउनुहोस्"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ------------------ TAB: TOPICS CRUD ------------------ */}
      {activeTab === 'topics' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                शीर्षक व्यवस्थापन ({topics.length})
              </h2>
              <p className="text-xs text-slate-500">
                विषय अन्तर्गत पाठ्यक्रमका मुख्य शीर्षकहरू, लिखित सामग्री तथा PDF हरू
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={topicSubjFilter}
                onChange={(e) => setTopicSubjFilter(e.target.value)}
                className="p-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-700"
              >
                <option value="all">सबै विषयहरू ({topics.length})</option>
                {subjects.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.nameNepali} ({topics.filter(t => t.subjectId === s.id).length})
                  </option>
                ))}
              </select>
              <button
                onClick={() => setEditingTopic({ subjectId: topicSubjFilter !== 'all' ? topicSubjFilter : subjects[0]?.id, order: topics.length + 1, active: true })}
                className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.addTopic}</span>
              </button>
            </div>
          </div>

          {(() => {
            const filteredTopics = topics.filter(top => topicSubjFilter === 'all' || top.subjectId === topicSubjFilter);
            if (filteredTopics.length === 0) {
              return (
                <div className="p-8 bg-white rounded-2xl border border-dashed border-slate-300 text-center space-y-3 shadow-2xs">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
                    <Layers className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">
                      {topicSubjFilter === 'all' ? 'कुनै शीर्षक छैन (सबै पुराना शीर्षकहरू मेटाइएका छन्)' : 'यस विषयमा हाल कुनै शीर्षक छैन'}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                      सबै विषयहरू खाली अवस्थामा छन्। नयाँ शीर्षक थप्न माथिको बटन वा तलको बटन प्रयोग गर्नुहोस्। प्रत्येक शीर्षकमा लिखित सामग्री र PDF फाइल सजिलै राख्न सकिन्छ।
                    </p>
                  </div>
                  <button
                    onClick={() => setEditingTopic({ subjectId: topicSubjFilter !== 'all' ? topicSubjFilter : subjects[0]?.id, order: 1, active: true })}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    <span>नयाँ शीर्षक र अध्ययन सामग्री थप्नुहोस्</span>
                  </button>
                </div>
              );
            }

            return (
              <div className="space-y-2.5">
                {filteredTopics.map((top, idx) => {
                  const s = subjects.find(sub => sub.id === top.subjectId);
                  return (
                    <div key={top.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="flex flex-col gap-0.5 shrink-0">
                          <button
                            onClick={() => handleMoveTopic(topics, topics.findIndex(t => t.id === top.id), 'up')}
                            disabled={idx === 0}
                            className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-20"
                            title="माथि सार्नुहोस्"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleMoveTopic(topics, topics.findIndex(t => t.id === top.id), 'down')}
                            disabled={idx === filteredTopics.length - 1}
                            className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-20"
                            title="तल सार्नुहोस्"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                              {s?.nameNepali || 'अज्ञात विषय'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleToggleTopicActive(top)}
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors cursor-pointer ${
                                top.active 
                                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' 
                                  : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                              }`}
                              title="सक्रिय / निष्क्रिय स्विच गर्नुहोस्"
                            >
                              {top.active ? 'Active' : 'Inactive'}
                            </button>
                          </div>
                          <h3 className="font-bold text-sm text-slate-900 mt-1">{top.nameNepali}</h3>
                          <p className="text-xs text-slate-500">{top.nameEnglish}</p>

                          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                            {top.textContent ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/60">
                                📝 लिखित सामग्री उपलब्ध
                              </span>
                            ) : null}
                            {top.fileUrl ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-800 border border-rose-200/60">
                                📄 PDF: {top.fileName || 'फाइल'}
                              </span>
                            ) : null}
                            {!top.textContent && !top.fileUrl && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/60">
                                ⚠️ सामग्री थप्न बाँकी
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => setEditingTopic(top)}
                          className="px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg flex items-center gap-1"
                          title="शीर्षक, लिखित सामग्री तथा PDF सम्पादन गर्नुहोस्"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          <span>सम्पादन</span>
                        </button>
                        <button
                          onClick={() => handleDeleteTopic(top.id)}
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                          title="शीर्षक मेटाउनुहोस्"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* ------------------ TAB: QUESTIONS CRUD ------------------ */}
      {activeTab === 'questions' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                वस्तुगत अभ्यास प्रश्न बैंक ({questions.length})
              </h2>
              <p className="text-xs text-slate-500">
                सक्रिय प्रश्न: <strong className="text-emerald-700">{questions.filter(q => q.active).length}</strong> • विषयगत अभ्यास र दैनिक सेटहरू
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('photo-import')}
                className="px-3 py-1.5 bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                title="फोटोबाट प्रश्न निकाल्नुहोस् र AI उत्तर सुझाव समीक्षा गर्नुहोस्"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>फोटोबाट आयात (OCR + AI)</span>
              </button>

              {questions.length > 0 && (
                <button
                  type="button"
                  onClick={handleDeleteAllQuestions}
                  className="px-3 py-1.5 bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-800 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  title="सबै प्रश्नहरू एकमुष्ट मेटाउनुहोस्"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>सबै प्रश्न मेटाउनुहोस्</span>
                </button>
              )}

              <button
                onClick={() => setEditingQuestion({ 
                  subjectId: qSubjFilter !== 'all' ? qSubjFilter : (subjects[0]?.id || ''),
                  topicId: qTopicFilter !== 'all' ? qTopicFilter : '',
                  correctAnswer: 'A',
                  difficulty: 'medium',
                  active: true,
                  optionA: { ne: '', en: '' },
                  optionB: { ne: '', en: '' },
                  optionC: { ne: '', en: '' },
                  optionD: { ne: '', en: '' },
                  imageUrl: '',
                  imageCaption: ''
                })}
                className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {qSubjFilter !== 'all' 
                    ? `+ ${subjects.find(s => s.id === qSubjFilter)?.nameNepali || ''} मा प्रश्न थप्नुहोस्` 
                    : t.addQuestion}
                </span>
              </button>
            </div>
          </div>

          {syncSeedMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl text-xs flex items-center justify-between gap-2">
              <span>{syncSeedMsg}</span>
              <button onClick={() => setSyncSeedMsg(null)} className="p-1 hover:bg-emerald-100 rounded-lg">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Advanced Mobile-Friendly Filter Bar */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={qSearch}
                onChange={(e) => setQSearch(e.target.value)}
                placeholder="प्रश्न वा शब्द खोज्नुहोस्..."
                className="flex-1 p-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:border-emerald-600 focus:outline-hidden"
              />
              <select
                value={qSubjFilter}
                onChange={(e) => {
                  setQSubjFilter(e.target.value);
                  setQTopicFilter('all');
                }}
                className="p-2.5 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
              >
                <option value="all">सबै विषयहरू</option>
                {subjects.map(s => (
                  <option key={s.id} value={s.id}>{s.nameNepali}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {/* Dynamic Topic filter */}
              <select
                value={qTopicFilter}
                onChange={(e) => setQTopicFilter(e.target.value)}
                className="p-2 rounded-xl border border-slate-200 text-xs bg-white text-slate-700"
              >
                <option value="all">सबै शीर्षक (Topics)</option>
                {topics
                  .filter(t => qSubjFilter === 'all' || t.subjectId === qSubjFilter)
                  .map(top => (
                    <option key={top.id} value={top.id}>{top.nameNepali}</option>
                  ))}
              </select>

              {/* Practice Set filter */}
              <select
                value={qSetFilter}
                onChange={(e) => setQSetFilter(e.target.value)}
                className="p-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-700"
              >
                <option value="all">सबै सेटहरू (All Sets)</option>
                <option value="unassigned">सेट नतोकिएका (Unassigned)</option>
                {practiceSets.map(ps => (
                  <option key={ps.id} value={ps.id}>
                    सेट {ps.setNumber} ({questions.filter(q => q.setId === ps.id).length}/50)
                  </option>
                ))}
              </select>

              {/* Difficulty filter */}
              <select
                value={qDiffFilter}
                onChange={(e) => setQDiffFilter(e.target.value as any)}
                className="p-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-700"
              >
                <option value="all">कठिनाइ: सबै (All)</option>
                <option value="easy">सजिलो (Easy)</option>
                <option value="medium">मध्यम (Medium)</option>
                <option value="hard">कठिन (Hard)</option>
              </select>

              {/* Question Format / Type filter */}
              <select
                value={qFormatFilter}
                onChange={(e) => setQFormatFilter(e.target.value as any)}
                className="p-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-700"
              >
                <option value="all">ढाँचा: सबै (All)</option>
                <option value="mcq">वस्तुगत प्रश्न (MCQ)</option>
                <option value="previous">विगत लोकसेवा (Previous)</option>
                <option value="custom">विशेष/नमूना (Custom)</option>
              </select>

              {/* Status filter */}
              <select
                value={qActiveFilter}
                onChange={(e) => setQActiveFilter(e.target.value as any)}
                className="p-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-700"
              >
                <option value="all">स्थिति: सबै (All)</option>
                <option value="active">सक्रिय मात्र (Active)</option>
                <option value="inactive">निष्क्रिय मात्र (Inactive)</option>
              </select>
            </div>
          </div>

          {/* Filtered Questions List */}
          {(() => {
            const filtered = questions.filter(q => {
              if (qSubjFilter !== 'all' && q.subjectId !== qSubjFilter) return false;
              if (qTopicFilter !== 'all' && q.topicId !== qTopicFilter) return false;
              if (qSetFilter !== 'all') {
                if (qSetFilter === 'unassigned' && q.setId) return false;
                if (qSetFilter !== 'unassigned' && q.setId !== qSetFilter) return false;
              }
              if (qDiffFilter !== 'all' && q.difficulty !== qDiffFilter) return false;
              if (qFormatFilter !== 'all' && (q.questionType || 'mcq') !== qFormatFilter) return false;
              if (qActiveFilter === 'active' && !q.active) return false;
              if (qActiveFilter === 'inactive' && q.active) return false;
              if (qTypeFilter === 'demo' && !q.isDemo) return false;
              if (qTypeFilter === 'live' && q.isDemo) return false;
              if (!qSearch) return true;
              const term = qSearch.toLowerCase();
              return (
                q.questionNepali.toLowerCase().includes(term) ||
                (q.questionEnglish && q.questionEnglish.toLowerCase().includes(term)) ||
                (q.examName && q.examName.toLowerCase().includes(term)) ||
                (q.year && q.year.toLowerCase().includes(term)) ||
                q.id.toLowerCase().includes(term)
              );
            });

            if (filtered.length === 0) {
              return (
                <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-slate-500 text-xs space-y-2">
                  <p className="font-semibold">कुनै प्रश्न भेटिएन।</p>
                  <p>कृपया फिल्टर परिवर्तन गर्नुहोस् वा नयाँ प्रश्न थप्नुहोस्।</p>
                </div>
              );
            }

            const visibleQuestions = filtered.slice(0, qPageLimit);

            return (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 px-1">
                  <div className="flex items-center gap-2">
                    <span>नतिजा: <strong>{filtered.length}</strong> वटा प्रश्नहरू भेटिए</span>
                    {qSubjFilter !== 'all' && (
                      <span className="font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        {subjects.find(s => s.id === qSubjFilter)?.nameNepali}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {qSubjFilter !== 'all' && filtered.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const sObj = subjects.find(s => s.id === qSubjFilter);
                          handleDeleteSubjectQuestions(qSubjFilter, sObj?.nameNepali || qSubjFilter);
                        }}
                        className="text-rose-600 hover:text-rose-800 hover:underline font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        यस विषयका सबै प्रश्न मेटाउनुहोस्
                      </button>
                    )}
                    <span>देखाउँदै: {visibleQuestions.length}/{filtered.length}</span>
                  </div>
                </div>

                {visibleQuestions.map((q, idx) => {
                  const subObj = subjects.find(s => s.id === q.subjectId);
                  const topObj = topics.find(t => t.id === q.topicId);
                  const setObj = practiceSets.find(s => s.id === q.setId);

                  return (
                    <div 
                      key={q.id} 
                      className={`p-4 bg-white rounded-2xl border transition-all shadow-2xs space-y-3 ${
                        q.active ? 'border-slate-200 hover:border-emerald-300' : 'border-rose-200 bg-rose-50/20'
                      }`}
                    >
                      {/* Card Header with Badges and Actions */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            #{idx + 1}
                          </span>
                          {q.isDemo ? (
                            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 uppercase">
                              DEMO
                            </span>
                          ) : (
                            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase">
                              LIVE
                            </span>
                          )}
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-100">
                            {subObj ? subObj.nameNepali : q.subjectId}
                          </span>
                          {topObj && (
                            <span className="text-[10px] font-normal px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                              {topObj.nameNepali}
                            </span>
                          )}
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-800">
                            उत्तर: {q.correctAnswer}
                          </span>
                          {setObj ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
                              सेट {setObj.setNumber}{q.setOrder ? ` (#${q.setOrder})` : ''}
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-normal px-2 py-0.5 rounded-full bg-slate-50 border border-slate-100">
                              सेट नतोकिएको
                            </span>
                          )}
                          {q.imageUrl && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1">
                              📷 फोटो/रेखाचित्र
                            </span>
                          )}
                        </div>

                        {/* Action buttons & 1-tap Active Toggle */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => handleToggleQuestionActive(q.id)}
                            className={`px-2.5 py-1 rounded-xl text-[10px] font-extrabold cursor-pointer transition-colors ${
                              q.active 
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' 
                                : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                            }`}
                            title="सक्रिय / निष्क्रिय स्विच गर्नुहोस्"
                          >
                            {q.active ? 'सक्रिय' : 'निष्क्रिय'}
                          </button>
                          <button
                            onClick={() => setEditingQuestion(q)}
                            className="p-1.5 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="सम्पादन गर्नुहोस्"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              const cloned: Partial<MCQQuestion> = {
                                ...q,
                                id: undefined,
                                questionNepali: `${q.questionNepali} (प्रतिलिपि)`,
                                questionEnglish: q.questionEnglish ? `${q.questionEnglish} (Copy)` : undefined,
                                isDemo: false
                              };
                              setEditingQuestion(cloned);
                            }}
                            className="p-1.5 text-slate-400 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                            title="प्रतिलिपि / क्लोन बनाउनुहोस् (Clone Question)"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteQuestion(q.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="मेटाउनुहोस्"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Question Text */}
                      <div>
                        <p className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                          {q.questionNepali}
                        </p>
                        {q.questionEnglish && q.questionEnglish !== q.questionNepali && (
                          <p className="text-[11px] text-slate-500 mt-0.5 font-normal">
                            {q.questionEnglish}
                          </p>
                        )}
                      </div>

                      {/* Question Image (if attached) */}
                      {q.imageUrl && (
                        <div className="flex items-center gap-3 p-2 bg-slate-50 border border-slate-200 rounded-xl">
                          <img
                            src={q.imageUrl}
                            alt={q.imageCaption || 'Question image'}
                            className="w-14 h-14 object-cover rounded-lg border border-slate-200 shrink-0 bg-white"
                            referrerPolicy="no-referrer"
                          />
                          <div className="min-w-0 text-xs">
                            <span className="font-bold text-slate-800 flex items-center gap-1 text-[11px]">
                              <Camera className="w-3.5 h-3.5 text-emerald-700" />
                              फोटो / रेखाचित्र संलग्न
                            </span>
                            {q.imageCaption && (
                              <p className="text-[11px] text-slate-500 truncate mt-0.5">{q.imageCaption}</p>
                            )}
                            <a 
                              href={q.imageUrl} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-[10px] text-emerald-700 hover:underline font-bold inline-block mt-0.5"
                            >
                              हेर्नुहोस् ↗
                            </a>
                          </div>
                        </div>
                      )}

                      {/* Compact Options Preview */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                        {(['A', 'B', 'C', 'D'] as CorrectOption[]).map(letter => {
                          const optKey = `option${letter}` as keyof MCQQuestion;
                          const optVal = (q[optKey] as any)?.ne || '';
                          const isCorrect = q.correctAnswer === letter;
                          return (
                            <div 
                              key={letter}
                              className={`p-2 rounded-xl border flex items-center gap-2 ${
                                isCorrect 
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-bold' 
                                  : 'bg-slate-50/70 border-slate-200/80 text-slate-700'
                              }`}
                            >
                              <span className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-black shrink-0 ${
                                isCorrect ? 'bg-emerald-700 text-white' : 'bg-slate-200 text-slate-700'
                              }`}>
                                {letter}
                              </span>
                              <span className="truncate">{optVal}</span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Explanation if any */}
                      {q.explanationNepali && (
                        <div className="text-[11px] bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-slate-600">
                          <strong className="text-slate-800">व्याख्या:</strong> {q.explanationNepali}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Pagination load more button */}
                {visibleQuestions.length < filtered.length && (
                  <div className="pt-2 text-center">
                    <button
                      onClick={() => setQPageLimit(prev => prev + 50)}
                      className="px-5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-2xl shadow-xs"
                    >
                      थप प्रश्नहरू लोड गर्नुहोस् (Load Next 50)
                    </button>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* ------------------ TAB: BULK IMPORT ------------------ */}
      {activeTab === 'import' && (
        <div className="bg-white p-5 sm:p-7 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {t.importQuestions}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              CSV वा JSON ढाँचामा प्रश्नहरू एकैपटक प्रणालीमा आयात गर्नुहोस्।
            </p>
          </div>

          {/* Option to switch to Photo OCR Importer */}
          <div className="p-4 bg-gradient-to-r from-emerald-50 via-teal-50 to-slate-50 border border-emerald-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-xl bg-emerald-700 text-white shadow-xs">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-emerald-950">
                  कागज वा पुस्तकको फोटोबाट प्रश्न आयात गर्न चाहनुहुन्छ?
                </h4>
                <p className="text-[11px] text-emerald-800">
                  फोटोबाट प्रश्न र विकल्पहरू (A, B, C, D) मात्र निकालिन्छ र तपाईंले म्यानुअली सही उत्तर छानेर सेटमा सेभ गर्न सक्नुहुन्छ।
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('photo-import')}
              className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shrink-0 flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <span>फोटो स्क्यानर खोल्नुहोस्</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {importSuccessMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600" />
              <span>{importSuccessMsg}</span>
            </div>
          )}

          {importErrors.length > 0 && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs space-y-1">
              <div className="font-bold flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                <span>देहायका पंक्तिहरूमा त्रुटि भेटियो:</span>
              </div>
              <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                {importErrors.slice(0, 5).map((e, idx) => (
                  <li key={idx}>{e}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700">
                CSV / JSON पेस्ट गर्नुहोस् वा टाइप गर्नुहोस्:
              </label>
              <button
                type="button"
                onClick={() => {
                  const sampleCSV = `questionNepali,optionA,optionB,optionC,optionD,correctAnswer,explanationNepali,subjectId\n"नेपालमा आलु खेतीका लागि उपयुक्त माटो कुन हो?","बलौटे दोमट","चिम्ट्याइलो","कालो माटो","पथरीलो","A","आलुका लागि खुकुलो बलौटे दोमट माटो चाहिन्छ।","sub-horticulture"\n"धानमा खैरा (Khaira) रोग कुन तत्वको कमीले हुन्छ?","जिंक (Zn)","फलाम (Fe)","नाइट्रोजन","बोरन","A","धानमा जिंकको कमीले खैरा रोग लाग्छ।","sub-agronomy"`;
                  handleParseImport(sampleCSV);
                }}
                className="text-[11px] text-emerald-700 font-bold hover:underline"
              >
                नमूना ढाँचा भर्नुहोस् (Load Sample)
              </button>
            </div>
            <textarea
              rows={8}
              value={importText}
              onChange={(e) => handleParseImport(e.target.value)}
              placeholder="CSV स्तम्भहरू: questionNepali,optionA,optionB,optionC,optionD,correctAnswer,explanationNepali,subjectId"
              className="w-full p-3 rounded-2xl border border-slate-200 text-xs font-mono focus:border-emerald-600 focus:outline-hidden"
            />
          </div>

          {/* Target Practice Set selection for Bulk Import */}
          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1.5">
            <label className="block text-xs font-bold text-slate-800">
              अभ्यास सेट तोक्नुहोस् (Assign imported questions to a Practice Set):
            </label>
            <select
              value={importTargetSetId}
              onChange={(e) => setImportTargetSetId(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
            >
              <option value="">-- कुनै सेट नतोक्ने (सामान्य प्रश्न बैंकमा राख्ने) --</option>
              {practiceSets.map(ps => {
                const count = questions.filter(q => q.setId === ps.id).length;
                return (
                  <option key={ps.id} value={ps.id}>
                    सेट {ps.setNumber}: {ps.titleNepali} (हाल {count}/50 प्रश्न)
                  </option>
                );
              })}
            </select>
            <p className="text-[11px] text-slate-500">
              यदि सेट चयन गर्नुभयो भने, आयात गरिएका प्रश्नहरू सोझै सो सेटमा क्रमबद्ध रूपमा समावेश हुनेछन्।
            </p>
          </div>

          {importValidRows.length > 0 && (
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 space-y-3">
              <div className="text-xs font-bold text-emerald-950">
                परीक्षण सम्पन्न: {importValidRows.length} वटा मान्य प्रश्नहरू भेटिए।
                {importTargetSetId && (
                  <span className="ml-1 text-teal-800">
                    (यी प्रश्नहरू सेट #{practiceSets.find(ps => ps.id === importTargetSetId)?.setNumber || ''} मा तोकिनेछन्)
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleExecuteImport}
                className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs rounded-xl shadow-xs"
              >
                डेटाबेसमा यी {importValidRows.length} प्रश्न आयात गर्नुहोस् (Confirm Import)
              </button>
            </div>
          )}
        </div>
      )}

      {/* ------------------ TAB: STUDY MATERIALS CRUD ------------------ */}
      {activeTab === 'materials' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                अध्ययन सामग्री तथा नोट्स व्यवस्थापन ({materials.length})
              </h2>
              <p className="text-xs text-slate-500">
                आधिकारिक पाठ्यक्रम सामग्री, ह्यान्डआउट्स वा विस्तृत सन्दर्भ नोट्स थप्नुहोस् वा सम्पादन गर्नुहोस्।
              </p>
            </div>
            <button
              onClick={() => setEditingMaterial({ subjectId: subjects[0]?.id, fileType: 'notes', active: true })}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>नयाँ सामग्री थप्नुहोस्</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {materials.map(mat => {
              const sub = subjects.find(s => s.id === mat.subjectId);
              return (
                <div key={mat.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                        {sub?.nameNepali || 'सामान्य'}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500 uppercase bg-slate-100 px-1.5 py-0.2 rounded">
                        {mat.fileType}
                      </span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${mat.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
                        {mat.active ? 'Active' : 'Draft'}
                      </span>
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 mt-1 truncate">{mat.titleNepali}</h3>
                    <p className="text-xs text-slate-500 truncate">{mat.descriptionNepali}</p>
                    {mat.fileUrl && (
                      <div className="mt-2 flex items-center gap-2">
                        <a
                          href={mat.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-200 transition-colors shadow-2xs"
                        >
                          <FileText className="w-3.5 h-3.5 text-rose-600" />
                          <span>PDF हेर्नुहोस्</span>
                        </a>
                        {mat.fileName && (
                          <span className="text-[11px] text-slate-500 truncate max-w-[180px]" title={mat.fileName}>
                            {mat.fileName}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                    <button
                      onClick={() => setEditingMaterial(mat)}
                      className="p-2 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg"
                      title="सम्पादन"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteMaterial(mat.id)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                      title="मेटाउनुहोस्"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ------------------ TAB: PAST PAPERS CRUD ------------------ */}
      {activeTab === 'previous' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                विगतका प्रश्नपत्र व्यवस्थापन ({papers.length})
              </h2>
              <p className="text-xs text-slate-500">
                विगतका वर्षका आधिकारिक प्रश्नपत्र वा समाधान सङ्कलन।
              </p>
            </div>
            <button
              onClick={() => setEditingPaper({ year: '२०८१', questionCount: 50, active: true })}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>नयाँ प्रश्नपत्र थप्नुहोस्</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {papers.map(paper => (
              <div key={paper.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-amber-900 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                      वर्ष {paper.year}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500">
                      {paper.questionCount || 50} प्रश्नहरू
                    </span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${paper.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
                      {paper.active ? 'Published' : 'Hidden'}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 mt-1 truncate">{paper.examTitleNepali}</h3>
                  <p className="text-xs text-slate-500 truncate">{paper.descriptionNepali}</p>
                  {paper.fileUrl && (
                    <div className="mt-2 flex items-center gap-2">
                      <a
                        href={paper.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold border border-amber-200 transition-colors shadow-2xs"
                      >
                        <FileText className="w-3.5 h-3.5 text-rose-600" />
                        <span>PDF हेर्नुहोस्</span>
                      </a>
                      {paper.fileName && (
                        <span className="text-[11px] text-slate-500 truncate max-w-[180px]" title={paper.fileName}>
                          {paper.fileName}
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                  <button
                    onClick={() => setEditingPaper(paper)}
                    className="p-2 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg"
                    title="सम्पादन"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeletePaper(paper.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                    title="मेटाउनुहोस्"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ------------------ TAB: NOTICES CRUD ------------------ */}
      {activeTab === 'notices' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                सूचना तथा समाचार व्यवस्थापन ({notices.length})
              </h2>
              <p className="text-xs text-slate-500">
                लोकसेवा आयोग विज्ञापन, परीक्षा तालिका तथा अन्य आधिकारिक अपडेटहरू।
              </p>
            </div>
            <button
              onClick={() => setEditingNotice({ published: true, isImportant: false, date: new Date().toISOString().split('T')[0] })}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>नयाँ सूचना प्रकाशित गर्नुहोस्</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {notices.map(notice => (
              <div key={notice.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {notice.date}
                    </span>
                    {notice.isImportant && (
                      <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.2 rounded">
                        महत्वपूर्ण (Important)
                      </span>
                    )}
                    <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${notice.published ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
                      {notice.published ? 'Published' : 'Unpublished'}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 mt-1 truncate">{notice.titleNepali}</h3>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{notice.contentNepali}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                  <button
                    onClick={() => setEditingNotice(notice)}
                    className="p-2 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg"
                    title="सम्पादन"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteNotice(notice.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                    title="मेटाउनुहोस्"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ------------------ TAB: QUESTION REPORTS ------------------ */}
      {activeTab === 'reports' && (
        <AdminReportsTab
          questions={questions}
          onEditQuestion={(q) => {
            setActiveTab('questions');
            setEditingQuestion(q);
          }}
        />
      )}

      {/* ------------------ TAB: USER FEEDBACK ------------------ */}
      {activeTab === 'feedback' && (
        <AdminFeedbackTab />
      )}

      {/* ------------------ TAB: USERS & ROLES ------------------ */}
      {activeTab === 'users' && (
        <AdminUsersTab />
      )}

      {/* ------------------ TAB: DATA BACKUP & EXPORT ------------------ */}
      {activeTab === 'backup' && (
        <AdminBackupTab
          subjects={subjects}
          topics={topics}
          questions={questions}
          materials={materials}
          papers={papers}
          notices={notices}
          settings={settings}
        />
      )}

      {/* ------------------ TAB: ACTIVITY LOGS ------------------ */}
      {activeTab === 'logs' && (
        <AdminLogsTab />
      )}

      {/* ------------------ TAB: SETTINGS ------------------ */}
      {activeTab === 'settings' && (
        <div className="bg-white p-5 sm:p-7 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            {t.settings}
          </h2>

          <div className="space-y-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                दैनिक अभ्यास प्रश्न संख्या (पूर्वनिर्धारित: ५०)
              </label>
              <input
                type="number"
                value={settings.dailyPracticeQuestionCount}
                disabled
                className="w-full p-2.5 rounded-xl border border-slate-200 text-sm bg-slate-50 font-bold text-slate-600"
              />
              <span className="text-[11px] text-slate-400">
                लोकसेवा आयोग मापदण्ड अनुसार अनिवार्य ५० प्रश्नहरू
              </span>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                दैनिक अभ्यास समयसीमा (पूर्वनिर्धारित: ४५ मिनेट)
              </label>
              <input
                type="number"
                value={settings.dailyPracticeDurationMinutes}
                disabled
                className="w-full p-2.5 rounded-xl border border-slate-200 text-sm bg-slate-50 font-bold text-slate-600"
              />
              <span className="text-[11px] text-slate-400">
                लोकसेवा आयोग मापदण्ड अनुसार अनिवार्य ४५ मिनेट काउन्टडाउन
              </span>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                ऋणात्मक अंक दर / Negative Marking Percentage (लोकसेवा मापदण्ड: २०%)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={settings.negativeMarkingPercentage ?? 20}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    const updated = { ...settings, negativeMarkingPercentage: val };
                    saveSettings(updated);
                    onRefreshData();
                  }}
                  className="w-32 p-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-800 focus:border-emerald-600"
                />
                <span className="text-xs font-bold text-slate-600">% (प्रति गलत उत्तर -{(((settings.negativeMarkingPercentage ?? 20)) / 100).toFixed(2)} अंक)</span>
              </div>
              <span className="text-[11px] text-slate-400 block mt-1">
                नेपाल लोकसेवा आयोग अनुसार वस्तुगत परीक्षामा प्रत्येक गलत उत्तर बापत २० प्रतिशत (०.२० अंक) कट्टा गरिन्छ।
              </span>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                गृहपृष्ठ मुख्य सूचना (नेपाली)
              </label>
              <input
                type="text"
                value={settings.bannerNoticeNepali || ''}
                onChange={(e) => {
                  const updated = { ...settings, bannerNoticeNepali: e.target.value };
                  saveSettings(updated);
                  onRefreshData();
                }}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-sm focus:border-emerald-600"
              />
            </div>
          </div>
        </div>
      )}

      {/* ------------------ MODAL: SUBJECT EDIT FORM ------------------ */}
      {editingSubject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-base text-slate-900">
                {editingSubject.id ? 'विषय सम्पादन' : t.addSubject}
              </h3>
              <button onClick={() => setEditingSubject(null)} className="p-1 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSubject} className="space-y-3 mt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">विषयको नाम (नेपाली) *</label>
                <input
                  type="text"
                  required
                  value={editingSubject.nameNepali || ''}
                  onChange={(e) => setEditingSubject({ ...editingSubject, nameNepali: e.target.value })}
                  placeholder="उदा: बाली विज्ञान (Agronomy)"
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Subject Name (English)</label>
                <input
                  type="text"
                  value={editingSubject.nameEnglish || ''}
                  onChange={(e) => setEditingSubject({ ...editingSubject, nameEnglish: e.target.value })}
                  placeholder="e.g. Crop Science / Agronomy"
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:border-emerald-600"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="text-xs font-semibold text-slate-700">सक्रिय (Active)</label>
                <input
                  type="checkbox"
                  checked={editingSubject.active !== false}
                  onChange={(e) => setEditingSubject({ ...editingSubject, active: e.target.checked })}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSubject(null)}
                  className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold"
                >
                  सुरक्षित गर्नुहोस्
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------ MODAL: TOPIC EDIT FORM (RICH TEXT + PDF) ------------------ */}
      {editingTopic && (
        <TopicEditorModal
          topic={editingTopic}
          subjects={subjects}
          defaultSubjectId={editingTopic.subjectId}
          onSave={async (savedTopic) => {
            await saveTopic(savedTopic);
            setEditingTopic(null);
            onRefreshData();
          }}
          onDelete={async (id, subjectId) => {
            await deleteTopic(id, subjectId);
            setEditingTopic(null);
            onRefreshData();
          }}
          onClose={() => setEditingTopic(null)}
        />
      )}

      {/* ------------------ MODAL: QUESTION EDIT FORM ------------------ */}
      {editingQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-3xl p-6 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-base text-slate-900">
                {editingQuestion.id ? 'प्रश्न सम्पादन' : t.addQuestion}
              </h3>
              <button onClick={() => setEditingQuestion(null)} className="p-1 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveQuestion} className="space-y-3.5 mt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">विषय *</label>
                <select
                  required
                  value={editingQuestion.subjectId || ''}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, subjectId: e.target.value, topicId: '' })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-semibold"
                >
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>{s.nameNepali}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">शीर्षक (Topic - ऐच्छिक)</label>
                <select
                  value={editingQuestion.topicId || ''}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, topicId: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
                >
                  <option value="">-- कुनै शीर्षक छैन (सामान्य) --</option>
                  {topics
                    .filter(t => !editingQuestion.subjectId || t.subjectId === editingQuestion.subjectId)
                    .map(top => (
                      <option key={top.id} value={top.id}>{top.nameNepali}</option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">प्रश्न विवरण (नेपाली) *</label>
                <textarea
                  required
                  rows={2}
                  value={editingQuestion.questionNepali || ''}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, questionNepali: e.target.value })}
                  placeholder="उदा: नेपालमा माटोको पीएच कति हुनु उपयुक्त मानिन्छ?"
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">प्रश्न विवरण (English - ऐच्छिक)</label>
                <textarea
                  rows={2}
                  value={editingQuestion.questionEnglish || ''}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, questionEnglish: e.target.value })}
                  placeholder="e.g. What is considered an ideal soil pH for most agricultural crops in Nepal?"
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">प्रश्नको ढाँचा (Type)</label>
                  <select
                    value={editingQuestion.questionType || 'mcq'}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, questionType: e.target.value as any })}
                    className="w-full p-2 rounded-xl border border-slate-200 text-xs font-semibold"
                  >
                    <option value="mcq">वस्तुगत प्रश्न (Regular MCQ)</option>
                    <option value="previous">विगत लोकसेवा प्रश्न (Previous Exam)</option>
                    <option value="custom">विशेष / नमूना प्रश्न (Special/Model)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">कठिनाइ स्तर</label>
                  <select
                    value={editingQuestion.difficulty || 'medium'}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, difficulty: e.target.value as any })}
                    className="w-full p-2 rounded-xl border border-slate-200 text-xs"
                  >
                    <option value="easy">सजिलो (Easy)</option>
                    <option value="medium">मध्यम (Medium)</option>
                    <option value="hard">कठिन (Hard)</option>
                  </select>
                </div>
              </div>

              {editingQuestion.questionType === 'previous' && (
                <div className="grid grid-cols-2 gap-2 p-2.5 bg-amber-50/60 rounded-xl border border-amber-200">
                  <div>
                    <label className="block text-[11px] font-bold text-amber-900 mb-1">परीक्षा वर्ष (वि.सं.)</label>
                    <input
                      type="text"
                      placeholder="उदा: २०८०"
                      value={editingQuestion.year || ''}
                      onChange={(e) => setEditingQuestion({ ...editingQuestion, year: e.target.value })}
                      className="w-full p-2 rounded-lg border border-amber-200 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-amber-900 mb-1">परीक्षाको नाम / पद</label>
                    <input
                      type="text"
                      placeholder="उदा: प्राविधिक सहायक (ना.प्रा.स.)"
                      value={editingQuestion.examName || ''}
                      onChange={(e) => setEditingQuestion({ ...editingQuestion, examName: e.target.value })}
                      className="w-full p-2 rounded-lg border border-amber-200 text-xs bg-white"
                    />
                  </div>
                </div>
              )}

              {/* Daily Practice Set Assignment */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-emerald-50/60 rounded-2xl border border-emerald-200">
                <div>
                  <label className="block text-xs font-bold text-emerald-950 mb-1">
                    दैनिक अभ्यास सेट (Practice Set Assignment)
                  </label>
                  <select
                    value={editingQuestion.setId || ''}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, setId: e.target.value || undefined })}
                    className="w-full p-2 rounded-xl border border-emerald-200 text-xs font-semibold bg-white"
                  >
                    <option value="">-- कुनै सेट नतोक्ने (Unassigned) --</option>
                    {practiceSets.map(ps => {
                      const count = questions.filter(q => q.setId === ps.id).length;
                      return (
                        <option key={ps.id} value={ps.id}>
                          सेट {ps.setNumber}: {ps.titleNepali} (हाल {count}/50 प्रश्न)
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-emerald-950 mb-1">
                    सेटभित्रको प्रश्न क्रम (Order # 1-50)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    placeholder="उदा: 1 देखि 50"
                    value={editingQuestion.setOrder || ''}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, setOrder: e.target.value ? parseInt(e.target.value) : undefined })}
                    className="w-full p-2 rounded-xl border border-emerald-200 text-xs bg-white"
                  />
                </div>
              </div>

              {/* Question Photo / Diagram Upload Zone */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
                <ImageUploadZone
                  label="प्रश्नमा फोटो वा रेखाचित्र थप्नुहोस् (Question Photo / Diagram)"
                  subLabel="बालीका रोगका लक्षण, कीरा, मेसिनरी, माटो वा रेखाचित्र (PNG, JPG, WebP - अधिकतम १० MB)"
                  folder="questionImages"
                  imageUrl={editingQuestion.imageUrl || ''}
                  imageCaption={editingQuestion.imageCaption || ''}
                  onImageUploaded={(url, cap) => {
                    setEditingQuestion({
                      ...editingQuestion,
                      imageUrl: url,
                      imageCaption: cap || editingQuestion.imageCaption || ''
                    });
                  }}
                  onImageRemoved={() => {
                    setEditingQuestion({
                      ...editingQuestion,
                      imageUrl: '',
                      imageCaption: ''
                    });
                  }}
                  onCaptionChange={(cap) => {
                    setEditingQuestion({
                      ...editingQuestion,
                      imageCaption: cap
                    });
                  }}
                  allowCaption={true}
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">विकल्पहरू (Options) *</label>
                {(['A', 'B', 'C', 'D'] as CorrectOption[]).map(letter => (
                  <div key={letter} className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                      {letter}
                    </span>
                    <input
                      type="text"
                      required
                      placeholder={`विकल्प ${letter} को उत्तर`}
                      value={(editingQuestion[`option${letter}` as keyof MCQQuestion] as any)?.ne || ''}
                      onChange={(e) => setEditingQuestion({
                        ...editingQuestion,
                        [`option${letter}`]: {
                          ne: e.target.value,
                          en: (editingQuestion[`option${letter}` as keyof MCQQuestion] as any)?.en || e.target.value
                        }
                      })}
                      className="flex-1 p-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">सही उत्तर (Correct Option) *</label>
                  <select
                    required
                    value={editingQuestion.correctAnswer || 'A'}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, correctAnswer: e.target.value as CorrectOption })}
                    className="w-full p-2 rounded-xl border border-slate-200 text-xs font-bold text-emerald-800"
                  >
                    <option value="A">विकल्प A</option>
                    <option value="B">विकल्प B</option>
                    <option value="C">विकल्प C</option>
                    <option value="D">विकल्प D</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">कठिनाइ स्तर</label>
                  <select
                    value={editingQuestion.difficulty || 'medium'}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, difficulty: e.target.value as any })}
                    className="w-full p-2 rounded-xl border border-slate-200 text-xs"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">उत्तरको व्याख्या / सन्दर्भ</label>
                <textarea
                  rows={2}
                  value={editingQuestion.explanationNepali || ''}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, explanationNepali: e.target.value })}
                  placeholder="परीक्षार्थीहरूका लागि आधिकारिक व्याख्या..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <label className="text-xs font-bold text-slate-800 block">सक्रिय प्रश्न (Active Question)</label>
                  <span className="text-[11px] text-slate-500">परीक्षा तथा दैनिक अभ्यासमा समावेश गरिनेछ</span>
                </div>
                <input
                  type="checkbox"
                  checked={editingQuestion.active !== false}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, active: e.target.checked })}
                  className="w-4 h-4 text-emerald-600 rounded cursor-pointer"
                />
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingQuestion(null)}
                  className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold"
                >
                  सुरक्षित गर्नुहोस्
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------ MODAL: STUDY MATERIAL EDIT FORM ------------------ */}
      {editingMaterial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-base text-slate-900">
                {editingMaterial.id ? 'अध्ययन सामग्री सम्पादन' : 'नयाँ अध्ययन सामग्री'}
              </h3>
              <button onClick={() => setEditingMaterial(null)} className="p-1 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMaterial} className="space-y-3 mt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">सम्बन्धित विषय *</label>
                <select
                  required
                  value={editingMaterial.subjectId || ''}
                  onChange={(e) => setEditingMaterial({ ...editingMaterial, subjectId: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:border-emerald-600 font-semibold"
                >
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>{s.nameNepali}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">सामग्री शीर्षक (नेपाली) *</label>
                <input
                  type="text"
                  required
                  value={editingMaterial.titleNepali || ''}
                  onChange={(e) => setEditingMaterial({ ...editingMaterial, titleNepali: e.target.value })}
                  placeholder="उदा: कृषि प्रसार दिग्दर्शन तथा निर्देशिका"
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">छोटो विवरण (नेपाली)</label>
                <textarea
                  rows={2}
                  value={editingMaterial.descriptionNepali || ''}
                  onChange={(e) => setEditingMaterial({ ...editingMaterial, descriptionNepali: e.target.value })}
                  placeholder="सामग्रीको मुख्य बुँदाहरू..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:border-emerald-600"
                />
              </div>

              {/* PDF File Upload Zone */}
              <PdfUploadZone
                label="अध्ययन सामग्री PDF फाइल"
                subLabel="PDF मात्र (अधिकतम २५ MB)"
                fileUrl={editingMaterial.fileUrl}
                fileName={editingMaterial.fileName}
                fileSizeBytes={editingMaterial.fileSizeBytes}
                folder="materials"
                onFileUploaded={(url, name, size) => {
                  setEditingMaterial({
                    ...editingMaterial,
                    fileUrl: url,
                    fileName: name,
                    fileSizeBytes: size,
                    fileType: 'pdf'
                  });
                }}
                onFileRemoved={() => {
                  setEditingMaterial({
                    ...editingMaterial,
                    fileUrl: '',
                    fileName: '',
                    fileSizeBytes: undefined,
                    fileType: 'notes'
                  });
                }}
              />

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">विस्तृत पाठ / टिपोट (Notes Content)</label>
                <textarea
                  rows={4}
                  value={editingMaterial.textContent || ''}
                  onChange={(e) => setEditingMaterial({ ...editingMaterial, textContent: e.target.value })}
                  placeholder="विद्यार्थीहरूले सिधै एपभित्र पढ्न मिल्ने पूर्ण टिपोट..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="text-xs font-semibold text-slate-700">सक्रिय (Active / Published)</label>
                <input
                  type="checkbox"
                  checked={editingMaterial.active !== false}
                  onChange={(e) => setEditingMaterial({ ...editingMaterial, active: e.target.checked })}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingMaterial(null)}
                  className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold"
                >
                  सुरक्षित गर्नुहोस्
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------ MODAL: PAST PAPER EDIT FORM ------------------ */}
      {editingPaper && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-base text-slate-900">
                {editingPaper.id ? 'प्रश्नपत्र सम्पादन' : 'नयाँ प्रश्नपत्र'}
              </h3>
              <button onClick={() => setEditingPaper(null)} className="p-1 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePaper} className="space-y-3 mt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">परीक्षा शीर्षक (नेपाली) *</label>
                <input
                  type="text"
                  required
                  value={editingPaper.examTitleNepali || ''}
                  onChange={(e) => setEditingPaper({ ...editingPaper, examTitleNepali: e.target.value })}
                  placeholder="उदा: कृषि प्रसार अधिकृत खुला प्रतियोगिता २०८०"
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">परीक्षा वर्ष (वि.सं.) *</label>
                  <input
                    type="text"
                    required
                    value={editingPaper.year || ''}
                    onChange={(e) => setEditingPaper({ ...editingPaper, year: e.target.value })}
                    placeholder="उदा: २०८०"
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">प्रश्न संख्या</label>
                  <input
                    type="number"
                    value={editingPaper.questionCount || 50}
                    onChange={(e) => setEditingPaper({ ...editingPaper, questionCount: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">विवरण (नेपाली)</label>
                <textarea
                  rows={2}
                  value={editingPaper.descriptionNepali || ''}
                  onChange={(e) => setEditingPaper({ ...editingPaper, descriptionNepali: e.target.value })}
                  placeholder="लोकसेवा आयोग केन्द्रीय कार्यालय..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              {/* PDF File Upload Zone */}
              <PdfUploadZone
                label="प्रश्नपत्र PDF फाइल"
                subLabel="आधिकारिक लोकसेवा प्रश्नपत्र (PDF)"
                fileUrl={editingPaper.fileUrl}
                fileName={editingPaper.fileName}
                fileSizeBytes={editingPaper.fileSizeBytes}
                folder="previousPapers"
                onFileUploaded={(url, name, size) => {
                  setEditingPaper({
                    ...editingPaper,
                    fileUrl: url,
                    fileName: name,
                    fileSizeBytes: size
                  });
                }}
                onFileRemoved={() => {
                  setEditingPaper({
                    ...editingPaper,
                    fileUrl: '',
                    fileName: '',
                    fileSizeBytes: undefined
                  });
                }}
              />

              <div className="flex items-center justify-between pt-1">
                <label className="text-xs font-semibold text-slate-700">सक्रिय (Published)</label>
                <input
                  type="checkbox"
                  checked={editingPaper.active !== false}
                  onChange={(e) => setEditingPaper({ ...editingPaper, active: e.target.checked })}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPaper(null)}
                  className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold"
                >
                  सुरक्षित गर्नुहोस्
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------ MODAL: NOTICE EDIT FORM ------------------ */}
      {editingNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-base text-slate-900">
                {editingNotice.id ? 'सूचना सम्पादन' : 'नयाँ सूचना'}
              </h3>
              <button onClick={() => setEditingNotice(null)} className="p-1 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNotice} className="space-y-3 mt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">सूचना शीर्षक (नेपाली) *</label>
                <input
                  type="text"
                  required
                  value={editingNotice.titleNepali || ''}
                  onChange={(e) => setEditingNotice({ ...editingNotice, titleNepali: e.target.value })}
                  placeholder="उदा: राजपत्राङ्कित तृतीय श्रेणी कृषि सेवा परीक्षा सम्बन्धी..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">मिति (Date)</label>
                <input
                  type="text"
                  value={editingNotice.date || ''}
                  onChange={(e) => setEditingNotice({ ...editingNotice, date: e.target.value })}
                  placeholder="२०८१/०५/१५"
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">सूचनाको पूर्ण विवरण *</label>
                <textarea
                  required
                  rows={4}
                  value={editingNotice.contentNepali || ''}
                  onChange={(e) => setEditingNotice({ ...editingNotice, contentNepali: e.target.value })}
                  placeholder="लोकसेवा आयोगको सूचना व्यहोरा..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:border-emerald-600"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="text-xs font-semibold text-slate-700">महत्वपूर्ण सूचना (Highlight)</label>
                <input
                  type="checkbox"
                  checked={editingNotice.isImportant || false}
                  onChange={(e) => setEditingNotice({ ...editingNotice, isImportant: e.target.checked })}
                  className="w-4 h-4 text-rose-600 rounded"
                />
              </div>

              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">प्रकाशित (Published)</label>
                <input
                  type="checkbox"
                  checked={editingNotice.published !== false}
                  onChange={(e) => setEditingNotice({ ...editingNotice, published: e.target.checked })}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingNotice(null)}
                  className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold"
                >
                  सुरक्षित गर्नुहोस्
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
