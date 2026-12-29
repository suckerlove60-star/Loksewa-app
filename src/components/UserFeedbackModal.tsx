import React, { useState } from 'react';
import { MessageSquare, X, CheckCircle2, Send, HeartHandshake } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { UserFeedback } from '../types';
import { saveFeedback } from '../services/storageService';

interface UserFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UserFeedbackModal: React.FC<UserFeedbackModalProps> = ({
  isOpen,
  onClose
}) => {
  const { language } = useLanguage();
  const { user } = useAuth();

  const [name, setName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [type, setType] = useState<UserFeedback['type']>('feedback');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    setSubmitting(true);
    try {
      const feedback: UserFeedback = {
        id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        userId: user?.uid,
        name: name.trim() || 'शुभचिन्तक',
        email: email.trim(),
        type,
        message: message.trim(),
        status: 'new',
        createdAt: new Date().toISOString()
      };

      await saveFeedback(feedback);
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        setMessage('');
        onClose();
      }, 1800);
    } catch (err) {
      console.error('Error saving feedback:', err);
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
        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-[#F5F7F2]">
          <div className="flex items-center gap-2 text-[#2D4A22] font-bold text-sm">
            <div className="p-1.5 rounded-lg bg-[#E8EDE4] text-[#2D4A22]">
              <MessageSquare className="w-4 h-4" />
            </div>
            <span>{language === 'ne' ? 'प्रतिक्रिया तथा सुझाव' : 'Feedback & Suggestions'}</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        {submitted ? (
          <div className="p-8 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto animate-bounce" />
            <h3 className="font-bold text-slate-800 text-base">
              {language === 'ne' ? 'तपाईंको अमूल्य सुझाव प्राप्त भयो!' : 'Thank you for your feedback!'}
            </h3>
            <p className="text-xs text-slate-500">
              {language === 'ne' ? 'हामी एपलाई थप उत्कृष्ट बनाउन तपाईंको सुझाव कार्यान्वयन गर्नेछौं।' : 'We appreciate your input to make Agriculture Loksewa better.'}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {language === 'ne' ? 'प्रतिक्रियाको प्रकार:' : 'Type:'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'feedback', labelNe: 'सामान्य प्रतिक्रिया', labelEn: 'General Feedback' },
                  { id: 'suggestion', labelNe: 'सुझाव / नयाँ विचार', labelEn: 'Suggestion' },
                  { id: 'bug', labelNe: 'प्राविधिक समस्या', labelEn: 'Technical Bug' },
                  { id: 'general', labelNe: 'अन्य सोधपुछ', labelEn: 'General Inquiry' },
                ].map(t => (
                  <button
                    type="button"
                    key={t.id}
                    onClick={() => setType(t.id as any)}
                    className={`p-2 rounded-xl text-xs font-semibold border text-left transition-all ${
                      type === t.id 
                        ? 'bg-[#2D4A22] text-white border-[#2D4A22]' 
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {language === 'ne' ? t.labelNe : t.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {language === 'ne' ? 'नाम' : 'Your Name'}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="तपाईंको नाम"
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {language === 'ne' ? 'इमेल' : 'Email'}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@domain.com"
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {language === 'ne' ? 'सन्देश / विवरण:' : 'Message / Details:'}
              </label>
              <textarea
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={language === 'ne' ? 'आफ्नो विचार वा समस्या स्पष्ट लेख्नुहोस्...' : 'Share your thoughts, suggestions, or issues...'}
                rows={4}
                className="w-full p-3 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:border-[#4A7C44] focus:ring-1 focus:ring-[#4A7C44] text-slate-800"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                {language === 'ne' ? 'रद्द गर्नुहोस्' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl bg-[#2D4A22] hover:bg-[#233a1a] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'पठाउँदै...' : (language === 'ne' ? 'पेश गर्नुहोस्' : 'Submit')}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
