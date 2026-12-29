import React, { useState } from 'react';
import { Flag, X, CheckCircle2, AlertTriangle, Send } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { MCQQuestion, QuestionReport } from '../types';
import { saveQuestionReport } from '../services/storageService';

interface QuestionReportModalProps {
  isOpen: boolean;
  question: MCQQuestion | null;
  onClose: () => void;
}

export const QuestionReportModal: React.FC<QuestionReportModalProps> = ({
  isOpen,
  question,
  onClose
}) => {
  const { language } = useLanguage();
  const { user } = useAuth();

  const [reason, setReason] = useState<QuestionReport['reason']>('wrong_answer');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen || !question) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const report: QuestionReport = {
        id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        questionId: question.id,
        questionNepali: question.questionNepali,
        userId: user?.uid || 'anonymous',
        userEmail: user?.email || 'unregistered_user',
        reason,
        comment: comment.trim(),
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await saveQuestionReport(report);
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        setComment('');
        onClose();
      }, 1800);
    } catch (err) {
      console.error('Error reporting question:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div 
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl w-full max-w-md border border-slate-200 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
      >
        {/* Modal Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-amber-50/50">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
            <div className="p-1.5 rounded-lg bg-amber-100 text-amber-800">
              <Flag className="w-4 h-4" />
            </div>
            <span>{language === 'ne' ? 'प्रश्न त्रुटि रिपोर्ट गर्नुहोस्' : 'Report Question Error'}</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        {submitted ? (
          <div className="p-8 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto animate-bounce" />
            <h3 className="font-bold text-slate-800 text-base">
              {language === 'ne' ? 'धन्यवाद! तपाईंको रिपोर्ट दर्ता भयो।' : 'Thank you! Report submitted.'}
            </h3>
            <p className="text-xs text-slate-500">
              {language === 'ne' ? 'प्रशासकले यस प्रश्नको जाँच गरी आवश्यक संशोधन गर्नुहुनेछ।' : 'The administrator will review and verify this question.'}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {/* Question Snippet */}
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-700 font-medium line-clamp-3">
              <span className="font-bold text-slate-900 block mb-1">प्रश्न:</span>
              {language === 'ne' ? question.questionNepali : question.questionEnglish}
            </div>

            {/* Reason Selection */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                {language === 'ne' ? 'त्रुटिको प्रकार छान्नुहोस्:' : 'Select Error Reason:'}
              </label>
              <div className="space-y-1.5">
                {[
                  { id: 'wrong_answer', labelNe: 'गलत सही उत्तर चिन्ह लगाइएको छ', labelEn: 'Wrong correct answer specified' },
                  { id: 'typo', labelNe: 'हिज्जे वा भाषामा त्रुटि छ', labelEn: 'Typo or translation error' },
                  { id: 'duplicate', labelNe: 'यो प्रश्न दोहोरिएको छ', labelEn: 'Duplicate question' },
                  { id: 'incorrect_explanation', labelNe: 'व्याख्या वा सन्दर्भ गलत छ', labelEn: 'Incorrect explanation/source' },
                  { id: 'other', labelNe: 'अन्य समस्या', labelEn: 'Other problem' },
                ].map(item => (
                  <label
                    key={item.id}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                      reason === item.id 
                        ? 'bg-amber-50/80 border-amber-400 text-amber-950 font-bold' 
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="report_reason"
                      checked={reason === item.id}
                      onChange={() => setReason(item.id as any)}
                      className="text-amber-600 focus:ring-amber-500"
                    />
                    <span>{language === 'ne' ? item.labelNe : item.labelEn}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Optional Comment */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {language === 'ne' ? 'थप स्पष्टिकरण (ऐच्छिक):' : 'Additional explanation (optional):'}
              </label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={language === 'ne' ? 'सहि उत्तर वा आधिकारिक सन्दर्भ उल्लेख गर्नुहोस्...' : 'Specify correct answer or reference...'}
                rows={3}
                className="w-full p-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:border-amber-500 focus:ring-1 focus:ring-amber-500 text-slate-800"
              />
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                {language === 'ne' ? 'रद्द गर्नुहोस्' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-2 rounded-xl bg-[#2D4A22] hover:bg-[#233a1a] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'पठाउँदै...' : (language === 'ne' ? 'रिपोर्ट पठाउनुहोस्' : 'Send Report')}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
