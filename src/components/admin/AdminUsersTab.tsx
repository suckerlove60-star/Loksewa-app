import React, { useState, useEffect } from 'react';
import { 
  Users, Shield, User, Search, RefreshCw, 
  CheckCircle2, AlertCircle 
} from 'lucide-react';
import { UserProfile, UserRole } from '../../types';
import { getAllUsers, updateUserRole } from '../../services/storageService';
import { useAuth } from '../../context/AuthContext';

export const AdminUsersTab: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const list = await getAllUsers();
      setUsers(list);
    } catch (e) {
      console.warn('Error fetching users:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleRole = async (targetUser: UserProfile) => {
    const newRole: UserRole = targetUser.role === 'admin' ? 'user' : 'admin';
    const confirmText = newRole === 'admin' 
      ? `के तपाईं ${targetUser.displayName || targetUser.email} लाई 'Admin' अधिकार दिन चाहनुहुन्छ?`
      : `के तपाईं ${targetUser.displayName || targetUser.email} को 'Admin' अधिकार हटाउन चाहनुहुन्छ?`;

    if (confirm(confirmText)) {
      await updateUserRole(targetUser.uid, newRole);
      setActionMsg(`${targetUser.email} को भूमिका ${newRole.toUpperCase()} बनाइयो।`);
      setTimeout(() => setActionMsg(null), 3000);
      fetchUsers();
    }
  };

  const filtered = users.filter(u => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (u.displayName || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.role || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-700" />
            <span>प्रयोगकर्ता व्यवस्थापन (Users & Roles)</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
              {users.length}
            </span>
          </h2>
          <p className="text-xs text-slate-500">
            प्रणालीका दर्ता भएका प्रयोगकर्ताहरू हेर्नुहोस् तथा व्यवस्थापक (Admin) भूमिका निर्धारण गर्नुहोस्।
          </p>
        </div>

        <button
          onClick={fetchUsers}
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

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="प्रयोगकर्ता खोज्नुहोस् (नाम वा इमेल)..."
          className="w-full pl-9 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-xs focus:border-emerald-600 focus:outline-hidden"
        />
      </div>

      {/* Users List */}
      <div className="space-y-2.5">
        {loading ? (
          <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-xs text-slate-500">
            प्रयोगकर्ता सूची लोड हुँदैछ...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-xs text-slate-500">
            कुनै प्रयोगकर्ता फेला परेन।
          </div>
        ) : (
          filtered.map(u => {
            const isSelf = currentUser?.uid === u.uid;

            return (
              <div
                key={u.uid}
                className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-sm shrink-0 ${
                    u.role === 'admin' 
                      ? 'bg-purple-100 text-purple-900 border border-purple-200' 
                      : 'bg-slate-100 text-slate-700'
                  }`}>
                    {u.role === 'admin' ? <Shield className="w-5 h-5" /> : <User className="w-5 h-5" />}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">
                        {u.displayName || 'Unnamed User'}
                      </span>
                      {isSelf && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                          तपाईं (You)
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">{u.email}</div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                  <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                    u.role === 'admin' 
                      ? 'bg-purple-100 text-purple-900 border border-purple-200' 
                      : 'bg-slate-100 text-slate-700'
                  }`}>
                    {u.role}
                  </span>

                  <button
                    onClick={() => handleToggleRole(u)}
                    disabled={isSelf}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                      u.role === 'admin'
                        ? 'bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-700'
                        : 'bg-purple-50 text-purple-800 border border-purple-200 hover:bg-purple-100'
                    }`}
                  >
                    {u.role === 'admin' ? 'हटाउनुहोस् (Demote)' : 'व्यवस्थापक बनाउनुहोस् (Make Admin)'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
