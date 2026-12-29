import React, { useState, useEffect } from 'react';
import { 
  ClipboardList, Search, RefreshCw, Clock, 
  Shield, FileText, Database, Settings 
} from 'lucide-react';
import { AdminLog } from '../../types';
import { getAdminLogs } from '../../services/storageService';

export const AdminLogsTab: React.FC = () => {
  const [logs, setLogs] = useState<AdminLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const data = await getAdminLogs();
      setLogs(data);
    } catch (e) {
      console.warn('Error fetching logs:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter(log => {
    if (filterType !== 'all' && log.targetType !== filterType) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (log.action || '').toLowerCase().includes(q) ||
      (log.adminEmail || '').toLowerCase().includes(q) ||
      (log.details || '').toLowerCase().includes(q)
    );
  });

  const getTargetIcon = (type: AdminLog['targetType']) => {
    switch (type) {
      case 'question': return <FileText className="w-4 h-4 text-emerald-600" />;
      case 'subject':
      case 'topic': return <Database className="w-4 h-4 text-blue-600" />;
      case 'user': return <Shield className="w-4 h-4 text-purple-600" />;
      case 'settings': return <Settings className="w-4 h-4 text-amber-600" />;
      default: return <Clock className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-emerald-700" />
            <span>व्यवस्थापक कार्य विवरण (Admin Activity Logs)</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
              {logs.length}
            </span>
          </h2>
          <p className="text-xs text-slate-500">
            प्रणालीमा सामग्री थप, परिमार्जन वा विलोपन गरिएका सबै आधिकारिक कार्यहरूको अडिट लग।
          </p>
        </div>

        <button
          onClick={fetchLogs}
          className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-2xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>ताजा गर्नुहोस्</span>
        </button>
      </div>

      {/* Filter and Search */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="लग विवरण खोज्नुहोस् (कार्य, इमेल, विवरण)..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-xs focus:border-emerald-600 focus:outline-hidden"
          />
        </div>

        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="p-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700"
        >
          <option value="all">सबै कार्यहरू (All Targets)</option>
          <option value="question">प्रश्नहरू (Questions)</option>
          <option value="subject">विषयहरू (Subjects)</option>
          <option value="topic">शीर्षकहरू (Topics)</option>
          <option value="material">अध्ययन सामग्री (Materials)</option>
          <option value="paper">विगतका प्रश्नपत्र (Past Papers)</option>
          <option value="notice">सूचनाहरू (Notices)</option>
          <option value="user">प्रयोगकर्ता (Users)</option>
          <option value="import">आयात (Import)</option>
          <option value="settings">सेटिङ (Settings)</option>
        </select>
      </div>

      {/* Logs Table / Card List */}
      <div className="space-y-2">
        {loading ? (
          <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-xs text-slate-500">
            लग विवरण लोड हुँदैछ...
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-xs text-slate-500">
            कुनै अडिट लग भेटिएन।
          </div>
        ) : (
          filteredLogs.map(log => (
            <div
              key={log.id}
              className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs flex items-start gap-3 text-xs"
            >
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 shrink-0 mt-0.5">
                {getTargetIcon(log.targetType)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                  <span className="font-bold text-slate-900">{log.action}</span>
                  <span className="text-[10px] text-slate-400">
                    {new Date(log.createdAt).toLocaleString('ne-NP')}
                  </span>
                </div>

                {log.details && (
                  <p className="text-slate-600 bg-slate-50 p-2 rounded-lg text-[11px] mb-1">
                    {log.details}
                  </p>
                )}

                <div className="flex items-center gap-2 text-[10px] text-slate-400">
                  <span>प्रशासक: <strong className="text-slate-700">{log.adminEmail}</strong></span>
                  <span>•</span>
                  <span className="uppercase font-semibold text-slate-500">{log.targetType}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
