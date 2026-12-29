import React, { useState } from 'react';
import { 
  Sliders, Play, BookOpen, Layers, CheckCircle2, AlertCircle, 
  HelpCircle, ArrowLeft 
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { Subject, Topic, MCQQuestion, DifficultyLevel } from '../types';

interface CustomPracticeViewProps {
  subjects: Subject[];
  topics: Topic[];
  questions: MCQQuestion[];
  onStartCustomExam: (filteredQuestions: MCQQuestion[], title: string, durationMinutes: number) => void;
  preSelectedSubjectId?: string;
  onBack: () => void;
}

export const CustomPracticeView: React.FC<CustomPracticeViewProps> = ({
  subjects,
  topics,
  questions,
  onStartCustomExam,
  preSelectedSubjectId,
  onBack
}) => {
  const { language, t } = useLanguage();

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(preSelectedSubjectId || 'all');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [selectedQuestionType, setSelectedQuestionType] = useState<string>('all');
  const [selectedLangMode, setSelectedLangMode] = useState<'all' | 'ne' | 'en'>('all');
  const [questionCount, setQuestionCount] = useState<number>(25);

  const activeSubjects = subjects.filter(s => s.active);
  const relevantTopics = topics.filter(t => selectedSubjectId === 'all' ? true : t.subjectId === selectedSubjectId);

  // Compute available matching questions with unique IDs
  const matchingQuestions = React.useMemo(() => {
    const seen = new Set<string>();
    const list: MCQQuestion[] = [];

    for (const q of questions) {
      if (!q.active || seen.has(q.id)) continue;
      if (selectedSubjectId !== 'all' && q.subjectId !== selectedSubjectId) continue;
      if (selectedTopicId !== 'all' && q.topicId !== selectedTopicId) continue;
      if (selectedDifficulty !== 'all' && q.difficulty !== selectedDifficulty) continue;
      if (selectedQuestionType !== 'all' && (q.questionType || 'mcq') !== selectedQuestionType) continue;
      if (selectedLangMode === 'en' && (!q.questionEnglish || q.questionEnglish.trim() === '')) continue;
      if (selectedLangMode === 'ne' && (!q.questionNepali || q.questionNepali.trim() === '')) continue;

      seen.add(q.id);
      list.push(q);
    }
    return list;
  }, [questions, selectedSubjectId, selectedTopicId, selectedDifficulty, selectedQuestionType, selectedLangMode]);

  const availableCount = matchingQuestions.length;

  const handleStart = () => {
    if (availableCount === 0) return;

    // Fisher-Yates shuffle algorithm to guarantee unbiased random selection
    const pool = [...matchingQuestions];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    const countToTake = Math.min(questionCount, pool.length);
    const selected = pool.slice(0, countToTake);

    let title = language === 'ne' ? 'अनुकूलित कृषि अभ्यास' : 'Custom Agriculture Practice';
    if (selectedSubjectId !== 'all') {
      const subj = subjects.find(s => s.id === selectedSubjectId);
      if (subj) title = language === 'ne' ? subj.nameNepali : subj.nameEnglish;
    }

    // Allocate roughly 0.9 minutes per question (standard PSC ratio)
    const duration = Math.max(5, Math.round(countToTake * 0.9));

    onStartCustomExam(selected, title, duration);
  };

  return (
    <div className="max-w-2xl mx-auto pb-16 space-y-5 animate-in fade-in duration-200">
      
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            {t.customPractice}
          </h1>
          <p className="text-xs text-slate-500">
            {language === 'ne' ? 'आफ्नो आवश्यकता अनुसार विषय, शीर्षक र प्रश्न संख्या छानेर अभ्यास गर्नुहोस्।' : 'Customize subject, topic, difficulty, and question count.'}
          </p>
        </div>
      </div>

      {/* Main Settings Card */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm space-y-5">
        
        {/* Subject Selection */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            १. {t.selectSubject}
          </label>
          <select
            value={selectedSubjectId}
            onChange={(e) => { setSelectedSubjectId(e.target.value); setSelectedTopicId('all'); }}
            className="w-full p-3 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 font-semibold text-slate-800"
          >
            <option value="all">
              {language === 'ne' ? '— सबै विषयहरू (All Subjects) —' : '— All Subjects —'}
            </option>
            {activeSubjects.map(sub => (
              <option key={sub.id} value={sub.id}>
                {language === 'ne' ? sub.nameNepali : sub.nameEnglish}
              </option>
            ))}
          </select>
        </div>

        {/* Topic Selection */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            २. {t.selectTopic}
          </label>
          <select
            value={selectedTopicId}
            onChange={(e) => setSelectedTopicId(e.target.value)}
            disabled={relevantTopics.length === 0}
            className="w-full p-3 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 font-semibold text-slate-800 disabled:opacity-50"
          >
            <option value="all">
              {language === 'ne' ? '— सबै शीर्षकहरू (All Topics) —' : '— All Topics —'}
            </option>
            {relevantTopics.map(top => (
              <option key={top.id} value={top.id}>
                {language === 'ne' ? top.nameNepali : top.nameEnglish}
              </option>
            ))}
          </select>
        </div>

        {/* Difficulty Level */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            ३. कठिनाइ स्तर (Difficulty)
          </label>
          <div className="grid grid-cols-4 gap-2">
            {[
              { id: 'all', label: 'सबै' },
              { id: 'easy', label: t.easy },
              { id: 'medium', label: t.medium },
              { id: 'hard', label: t.hard }
            ].map(d => (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelectedDifficulty(d.id)}
                className={`py-2 px-1 rounded-xl text-xs font-bold transition-all border ${
                  selectedDifficulty === d.id
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        {/* Question Type / Format */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            ४. {language === 'ne' ? 'प्रश्नको प्रकार' : 'Question Type'}
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'all', labelNe: 'सबै प्रकार (All)', labelEn: 'All Types' },
              { id: 'mcq', labelNe: 'नियमित वस्तुगत', labelEn: 'Standard MCQ' },
              { id: 'previous', labelNe: 'विगत लोकसेवा', labelEn: 'Past PSC Exams' }
            ].map(typeItem => (
              <button
                key={typeItem.id}
                type="button"
                onClick={() => setSelectedQuestionType(typeItem.id)}
                className={`py-2 px-1 rounded-xl text-xs font-bold transition-all border ${
                  selectedQuestionType === typeItem.id
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {language === 'ne' ? typeItem.labelNe : typeItem.labelEn}
              </button>
            ))}
          </div>
        </div>

        {/* Language Preference */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            ५. {language === 'ne' ? 'भाषा प्राथमिकता' : 'Language Mode'}
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'all', labelNe: 'दुवै भाषा (All)', labelEn: 'All (Bilingual)' },
              { id: 'ne', labelNe: 'नेपाली मात्र', labelEn: 'Nepali Only' },
              { id: 'en', labelNe: 'अंग्रेजी सहित', labelEn: 'English Available' },
            ].map(l => (
              <button
                key={l.id}
                type="button"
                onClick={() => setSelectedLangMode(l.id as any)}
                className={`py-2 px-1 rounded-xl text-xs font-bold transition-all border ${
                  selectedLangMode === l.id
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {language === 'ne' ? l.labelNe : l.labelEn}
              </button>
            ))}
          </div>
        </div>

        {/* Number of Questions Slider / Chips */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              ६. {t.numberOfQuestions}
            </label>
            <span className="text-sm font-extrabold text-emerald-800">
              {Math.min(questionCount, Math.max(1, availableCount))} {language === 'ne' ? 'प्रश्नहरू' : 'Qs'}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {[10, 20, 30, 50].map(cnt => (
              <button
                key={cnt}
                type="button"
                onClick={() => setQuestionCount(cnt)}
                className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                  questionCount === cnt
                    ? 'bg-emerald-50 border-emerald-600 text-emerald-900 font-extrabold ring-1 ring-emerald-600'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {cnt} प्रश्न
              </button>
            ))}
          </div>
        </div>

        {/* Available questions feedback box */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>छानिएका मापदण्ड अनुसार उपलब्ध प्रश्नहरू:</span>
          </div>
          <span className="text-sm font-black text-emerald-800 px-2 py-0.5 rounded-lg bg-emerald-100">
            {availableCount}
          </span>
        </div>

        {/* Start Button */}
        <button
          onClick={handleStart}
          disabled={availableCount === 0}
          className="w-full py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm transition-all"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{t.startPractice}</span>
        </button>

      </div>

    </div>
  );
};
