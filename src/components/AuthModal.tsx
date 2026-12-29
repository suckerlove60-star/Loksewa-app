import React, { useState, useEffect } from 'react';
import { X, Mail, Lock, User, AlertCircle, Shield, Check, Flame, Eye, EyeOff, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const reloadFirebaseApp = () => {
  try {
    window.location.reload();
  } catch (e) {
    console.error('Reload failed', e);
  }
};

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function formatFirebaseError(err: any, language: 'ne' | 'en'): string {
  const code = err?.code || '';
  const msg = err?.message || '';

  if (code === 'auth/api-key-not-valid') {
    return language === 'ne'
      ? 'Firebase API Key अमान्य छ वा अझै सक्रिय भएको छैन (auth/api-key-not-valid)। कृपया Firebase Console -> Project Settings मा API Key र Authentication सक्षम रहेको सुनिश्चित गर्नुहोस्।'
      : 'Firebase API key is invalid or not yet active (auth/api-key-not-valid). Please check Firebase Console -> Project Settings and ensure Authentication is enabled.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return language === 'ne' 
      ? 'इमेल वा पासवर्ड मिलेन। यदि तपाइँको खाता दर्ता भएको छैन भने कृपया "नयाँ खाता दर्ता" मा जानुहोस्।'
      : 'Invalid credentials. If you have not created an account yet, please switch to the "Register" tab.';
  }
  if (code === 'auth/email-already-in-use') {
    return language === 'ne'
      ? 'यो इमेल पहिले नै दर्ता भइसकेको छ। कृपया "लगइन" गर्नुहोस् वा पासवर्ड बिर्सनुभयो भने रिसेट गर्नुहोस्।'
      : 'This email is already in use. Please sign in or use "Forgot Password".';
  }
  if (code === 'auth/weak-password') {
    return language === 'ne'
      ? 'पासवर्ड कम्तीमा ६ अक्षरको हुनुपर्छ।'
      : 'Password must be at least 6 characters long.';
  }
  if (code === 'auth/invalid-email') {
    return language === 'ne'
      ? 'अमान्य इमेल ठेगाना। कृपया सही इमेल प्रविष्ट गर्नुहोस्।'
      : 'Invalid email address format.';
  }
  if (code === 'auth/operation-not-allowed') {
    return language === 'ne'
      ? 'Firebase Console मा Email/Password प्रमाणीकरण सुरु गरिएको छैन। कृपया Firebase Console -> Authentication -> Sign-in method मा Email/Password सक्षम गर्नुहोस्।'
      : 'Email/Password provider not enabled in Firebase Console. Please enable it under Authentication -> Sign-in method.';
  }
  if (code === 'auth/network-request-failed') {
    return language === 'ne'
      ? 'नेटवर्क जडान त्रुटि। कृपया इन्टरनेट जाँच गर्नुहोस्।'
      : 'Network connection failed. Please verify your internet connection.';
  }
  if (code === 'auth/too-many-requests') {
    return language === 'ne'
      ? 'धेरै पटक असफल प्रयास भयो। केही मिनेटपछि पुनः प्रयास गर्नुहोस्।'
      : 'Access temporarily blocked due to multiple failed login attempts. Try again later.';
  }

  return msg || 'Authentication failed. Please check credentials.';
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const { login, register, resetPassword, loginAsDemoAdmin, loginAsDemoStudent } = useAuth();
  const { language, t } = useLanguage();

  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Clear active error state when modal opens
  useEffect(() => {
    if (isOpen) {
      setError(null);
      setMessage(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClearError = () => {
    setError(null);
    setMessage(null);
  };

  const handleHardReload = () => {
    handleClearError();
    reloadFirebaseApp();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      if (isForgotPassword) {
        if (!email.trim()) throw new Error(language === 'ne' ? 'इमेल प्रविष्ट गर्नुहोस्' : 'Please enter your email');
        await resetPassword(email.trim());
        setMessage(language === 'ne' 
          ? 'पासवर्ड रिसेट लिङ्क इमेलमा पठाइयो। कृपया इनबक्स जाँच गर्नुहोस्।' 
          : 'Password reset link sent! Please check your email inbox.');
      } else if (activeTab === 'register') {
        if (!name.trim()) throw new Error(language === 'ne' ? 'कृपया पूरा नाम प्रविष्ट गर्नुहोस्' : 'Please enter your full name');
        if (!email.trim()) throw new Error(language === 'ne' ? 'इमेल प्रविष्ट गर्नुहोस्' : 'Please enter your email');
        if (password.length < 6) throw new Error(language === 'ne' ? 'पासवर्ड कम्तीमा ६ अक्षरको हुनुपर्छ' : 'Password must be at least 6 characters');
        
        await register(email.trim(), password, name.trim());
        onClose();
      } else {
        if (!email.trim()) throw new Error(language === 'ne' ? 'इमेल प्रविष्ट गर्नुहोस्' : 'Please enter your email');
        if (!password) throw new Error(language === 'ne' ? 'पासवर्ड प्रविष्ट गर्नुहोस्' : 'Please enter your password');
        
        await login(email.trim(), password);
        onClose();
      }
    } catch (err: any) {
      setError(formatFirebaseError(err, language));
    } finally {
      setLoading(false);
    }
  };

  const fillAdminEmail = () => {
    setEmail('aashishmandal02567@gmail.com');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Top Header */}
        <div className="px-6 pt-5 pb-3 border-b border-slate-100">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#2D4A22] text-[#A4C392] flex items-center justify-center font-bold">
                <Flame className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 leading-tight">
                  {language === 'ne' ? 'कृषि लोकसेवा खाता' : 'Agri Loksewa Account'}
                </h2>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="text-[10px] font-semibold text-emerald-800">
                    Firebase (agri-loksewa-nepal)
                  </span>
                  <span className="text-[9px] font-mono text-slate-400 bg-slate-100 px-1 py-0.5 rounded">
                    Cloud Auth
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button 
                id="reload-preview-frame-btn"
                type="button"
                onClick={handleHardReload}
                title={language === 'ne' ? 'प्रिभ्यू फ्रेम पुनः लोड गर्नुहोस्' : 'Hard-Reload Preview Frame'}
                className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition-colors flex items-center gap-1 text-xs"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button 
                id="close-auth-modal"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Tab Switcher: Login vs Register (hidden during Forgot Password) */}
          {!isForgotPassword && (
            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                id="tab-login-btn"
                onClick={() => { setActiveTab('login'); setError(null); setMessage(null); }}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  activeTab === 'login'
                    ? 'bg-white text-[#2D4A22] shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {language === 'ne' ? 'लगइन (Sign In)' : 'Sign In'}
              </button>
              <button
                type="button"
                id="tab-register-btn"
                onClick={() => { setActiveTab('register'); setError(null); setMessage(null); }}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  activeTab === 'register'
                    ? 'bg-white text-[#2D4A22] shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {language === 'ne' ? 'नयाँ खाता दर्ता (Register)' : 'New Account'}
              </button>
            </div>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {/* Quick autofill helper for the owner/admin */}
          <div className="mb-4 p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between gap-2">
            <div className="text-[11px] text-emerald-900 leading-tight">
              <span className="font-bold">Admin Email:</span>{' '}
              <span className="font-mono text-[10px]">aashishmandal02567@gmail.com</span>
            </div>
            <button
              type="button"
              id="autofill-admin-email-btn"
              onClick={fillAdminEmail}
              className="px-2 py-1 text-[10px] font-bold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white shrink-0 transition-colors"
            >
              Autofill
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex flex-col gap-2 animate-in fade-in">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <div className="flex-1 leading-relaxed">{error}</div>
                <button
                  type="button"
                  onClick={handleClearError}
                  className="p-1 rounded-md text-rose-400 hover:text-rose-700 hover:bg-rose-100 transition-colors shrink-0"
                  title="Dismiss error"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-2 pt-1 border-t border-rose-200/60 justify-end">
                <button
                  type="button"
                  id="clear-auth-error-btn"
                  onClick={handleClearError}
                  className="px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 rounded-lg transition-colors"
                >
                  {language === 'ne' ? 'त्रुटि हटाउनुहोस् (Clear Error)' : 'Clear Error'}
                </button>
                <button
                  type="button"
                  id="hard-reload-auth-error-btn"
                  onClick={handleHardReload}
                  className="px-2 py-1 text-[11px] font-bold text-white bg-rose-700 hover:bg-rose-800 rounded-lg flex items-center gap-1 transition-colors"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>{language === 'ne' ? 'रिफ्रेस गर्नुहोस् (Hard Reload)' : 'Hard Reload Frame'}</span>
                </button>
              </div>
            </div>
          )}

          {message && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2 animate-in fade-in">
              <Check className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span className="leading-relaxed flex-1">{message}</span>
              <button
                type="button"
                onClick={() => setMessage(null)}
                className="p-1 rounded-md text-emerald-500 hover:text-emerald-800 hover:bg-emerald-100 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {activeTab === 'register' && !isForgotPassword && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {language === 'ne' ? 'पूरा नाम (Full Name)' : 'Full Name'}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    id="input-auth-name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="उदा. Aashish Mandal"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-hidden focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {language === 'ne' ? 'इमेल ठेगाना (Email Address)' : 'Email Address'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  id="input-auth-email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="aashishmandal02567@gmail.com"
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-hidden focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 font-medium"
                />
              </div>
            </div>

            {!isForgotPassword && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    {language === 'ne' ? 'पासवर्ड (Password)' : 'Password'}
                  </label>
                  {activeTab === 'login' && (
                    <button
                      type="button"
                      onClick={() => { setIsForgotPassword(true); setError(null); }}
                      className="text-[11px] text-emerald-700 hover:underline"
                    >
                      {language === 'ne' ? 'पासवर्ड बिर्सनुभयो?' : 'Forgot password?'}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    id="input-auth-password"
                    minLength={6}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="कम्तीमा ६ अक्षर (Min 6 characters)"
                    className="w-full pl-9 pr-10 py-2 text-sm rounded-xl border border-slate-200 focus:outline-hidden focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              id="submit-auth-btn"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-[#2D4A22] hover:bg-[#233B1B] text-white font-bold text-sm shadow-sm hover:shadow transition-all disabled:opacity-50 mt-2 flex items-center justify-center gap-2"
            >
              {loading && <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></span>}
              <span>
                {loading 
                  ? (language === 'ne' ? 'प्रक्रिया हुँदैछ...' : 'Connecting to Firebase...') 
                  : isForgotPassword 
                    ? (language === 'ne' ? 'रिसेट लिङ्क पठाउनुहोस्' : 'Send Reset Link') 
                    : activeTab === 'register' 
                      ? (language === 'ne' ? 'खाता सिर्जना गर्नुहोस् (Register)' : 'Create Firebase Account') 
                      : (language === 'ne' ? 'लगइन गर्नुहोस् (Sign In)' : 'Sign In with Firebase')}
              </span>
            </button>
          </form>

          {/* Reset password back to login */}
          {isForgotPassword && (
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => { setIsForgotPassword(false); setError(null); }}
                className="text-xs text-slate-600 hover:text-emerald-700 font-semibold"
              >
                {language === 'ne' ? '← लगइनमा फर्कनुहोस्' : '← Back to Login'}
              </button>
            </div>
          )}

          {/* Quick Demo Login Switcher for offline testing fallback */}
          <div className="mt-6 pt-4 border-t border-slate-100">
            <div className="text-[11px] font-bold uppercase text-slate-400 tracking-wider text-center mb-2">
              {language === 'ne' ? 'अफलाइन डेमो परीक्षण (Offline Fallback)' : 'Offline Fallback'}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                id="demo-admin-login-btn"
                onClick={() => { loginAsDemoAdmin(); onClose(); }}
                className="p-2 rounded-xl bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-900 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Shield className="w-3.5 h-3.5 text-amber-700" />
                <span>Demo Admin</span>
              </button>
              <button
                type="button"
                id="demo-student-login-btn"
                onClick={() => { loginAsDemoStudent(); onClose(); }}
                className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-900 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <User className="w-3.5 h-3.5 text-emerald-700" />
                <span>Demo Student</span>
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
