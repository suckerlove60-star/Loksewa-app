import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, Trash2, CheckCircle2, Clock, 
  Search, RefreshCw, Filter, Mail, User 
} from 'lucide-react';
import { UserFeedback } from '../../types';
import { getUserFeedbacks, updateUserFeedbackStatus, deleteUserFeedback } from '../../services/storageService';
import { useLanguage } from '../../context/LanguageContext';

export const AdminFeedbackTab: React.FC = () => {
  const { language } = useLanguage();
  const [feedbacks, setFeedbacks] = useState<UserFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const fetchFeedbacks = async () => {
    setLoading(true);
    try {
      const data = await getUserFeedbacks();
      setFeedbacks(data);
    } catch (e) {
      console.warn('Fetch feedbacks error:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedbacks();
  }, []);

  const handleStatusChange = async (id: string, status: UserFeedback['status']) => {
    await updateUserFeedbackStatus(id, status);
    setActionMsg(`स्थिति अद्यावधिक गरियो: ${status}`);
    setTimeout(() => setActionMsg(null), 3000);
    fetchFeedbacks();
  };

  const handleDelete = async (id: string) => {
    if (confirm('के तपाईं यो प्रतिक्रिया मेटाउन चाहनुहुन्छ?')) {
      await deleteUserFeedback(id);
      fetchFeedbacks();
    }
  };

  const filtered = feedbacks.filter(f => {
    if (typeFilter !== 'all' && f.type !== typeFilter) return false;
    if (statusFilter !== 'all' && f.status !== statusFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (f.subject || '').toLowerCase().includes(q) ||
      (f.message || '').toLowerCase().includes(q) ||
      (f.userName || '').toLowerCase().includes(q) ||
      (f.userEmail || '').toLowerCase().includes(q)
    );
  });

  const getTypeBadge = (type: UserFeedback['type']) => {
    switch (type) {
      case 'bug':
        return <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">बग (Bug)</span>;
      case 'question_error':
        return <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">प्रश्न त्रुटि (Question Error)</span>;
      case 'content_request':
        return <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">सामग्री माग (Content Request)</span>;
      case 'general':
      default:
        return <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-200">सामान्य (General)</span>;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-emerald-700" />
            <span>प्रयोगकर्ता प्रतिक्रिया तथा सम्पर्क ({feedbacks.length})</span>
          </h2>
          <p className="text-xs text-slate-500">
            एप वा सामग्रीबारे प्रयोगकर्ताहरूले पठाएका सुझाव, गुनासो र अनुरोधहरू।
          </p>
        </div>

        <button
          onClick={fetchFeedbacks}
          className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-2xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>ताजा गर्नुहोस्</span>
        </button>
      </div>

      {actionMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{actionMsg}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="प्रतिक्रिया खोज्नुहोस् (नाम, इमेल, विषय, सन्देश)..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-xs focus:border-emerald-600 focus:outline-hidden"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="p-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700"
          >
            <option value="all">सबै प्रकार (All Types)</option>
            <option value="bug">बग (Bug Report)</option>
            <option value="question_error">प्रश्न त्रुटि (Question Error)</option>
            <option value="content_request">सामग्री अनुरोध (Content Request)</option>
            <option value="general">सामान्य प्रतिक्रिया (General)</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="p-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700"
          >
            <option value="all">सबै स्थिति (All Status)</option>
            <option value="new">नयाँ (New)</option>
            <option value="in_review">समीक्षाधीन (In Review)</option>
            <option value="resolved">समाधान भएको (Resolved)</option>
            <option value="archived">अभिलेख (Archived)</option>
          </select>
        </div>
      </div>

      {/* Feedbacks list */}
      <div className="space-y-3">
        {loading ? (
          <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-xs text-slate-500">
            प्रतिक्रियाहरू लोड हुँदैछन्...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-xs text-slate-500">
            कुनै प्रतिक्रिया फेला परेन।
          </div>
        ) : (
          filtered.map(item => (
            <div
              key={item.id}
              className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {getTypeBadge(item.type)}
                  <span className="text-xs font-bold text-slate-900">{item.subject}</span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {new Date(item.createdAt).toLocaleString('ne-NP')}
                </span>
              </div>

              {/* Message text */}
              <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                {item.message}
              </p>

              {/* User meta */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <div className="flex items-center gap-3">
                  {item.userName && (
                    <span className="flex items-center gap-1 font-semibold text-slate-700">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span>{item.userName}</span>
                    </span>
                  )}
                  {item.userEmail && (
                    <span className="flex items-center gap-1 text-slate-600">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>{item.userEmail}</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <select
                    value={item.status}
                    onChange={(e) => handleStatusChange(item.id, e.target.value as any)}
                    className="p-1 rounded text-[11px] font-bold border border-slate-200 bg-white"
                  >
                    <option value="new">नयाँ (New)</option>
                    <option value="in_review">समीक्षाधीन (In Review)</option>
                    <option value="resolved">समाधान (Resolved)</option>
                    <option value="archived">अभिलेख (Archived)</option>
                  </select>

                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                    title="मेटाउनुहोस्"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
