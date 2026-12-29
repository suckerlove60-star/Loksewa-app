import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, CheckCircle, Clock, XCircle, Search, 
  ExternalLink, Edit, Filter, RefreshCw 
} from 'lucide-react';
import { QuestionReport, MCQQuestion } from '../../types';
import { getQuestionReports, updateQuestionReportStatus } from '../../services/storageService';
import { useLanguage } from '../../context/LanguageContext';

interface AdminReportsTabProps {
  questions: MCQQuestion[];
  onEditQuestion: (question: MCQQuestion) => void;
}

export const AdminReportsTab: React.FC<AdminReportsTabProps> = ({
  questions,
  onEditQuestion
}) => {
  const { language } = useLanguage();
  const [reports, setReports] = useState<QuestionReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'reviewed' | 'fixed' | 'rejected'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const data = await getQuestionReports();
      setReports(data);
    } catch (err) {
      console.warn('Error fetching reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleStatusChange = async (reportId: string, newStatus: QuestionReport['status']) => {
    await updateQuestionReportStatus(reportId, newStatus);
    setActionMsg(`स्थिति परिवर्तन गरियो: ${newStatus}`);
    setTimeout(() => setActionMsg(null), 3000);
    fetchReports();
  };

  const filteredReports = reports.filter(r => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const reason = r.reason.toLowerCase();
    const details = (r.details || '').toLowerCase();
    const email = (r.userEmail || '').toLowerCase();
    const qSnippet = (r.questionSnippet || '').toLowerCase();
    return reason.includes(q) || details.includes(q) || email.includes(q) || qSnippet.includes(q);
  });

  const getReasonLabel = (reason: QuestionReport['reason']) => {
    switch (reason) {
      case 'wrong_answer': return 'गलत उत्तर (Wrong Answer)';
      case 'typo': return 'भाषा/हिज्जे त्रुटि (Typo)';
      case 'ambiguous': return 'अस्पष्ट प्रश्न (Ambiguous)';
      case 'wrong_explanation': return 'गलत व्याख्या (Wrong Explanation)';
      case 'other': return 'अन्य (Other)';
      default: return reason;
    }
  };

  const getStatusBadge = (status: QuestionReport['status']) => {
    switch (status) {
      case 'pending':
        return <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200">प्रतीक्षारत (Pending)</span>;
      case 'reviewed':
        return <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-900 border border-blue-200">समीक्षाधीन (Reviewed)</span>;
      case 'fixed':
        return <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200">सच्याइएको (Fixed)</span>;
      case 'rejected':
        return <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">अस्वीकृत (Rejected)</span>;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <span>प्रश्न त्रुटि रिपोर्टहरू (Question Error Reports)</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
              {reports.length}
            </span>
          </h2>
          <p className="text-xs text-slate-500">
            प्रयोगकर्ताहरूद्वारा परीक्षा र अभ्यास समीक्षाबाट पठाइएका रिपोर्टहरू।
          </p>
        </div>

        <button
          onClick={fetchReports}
          className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-2xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>ताजा गर्नुहोस्</span>
        </button>
      </div>

      {actionMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>{actionMsg}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="रिपोर्ट खोज्नुहोस् (कारण, विवरण, इमेल)..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-xs focus:border-emerald-600 focus:outline-hidden"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {(['all', 'pending', 'reviewed', 'fixed', 'rejected'] as const).map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                statusFilter === st
                  ? 'bg-emerald-800 text-white shadow-2xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {st === 'all' ? 'सबै' : st.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Reports List */}
      <div className="space-y-3">
        {loading ? (
          <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-xs text-slate-500">
            रिपोर्टहरू लोड हुँदैछन्...
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-xs text-slate-500">
            कुनै रिपोर्ट फेला परेन।
          </div>
        ) : (
          filteredReports.map(rep => {
            const relatedQ = questions.find(q => q.id === rep.questionId);

            return (
              <div
                key={rep.id}
                className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {getStatusBadge(rep.status)}
                    <span className="text-xs font-bold text-slate-800">
                      {getReasonLabel(rep.reason)}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {new Date(rep.createdAt).toLocaleString('ne-NP')}
                  </span>
                </div>

                {/* Question snippet */}
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    सम्बन्धित प्रश्न (ID: {rep.questionId})
                  </div>
                  <p className="font-semibold text-slate-900 line-clamp-2">
                    {rep.questionSnippet || relatedQ?.questionNepali || 'प्रश्न फेला परेन'}
                  </p>
                </div>

                {/* User Report Details */}
                <div className="text-xs text-slate-700 bg-amber-50/60 p-2.5 rounded-xl border border-amber-100">
                  <span className="font-bold text-amber-900 block mb-0.5">प्रयोगकर्ता विवरण:</span>
                  <p className="whitespace-pre-line">{rep.details}</p>
                  {rep.userEmail && (
                    <span className="text-[10px] text-amber-800/80 block mt-1">
                      द्वारा: {rep.userEmail}
                    </span>
                  )}
                </div>

                {/* Status Action buttons & Jump to Edit */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-slate-500">स्थिति:</span>
                    <button
                      onClick={() => handleStatusChange(rep.id, 'reviewed')}
                      className={`px-2 py-1 rounded text-[11px] font-bold ${rep.status === 'reviewed' ? 'bg-blue-200 text-blue-900' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                    >
                      Reviewed
                    </button>
                    <button
                      onClick={() => handleStatusChange(rep.id, 'fixed')}
                      className={`px-2 py-1 rounded text-[11px] font-bold ${rep.status === 'fixed' ? 'bg-emerald-200 text-emerald-900' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                    >
                      Fixed
                    </button>
                    <button
                      onClick={() => handleStatusChange(rep.id, 'rejected')}
                      className={`px-2 py-1 rounded text-[11px] font-bold ${rep.status === 'rejected' ? 'bg-rose-200 text-rose-900' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                    >
                      Reject
                    </button>
                  </div>

                  {relatedQ && (
                    <button
                      onClick={() => onEditQuestion(relatedQ)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1 shadow-2xs"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>प्रश्न सम्पादन गर्नुहोस्</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
