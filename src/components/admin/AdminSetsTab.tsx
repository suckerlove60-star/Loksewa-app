import React, { useState } from 'react';
import { 
  Plus, Edit, Trash2, CheckCircle2, AlertTriangle, 
  ChevronDown, ChevronUp, Sparkles, Layers, Clock,
  FileQuestion, Save, X, ArrowRight, BookOpen
} from 'lucide-react';
import { PracticeSet, MCQQuestion } from '../../types';
import { 
  savePracticeSet, deletePracticeSet, 
  assignQuestionsToSet, autoAssignQuestionsToSet 
} from '../../services/storageService';
import { useLanguage } from '../../context/LanguageContext';

interface AdminSetsTabProps {
  sets: PracticeSet[];
  questions: MCQQuestion[];
  onRefreshData: () => void;
  onOpenQuestionEditor: (q: Partial<MCQQuestion>) => void;
}

export const AdminSetsTab: React.FC<AdminSetsTabProps> = ({
  sets,
  questions,
  onRefreshData,
  onOpenQuestionEditor
}) => {
  const { language } = useLanguage();
  const [editingSet, setEditingSet] = useState<Partial<PracticeSet> | null>(null);
  const [expandedSetId, setExpandedSetId] = useState<string | null>(null);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Unassigned active questions count
  const unassignedActiveQuestions = questions.filter(q => q.active && !q.setId);
  const completeSetsCount = sets.filter(s => {
    const count = questions.filter(q => q.setId === s.id && q.active).length;
    return count >= (s.targetQuestionCount || 50);
  }).length;

  const handleSaveSet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSet?.titleNepali) return;

    try {
      setLoadingAction('save');
      const setNumber = Number(editingSet.setNumber) || (sets.length + 1);
      const setObj: PracticeSet = {
        id: editingSet.id || `set-${setNumber}`,
        setNumber,
        titleNepali: editingSet.titleNepali,
        titleEnglish: editingSet.titleEnglish || editingSet.titleNepali,
        descriptionNepali: editingSet.descriptionNepali || '',
        descriptionEnglish: editingSet.descriptionEnglish || '',
        targetQuestionCount: Number(editingSet.targetQuestionCount) || 50,
        durationMinutes: Number(editingSet.durationMinutes) || 45,
        active: editingSet.active !== undefined ? editingSet.active : true,
        createdAt: editingSet.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await savePracticeSet(setObj);
      setEditingSet(null);
      setStatusMessage({ 
        text: `सेट सफलतापूर्वक सुरक्षित गरियो (${setObj.titleNepali})।`, 
        type: 'success' 
      });
      onRefreshData();
    } catch (err: any) {
      setStatusMessage({ text: `त्रुटि: ${err.message}`, type: 'error' });
    } finally {
      setLoadingAction(null);
    }
  };

  const handleDeleteSet = async (id: string, title: string) => {
    if (!confirm(`के तपाईं निश्चित हुनुहुन्छ कि सेट "${title}" मेटाउन चाहनुहुन्छ? यस सेटमा रहेका प्रश्नहरू हट्ने छैनन्, केवल सेटबाट अनअसाइन हुनेछन्।`)) {
      return;
    }
    try {
      setLoadingAction(`del-${id}`);
      await deletePracticeSet(id);
      setStatusMessage({ text: 'सेट सफलतापूर्वक हटाइयो।', type: 'success' });
      onRefreshData();
    } catch (err: any) {
      setStatusMessage({ text: `त्रुटि: ${err.message}`, type: 'error' });
    } finally {
      setLoadingAction(null);
    }
  };

  const handleToggleActive = async (s: PracticeSet) => {
    try {
      await savePracticeSet({
        ...s,
        active: !s.active,
        updatedAt: new Date().toISOString()
      });
      onRefreshData();
    } catch (e: any) {
      alert(`त्रुटि: ${e.message}`);
    }
  };

  const handleAutoFill = async (setId: string, limit = 50) => {
    try {
      setLoadingAction(`autofill-${setId}`);
      const count = await autoAssignQuestionsToSet(setId, limit);
      if (count > 0) {
        setStatusMessage({
          text: `सफलतापूर्वक ${count} वटा प्रश्न यस सेटमा तोकियो!`,
          type: 'success'
        });
        onRefreshData();
      } else {
        setStatusMessage({
          text: 'सेटमा तोक्नका लागि कुनै अतिरिक्त सक्रिय प्रश्न भेटिएन। पहिले नयाँ प्रश्न थप्नुहोस् वा आयात गर्नुहोस्।',
          type: 'error'
        });
      }
    } catch (err: any) {
      setStatusMessage({ text: `त्रुटि: ${err.message}`, type: 'error' });
    } finally {
      setLoadingAction(null);
    }
  };

  const handleRemoveQuestionFromSet = async (questionId: string) => {
    try {
      await assignQuestionsToSet([questionId], null);
      onRefreshData();
    } catch (err: any) {
      alert(`त्रुटि: ${err.message}`);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Title & Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-emerald-700" />
            <h2 className="text-base font-black text-slate-900">
              दैनिक अभ्यास सेट व्यवस्थापन (Set-wise Practice Management)
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            प्रत्येक सेटमा लोकसेवा आयोग मापदण्ड अनुसार ठीक ५० वटा MCQs व्यवस्थापन गर्नुहोस्।
          </p>
        </div>

        <button
          onClick={() => setEditingSet({
            setNumber: sets.length + 1,
            targetQuestionCount: 50,
            durationMinutes: 45,
            active: true
          })}
          className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>नयाँ सेट थप्नुहोस् (+ Add Set)</span>
        </button>
      </div>

      {/* Overview Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] text-slate-500 font-medium">कुल अभ्यास सेटहरू</div>
          <div className="text-lg font-black text-slate-800 mt-0.5">{sets.length} वटा</div>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] text-slate-500 font-medium">पूर्ण ५०-प्रश्न सेटहरू</div>
          <div className="text-lg font-black text-emerald-700 mt-0.5 flex items-center gap-1">
            <span>{completeSetsCount} वटा</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" />
          </div>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] text-slate-500 font-medium">सेटमा तोकिएका MCQs</div>
          <div className="text-lg font-black text-slate-800 mt-0.5">
            {questions.filter(q => q.setId).length} वटा
          </div>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] text-slate-500 font-medium">सेट तोकिन बाँकी प्रश्नहरू</div>
          <div className="text-lg font-black text-amber-700 mt-0.5">
            {unassignedActiveQuestions.length} वटा
          </div>
        </div>
      </div>

      {/* Feedback Message */}
      {statusMessage && (
        <div className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
          statusMessage.type === 'success' 
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
            : 'bg-rose-50 border-rose-200 text-rose-900'
        }`}>
          <span>{statusMessage.text}</span>
          <button 
            onClick={() => setStatusMessage(null)}
            className="p-1 hover:bg-black/5 rounded-lg"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Sets List */}
      <div className="space-y-3">
        {sets.length === 0 ? (
          <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center space-y-2">
            <Layers className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-bold text-slate-700">कुनै अभ्यास सेट भेटिएन।</p>
            <p className="text-xs text-slate-500">
              माथिको बटन क्लिक गरेर Set 1, Set 2 सिर्जना गर्नुहोस् र ५० वटा प्रश्न तोक्नुहोस्।
            </p>
          </div>
        ) : (
          sets.map(s => {
            const setQuestions = questions.filter(q => q.setId === s.id);
            const activeSetQuestions = setQuestions.filter(q => q.active);
            const target = s.targetQuestionCount || 50;
            const isFull = setQuestions.length >= target;
            const isExpanded = expandedSetId === s.id;
            const percent = Math.min(100, Math.round((setQuestions.length / target) * 100));

            return (
              <div 
                key={s.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden transition-all"
              >
                {/* Main Card Row */}
                <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-900 text-white text-xs font-black">
                        सेट {s.setNumber}
                      </span>

                      {isFull ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                          पूर्ण सेट ({setQuestions.length}/{target} प्रश्न)
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                          अपूर्ण ({setQuestions.length}/{target} प्रश्न • {target - setQuestions.length} थप्न बाँकी)
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleToggleActive(s)}
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full cursor-pointer transition-colors ${
                          s.active 
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100' 
                            : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
                        }`}
                        title="सक्रिय वा निष्क्रिय गर्नुहोस्"
                      >
                        {s.active ? 'सक्रिय (Active)' : 'निष्क्रिय (Hidden)'}
                      </button>

                      <span className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {s.durationMinutes || 45} मिनेट
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900">{s.titleNepali}</h3>
                    {s.titleEnglish && s.titleEnglish !== s.titleNepali && (
                      <p className="text-xs text-slate-500">{s.titleEnglish}</p>
                    )}

                    {/* Mini Progress Bar */}
                    <div className="mt-2.5 flex items-center gap-3">
                      <div className="flex-1 max-w-xs bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-300 ${
                            isFull ? 'bg-emerald-600' : 'bg-amber-500'
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-bold text-slate-600">
                        {percent}% पूरा
                      </span>
                    </div>
                  </div>

                  {/* Actions Group */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    {!isFull && unassignedActiveQuestions.length > 0 && (
                      <button
                        onClick={() => handleAutoFill(s.id, target)}
                        disabled={loadingAction === `autofill-${s.id}`}
                        className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                        title="उपलब्ध सक्रिय प्रश्नहरूबाट यो सेट पूरा गर्नुहोस्"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                        <span>५० प्रश्न स्वत: तोक्नुहोस्</span>
                      </button>
                    )}

                    <button
                      onClick={() => onOpenQuestionEditor({
                        setId: s.id,
                        setOrder: setQuestions.length + 1,
                        active: true
                      })}
                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      title="यस सेटमा नयाँ प्रश्न थप्नुहोस्"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>प्रश्न थप्नुहोस्</span>
                    </button>

                    <button
                      onClick={() => setExpandedSetId(isExpanded ? null : s.id)}
                      className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <span>प्रश्नहरू ({setQuestions.length})</span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    <button
                      onClick={() => setEditingSet(s)}
                      className="p-2 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                      title="सेट सम्पादन गर्नुहोस्"
                    >
                      <Edit className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleDeleteSet(s.id, s.titleNepali)}
                      disabled={loadingAction === `del-${s.id}`}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="सेट मेटाउनुहोस्"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Expanded Assigned Questions List */}
                {isExpanded && (
                  <div className="border-t border-slate-100 bg-slate-50/70 p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-600 px-1 font-semibold">
                      <span>यस सेटका तोकिएका प्रश्नहरू ({setQuestions.length} वटा)</span>
                      <span>लक्षित संख्या: {target} MCQs</span>
                    </div>

                    {setQuestions.length === 0 ? (
                      <div className="p-4 bg-white rounded-xl border border-slate-200 text-center text-xs text-slate-500">
                        यस सेटमा हाल कुनै प्रश्न तोकिएको छैन।
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
                        {setQuestions
                          .sort((a, b) => (a.setOrder || 0) - (b.setOrder || 0))
                          .map((q, idx) => (
                            <div 
                              key={q.id}
                              className="p-2.5 bg-white rounded-xl border border-slate-200 text-xs flex items-center justify-between gap-2 shadow-2xs hover:border-slate-300"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="w-6 h-6 rounded-md bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-[10px] shrink-0">
                                  #{q.setOrder || idx + 1}
                                </span>
                                <div className="truncate">
                                  <p className="font-semibold text-slate-900 truncate">
                                    {q.questionNepali}
                                  </p>
                                  <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                                    <span className="font-bold text-emerald-700">उत्तर: {q.correctAnswer}</span>
                                    <span>•</span>
                                    <span>{q.difficulty}</span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  onClick={() => onOpenQuestionEditor(q)}
                                  className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg cursor-pointer"
                                  title="प्रश्न सम्पादन गर्नुहोस्"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleRemoveQuestionFromSet(q.id)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                                  title="यस सेटबाट हटाउनुहोस्"
                                >
                                  <X className="w-3.5 h-3.5" />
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
          })
        )}
      </div>

      {/* Modal for Creating / Editing a Practice Set */}
      {editingSet && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-emerald-700" />
                <h3 className="text-base font-bold text-slate-900">
                  {editingSet.id ? 'अभ्यास सेट सम्पादन गर्नुहोस्' : 'नयाँ अभ्यास सेट सिर्जना गर्नुहोस्'}
                </h3>
              </div>
              <button 
                onClick={() => setEditingSet(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSet} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    सेट नम्बर (Set Number) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={editingSet.setNumber || ''}
                    onChange={(e) => setEditingSet({ ...editingSet, setNumber: parseInt(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-bold text-sm bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    लक्षित प्रश्न संख्या (Target MCQs)
                  </label>
                  <input
                    type="number"
                    required
                    min={10}
                    max={100}
                    value={editingSet.targetQuestionCount || 50}
                    onChange={(e) => setEditingSet({ ...editingSet, targetQuestionCount: parseInt(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-bold text-sm bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  सेटको शीर्षक (नेपालीमा) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="उदा: दैनिक अभ्यास सेट १ (कृषि लोकसेवा ५० प्रश्न मोडल)"
                  value={editingSet.titleNepali || ''}
                  onChange={(e) => setEditingSet({ ...editingSet, titleNepali: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  सेटको शीर्षक (English)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Daily Practice Set 1 (Agri Loksewa 50 MCQs)"
                  value={editingSet.titleEnglish || ''}
                  onChange={(e) => setEditingSet({ ...editingSet, titleEnglish: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  विवरण / पाठ्यक्रम सन्दर्भ (नेपालीमा)
                </label>
                <textarea
                  rows={2}
                  placeholder="लोकसेवा आयोग प्रा.स./ना.प्रा.स. तथा अधिकृत तहको पाठ्यक्रम अनुसारका ५० प्रश्नहरू..."
                  value={editingSet.descriptionNepali || ''}
                  onChange={(e) => setEditingSet({ ...editingSet, descriptionNepali: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    समय सीमा (मिनेटमा)
                  </label>
                  <input
                    type="number"
                    required
                    min={5}
                    max={180}
                    value={editingSet.durationMinutes || 45}
                    onChange={(e) => setEditingSet({ ...editingSet, durationMinutes: parseInt(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    स्थिति (Status)
                  </label>
                  <select
                    value={editingSet.active !== false ? 'true' : 'false'}
                    onChange={(e) => setEditingSet({ ...editingSet, active: e.target.value === 'true' })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                  >
                    <option value="true">सक्रिय (विद्यार्थीहरूले देख्ने)</option>
                    <option value="false">अप्रकाशित / तयारीमा (Hidden)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingSet(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={loadingAction === 'save'}
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold shadow-xs cursor-pointer"
                >
                  {loadingAction === 'save' ? 'सुरक्षित गर्दै...' : 'सेट सुरक्षित गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
