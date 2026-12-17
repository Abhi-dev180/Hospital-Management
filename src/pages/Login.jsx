import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Info, X, CalendarCheck, Eye, EyeOff, Mail, KeyRound, Loader2, ArrowLeft,
  Building2, User, ShieldCheck, Lock, Phone, MapPin, ChevronDown, Check,
  Sparkles, HeartPulse, FlaskConical, FileText, Calendar, ArrowRight
} from 'lucide-react';
import toast from 'react-hot-toast';
import API_URL from '../config/api';

import PlanExpiredModal from '../components/PlanExpiredModal';

export default function Login() {
  // Login-only page. Hospital onboarding happens through the demo → registration funnel.
  const [searchParams] = useSearchParams();
  const isSuperAdminMode = searchParams.get('role') === 'superadmin';
  const [isLogin, setIsLogin] = useState(true);
  const [selectedRole, setSelectedRole] = useState(isSuperAdminMode ? 'superadmin' : 'user');
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const roleDropdownRef = useRef(null);

  useEffect(() => {
    if (isSuperAdminMode) {
      setIsLogin(true);
      setSelectedRole('superadmin');
    } else if (selectedRole === 'superadmin') {
      setSelectedRole('user');
    }
  }, [isSuperAdminMode]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (roleDropdownRef.current && !roleDropdownRef.current.contains(e.target)) {
        setRoleDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const ROLE_OPTIONS = [
    { key: 'user', label: 'Patient', desc: 'Appointments, lab tests & reports', icon: User, color: 'text-sky-600', bg: 'bg-sky-50' },
    { key: 'admin', label: 'Hospital Admin', desc: 'Manage clinic, staff & lab orders', icon: Building2, color: 'text-indigo-600', bg: 'bg-indigo-50' }
  ];
  const activeRoleObj = ROLE_OPTIONS.find((r) => r.key === selectedRole) || ROLE_OPTIONS[0];
  const [demoForm, setDemoForm] = useState({
    hospitalName: '',
    contactName: '',
    email: '',
    phone: '',
    city: '',
    message: ''
  });
  const [demoSubmitting, setDemoSubmitting] = useState(false);

  const handleDemoSubmit = async (e) => {
    e.preventDefault();
    setDemoSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/demos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(demoForm)
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Demo booked successfully! Our team will contact you shortly.');
        setDemoForm({ hospitalName: '', contactName: '', email: '', phone: '', city: '', message: '' });
        setIsLogin(true);
      } else {
        toast.error(data.message || 'Could not book demo');
      }
    } catch {
      toast.error('Network error. Please try again.');
    } finally {
      setDemoSubmitting(false);
    }
  };
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [expiredModalUser, setExpiredModalUser] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [forgot, setForgot] = useState(null); // null | { step: 'email'|'reset', email, otp, password, sending }
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
  });

  const navigate = useNavigate();

  const handlePostLoginRedirect = (userObj) => {
    if (!userObj) return;
    if (userObj.role === 'superadmin') navigate('/superadmin');
    else if (userObj.role === 'admin') navigate('/admin');
    else navigate('/dashboard');
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === 'mobile') {
      const cleaned = value.replace(/\D/g, '').slice(0, 10);
      setFormData({ ...formData, mobile: cleaned });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  // ── Forgot-password flow ──
  const submitForgotEmail = async (e) => {
    e.preventDefault();
    if (!forgot.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgot.email)) return toast.error('Enter a valid email');
    setForgot((f) => ({ ...f, sending: true }));
    try {
      const res = await fetch(`${API_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgot.email }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || 'Could not send code');
        setForgot((f) => ({ ...f, sending: false }));
        return;
      }
      toast.success('If that email is registered, a code was sent 📧');
      setForgot((f) => ({ ...f, step: 'reset', sending: false }));
    } catch {
      toast.error('Network error');
      setForgot((f) => ({ ...f, sending: false }));
    }
  };

  const submitReset = async (e) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(forgot.otp)) return toast.error('Enter the 4-digit code');
    if ((forgot.password || '').length < 6) return toast.error('Password must be at least 6 characters');
    setForgot((f) => ({ ...f, sending: true }));
    try {
      const res = await fetch(`${API_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgot.email, otp: forgot.otp, newPassword: forgot.password }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || 'Reset failed');
        setForgot((f) => ({ ...f, sending: false }));
        return;
      }
      toast.success('Password reset! Please log in.');
      setForgot(null);
    } catch {
      toast.error('Network error');
      setForgot((f) => ({ ...f, sending: false }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.email || !formData.password || (!isLogin && (!formData.name || !formData.mobile))) {
      return toast.error('Please fill in all required fields');
    }

    if (!isLogin && !/^\d{10}$/.test(formData.mobile)) {
      return toast.error('Mobile number must be exactly 10 digits');
    }

    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const rawText = await res.text();
      console.log('LOGIN STATUS:', res.status);
      console.log('LOGIN CONTENT-TYPE:', res.headers.get('content-type'));

      if (import.meta.env.DEV) {
        console.log('Login response received:', { status: res.status, ok: res.ok });
      }

      let data = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch (parseError) {
        throw new Error(`Server returned non-JSON response: ${rawText.slice(0, 200)}`);
      }

      if (!res.ok) {
        return toast.error(data.message || 'Authentication failed');
      }

      const userObj = { ...data.user, password: data.user?.password || formData.password || '' };
      if (isLogin && userObj.role && userObj.role !== selectedRole) {
        const roleLabel = userObj.role === 'superadmin' ? 'Super Admin' : userObj.role === 'admin' ? 'Hospital Admin' : 'Patient';
        toast.error(`This account belongs to "${roleLabel}". Please select "${roleLabel}" in Login As.`);
        setLoading(false);
        return;
      }
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(userObj));
      toast.success(isLogin ? 'Successfully logged in!' : 'Successfully registered!');
      window.dispatchEvent(new Event('storage'));

      const rawExp = data.user.planEnd || data.user.plan_end || data.user.subscription?.expiry_date || data.user.expiryDate;
      const expTime = rawExp ? new Date(rawExp).getTime() : 0;
      const now = Date.now();

      const isDatePassed = expTime > 0 && expTime < now;
      const isExplicitlyExpired =
        data.user.isExpired === true ||
        data.user.subscription_status === 'expired' ||
        data.user.plan_status === 'expired' ||
        data.user.subscription?.status === 'expired';

      const isExpired = data.user.role !== 'superadmin' && (isDatePassed || isExplicitlyExpired);

      if (isExpired) {
        setExpiredModalUser(data.user);
      } else {
        handlePostLoginRedirect(data.user);
      }
    } catch (err) {
      console.error('LOGIN ERROR:', err);
      toast.error(err.message || 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-80px)] bg-gradient-to-br from-sky-50 via-white to-indigo-50 items-center justify-center lg:items-stretch overflow-hidden">
      {/* ─── Desktop Left Brand Hero ──────────────────────────────── */}
      <div className="hidden lg:flex w-1/2 relative overflow-hidden bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-100 flex-col justify-between p-12 xl:p-14 text-slate-900">
        {/* Soft high-res hospital photo backdrop */}
        <img
          src="https://images.unsplash.com/photo-1551076805-e1869033e561?w=1920&q=95&auto=format&fit=crop"
          alt="Modern hospital facility"
          className="absolute inset-0 w-full h-full object-cover opacity-15 mix-blend-multiply scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-sky-200/70 via-white/50 to-indigo-100/70" />

        {/* Animated glowing orbs & floating medical crosses */}
        <motion.div
          animate={{ scale: [1, 1.15, 1], x: [0, 20, 0], y: [0, -15, 0] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-sky-400/25 blur-3xl"
        />
        <motion.div
          animate={{ scale: [1, 1.2, 1], x: [0, -20, 0], y: [0, 20, 0] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -bottom-24 right-0 w-96 h-96 rounded-full bg-indigo-400/25 blur-3xl"
        />
        <motion.div
          animate={{ y: [0, -12, 0], rotate: [0, 12, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute top-16 right-24 text-sky-500/25 text-6xl font-black select-none"
        >
          +
        </motion.div>
        <motion.div
          animate={{ y: [0, 14, 0], rotate: [0, -10, 0] }}
          transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute bottom-32 right-16 text-indigo-500/20 text-7xl font-black select-none"
        >
          +
        </motion.div>

        {/* Top Logo */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="relative z-10 flex items-center gap-3"
        >
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-tr from-sky-500 via-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30 ring-2 ring-white/80">
            <HeartPulse className="w-6 h-6" />
          </div>
          <div>
            <span className="font-black text-2xl tracking-tight text-slate-900 block leading-none">
              Medi<span className="text-sky-600">Park</span>
            </span>
            <span className="text-[10px] font-bold tracking-[0.22em] text-slate-500 uppercase">HOSPITAL OS</span>
          </div>
        </motion.div>

        {/* Center Headline & 4 Animated Feature Cards */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 space-y-5 my-auto"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/85 backdrop-blur-md border border-sky-200/80 text-sky-700 text-xs font-bold shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-sky-500" />
            <span>Next-Gen Smart Healthcare Portal</span>
          </div>

          <h1 className="text-4xl xl:text-5xl font-extrabold leading-tight text-slate-900">
            Welcome to <br />
            <span className="bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 bg-clip-text text-transparent">
              MediPark
            </span>{' '}
            Hospital
          </h1>
          <p className="text-lg font-bold text-slate-700">Your Health, Our Priority</p>
          <p className="text-sm text-slate-600 max-w-md leading-relaxed">
            Book appointments, track live diagnostic lab reports, receive digital prescriptions, and manage hospital care — all in one seamless place.
          </p>

          <div className="grid grid-cols-4 gap-3 pt-2 max-w-xl">
            {[
              { label: 'Book Appointments', icon: Calendar, iconBg: 'bg-sky-100 text-sky-600' },
              { label: 'Track Lab Tests', icon: FlaskConical, iconBg: 'bg-emerald-100 text-emerald-600' },
              { label: 'Get Prescriptions', icon: FileText, iconBg: 'bg-indigo-100 text-indigo-600' },
              { label: 'Secure & Trusted', icon: ShieldCheck, iconBg: 'bg-amber-100 text-amber-600' }
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + idx * 0.08, duration: 0.45 }}
                  whileHover={{ y: -4, scale: 1.03 }}
                  className="bg-white/85 backdrop-blur-md border border-white rounded-2xl p-3 text-center shadow-sm hover:shadow-lg hover:shadow-blue-500/10 transition cursor-default"
                >
                  <div className={`w-9 h-9 mx-auto mb-2 rounded-xl ${item.iconBg} flex items-center justify-center`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="text-[11px] font-bold text-slate-700 leading-tight">{item.label}</div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {/* Bottom Trust Badge */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.5 }}
          className="relative z-10 flex items-center justify-between gap-4"
        >
          <div className="bg-white/90 backdrop-blur-md border border-white rounded-2xl px-4 py-3 shadow-lg shadow-blue-900/5 flex items-center gap-3">
            <motion.div
              animate={{ scale: [1, 1.12, 1] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              className="h-9 w-9 rounded-xl bg-gradient-to-tr from-sky-500 to-blue-600 text-white flex items-center justify-center shadow-sm"
            >
              <HeartPulse className="w-5 h-5" />
            </motion.div>
            <div>
              <p className="text-xs font-extrabold text-slate-900 leading-tight">Better Care.</p>
              <p className="text-[11px] font-semibold text-slate-500 leading-tight">A Healthier Tomorrow.</p>
            </div>
          </div>

          <div className="hidden xl:flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/80 backdrop-blur-md border border-white text-[11px] font-bold text-slate-600 shadow-xs">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>24/7 Live Portal Active</span>
          </div>
        </motion.div>
      </div>

      {/* ─── Right Form Section (Mobile & Desktop Responsive) ────────── */}
      <div className="relative w-full lg:w-1/2 flex flex-col items-center justify-center p-4 sm:p-6 md:p-8 lg:p-10 xl:p-12 bg-gradient-to-br from-sky-50/70 via-white to-indigo-50/80 overflow-hidden">
        {/* Animated Aurora Orbs */}
        <motion.div
          animate={{ y: [0, -18, 0], x: [0, 14, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-gradient-to-tr from-sky-400/20 to-cyan-300/20 blur-3xl"
        />
        <motion.div
          animate={{ y: [0, 18, 0], x: [0, -14, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-gradient-to-tr from-indigo-400/20 to-purple-300/20 blur-3xl"
        />

        {/* Top-Right Trust Pill */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-md border border-sky-100 text-slate-600 text-xs font-semibold shadow-sm mb-4 z-10 self-end max-w-md lg:max-w-none"
        >
          <ShieldCheck className="w-4 h-4 text-sky-600" />
          <span>Trusted Healthcare. Always.</span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 bg-white/90 backdrop-blur-xl rounded-3xl shadow-2xl shadow-blue-900/10 w-full max-w-md border border-white overflow-hidden"
        >
          {/* Animated Top Gradient Bar */}
          <div className="h-1.5 w-full bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600" />

          <div className="p-5 sm:p-7 md:p-8">
            {/* Header */}
            <div className="text-center mb-5">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-500 via-blue-600 to-indigo-600 text-white mb-3 shadow-lg shadow-blue-500/25">
                <HeartPulse className="w-6 h-6" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {isSuperAdminMode ? (
                  <>Super <span className="bg-gradient-to-r from-amber-500 to-orange-600 bg-clip-text text-transparent">Admin Portal</span></>
                ) : isLogin ? (
                  <>Login to <span className="bg-gradient-to-r from-sky-600 to-indigo-600 bg-clip-text text-transparent">MediCare</span></>
                ) : selectedRole === 'admin' ? (
                  <>Book <span className="bg-gradient-to-r from-sky-600 to-indigo-600 bg-clip-text text-transparent">Hospital Demo</span></>
                ) : (
                  <>Create <span className="bg-gradient-to-r from-sky-600 to-indigo-600 bg-clip-text text-transparent">Patient Account</span></>
                )}
              </h2>
              <p className="text-slate-500 text-xs sm:text-sm mt-1">
                {isSuperAdminMode
                  ? 'Authorized platform super administrators only.'
                  : isLogin
                  ? 'Access your dashboard securely based on your role.'
                  : selectedRole === 'admin'
                  ? 'Schedule a live walkthrough and onboard your hospital.'
                  : 'Register as a patient to book appointments & track lab reports.'}
              </p>
            </div>

            <div className="mb-4 flex justify-center">
              <button
                type="button"
                onClick={() => setShowNoticeModal(true)}
                className="inline-flex items-center gap-1.5 bg-sky-50/90 hover:bg-sky-100 border border-sky-200/80 text-sky-700 text-[11px] sm:text-xs font-semibold px-3.5 py-1.5 rounded-full transition-all cursor-pointer shadow-2xs"
              >
                <Info className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">How booking works? Click for notice</span>
              </button>
            </div>

            {/* ─── Animated Login / Sign Up Switcher ────────────────── */}
            {!isSuperAdminMode && (
            <div className="mb-4 space-y-3">
              <div className="relative grid grid-cols-2 gap-1 bg-slate-100/90 p-1 rounded-2xl border border-slate-200/60">
                {[
                  { id: 'login', label: 'Login', active: isLogin },
                  { id: 'signup', label: 'Sign Up', active: !isLogin }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      if (tab.id === 'login') {
                        setIsLogin(true);
                      } else {
                        setIsLogin(false);
                        if (selectedRole === 'superadmin') setSelectedRole('user');
                      }
                    }}
                    className={`relative z-10 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      tab.active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.active && (
                      <motion.div
                        layoutId="loginModePill"
                        transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 shadow-md shadow-blue-500/25 -z-10"
                      />
                    )}
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* ─── Animated Custom Role Dropdown ───────────────────── */}
              <div ref={roleDropdownRef} className="relative z-30">
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  {isLogin ? 'Login As' : 'Sign Up As'}
                </label>
                <button
                  type="button"
                  onClick={() => setRoleDropdownOpen((o) => !o)}
                  aria-expanded={roleDropdownOpen}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-white hover:border-sky-300 shadow-2xs transition cursor-pointer focus:outline-none focus:ring-4 focus:ring-sky-500/15"
                >
                  <div className={`w-8 h-8 rounded-xl ${activeRoleObj.bg} ${activeRoleObj.color} flex items-center justify-center shrink-0`}>
                    <activeRoleObj.icon className="w-4 h-4" />
                  </div>
                  <div className="text-left min-w-0 flex-1">
                    <div className="text-sm font-bold text-slate-900 leading-tight">{activeRoleObj.label}</div>
                    <div className="text-[10.5px] text-slate-400 truncate">{activeRoleObj.desc}</div>
                  </div>
                  <motion.span animate={{ rotate: roleDropdownOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  </motion.span>
                </button>

                <AnimatePresence>
                  {roleDropdownOpen && (
                    <motion.ul
                      initial={{ opacity: 0, y: -8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.97 }}
                      transition={{ duration: 0.18 }}
                      className="absolute inset-x-0 mt-2 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl shadow-slate-900/10 space-y-1 z-40"
                    >
                      {ROLE_OPTIONS.map((opt) => {
                        const Icon = opt.icon;
                        const isSelected = opt.key === selectedRole;
                        return (
                          <li key={opt.key}>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedRole(opt.key);
                                setRoleDropdownOpen(false);
                              }}
                              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-left transition cursor-pointer ${
                                isSelected ? 'bg-sky-50/90 text-sky-900' : 'hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <div className={`w-8 h-8 rounded-xl ${opt.bg} ${opt.color} flex items-center justify-center shrink-0`}>
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-bold">{opt.label}</div>
                                <div className="text-[10px] text-slate-400 truncate">{opt.desc}</div>
                              </div>
                              {isSelected && <Check className="w-4 h-4 text-sky-600 shrink-0" />}
                            </button>
                          </li>
                        );
                      })}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </div>
            </div>
            )}

            {/* ─── Animated Form Body Switcher ──────────────────────── */}
            <AnimatePresence mode="wait">
              {!isLogin && selectedRole === 'admin' ? (
                <motion.form
                  key="hospital-demo-form"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.22 }}
                  onSubmit={handleDemoSubmit}
                  className="space-y-3 pt-1"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 bg-indigo-50/80 border border-indigo-200/80 rounded-xl px-3 py-2">
                    <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>Book a live demo to register your hospital on MediPark.</span>
                  </div>

                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Hospital / Clinic Name *"
                      value={demoForm.hospitalName}
                      onChange={(e) => setDemoForm((f) => ({ ...f, hospitalName: e.target.value }))}
                      className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:ring-4 focus:ring-sky-500/15 outline-none transition"
                      required
                    />
                  </div>

                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Contact Person Name *"
                      value={demoForm.contactName}
                      onChange={(e) => setDemoForm((f) => ({ ...f, contactName: e.target.value }))}
                      className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:ring-4 focus:ring-sky-500/15 outline-none transition"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        placeholder="Work Email *"
                        value={demoForm.email}
                        onChange={(e) => setDemoForm((f) => ({ ...f, email: e.target.value }))}
                        className="w-full pl-10 pr-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:ring-4 focus:ring-sky-500/15 outline-none transition"
                        required
                      />
                    </div>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        placeholder="Phone Number"
                        maxLength={10}
                        value={demoForm.phone}
                        onChange={(e) => setDemoForm((f) => ({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                        className="w-full pl-10 pr-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:ring-4 focus:ring-sky-500/15 outline-none transition"
                      />
                    </div>
                  </div>

                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="City (e.g. New Delhi)"
                      value={demoForm.city}
                      onChange={(e) => setDemoForm((f) => ({ ...f, city: e.target.value }))}
                      className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:ring-4 focus:ring-sky-500/15 outline-none transition"
                    />
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={demoSubmitting}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 hover:shadow-lg hover:shadow-blue-500/30 text-white font-bold text-sm shadow-md transition cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {demoSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Booking Demo...
                      </>
                    ) : (
                      <>
                        <span>Book Hospital Demo</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </motion.button>
                </motion.form>
              ) : (
                <motion.form
                  key={isLogin ? 'login-form' : 'patient-signup-form'}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.22 }}
                  onSubmit={handleSubmit}
                  className="space-y-3.5"
                >
                  {!isLogin && (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                        <div className="relative">
                          <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            className="w-full pl-10 pr-4 py-2.5 sm:py-3 border border-slate-200 rounded-xl focus:ring-4 focus:ring-sky-500/15 focus:border-sky-500 outline-none transition-all bg-slate-50/70 focus:bg-white text-sm"
                            placeholder="John Doe"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="block text-xs font-bold text-slate-700">Mobile Number</label>
                          <span className="text-[11px] text-slate-400 font-medium">{formData.mobile.length}/10 digits</span>
                        </div>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="tel"
                            name="mobile"
                            maxLength={10}
                            value={formData.mobile}
                            onChange={handleChange}
                            className="w-full pl-10 pr-4 py-2.5 sm:py-3 border border-slate-200 rounded-xl focus:ring-4 focus:ring-sky-500/15 focus:border-sky-500 outline-none transition-all bg-slate-50/70 focus:bg-white text-sm"
                            placeholder="10-digit mobile number"
                            required
                          />
                        </div>
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        className="w-full pl-10 pr-4 py-2.5 sm:py-3 border border-slate-200 rounded-xl focus:ring-4 focus:ring-sky-500/15 focus:border-sky-500 outline-none transition-all bg-slate-50/70 focus:bg-white text-sm"
                        placeholder="you@example.com"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-xs font-bold text-slate-700">Password</label>
                      {isLogin && (
                        <button
                          type="button"
                          onClick={() => setForgot({ step: 'email', email: formData.email, otp: '', password: '', sending: false })}
                          className="text-xs font-semibold text-sky-600 hover:text-indigo-600 transition cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        className="w-full pl-10 pr-11 py-2.5 sm:py-3 border border-slate-200 rounded-xl focus:ring-4 focus:ring-sky-500/15 focus:border-sky-500 outline-none transition-all bg-slate-50/70 focus:bg-white text-sm"
                        placeholder="••••••••"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-1"
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4 sm:w-5 sm:h-5" /> : <Eye className="w-4 h-4 sm:w-5 sm:h-5" />}
                      </button>
                    </div>
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 hover:shadow-lg hover:shadow-blue-500/30 text-white font-bold py-3 sm:py-3.5 rounded-xl shadow-md transition-all mt-2 cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2 text-sm sm:text-base"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" /> {isLogin ? 'Signing in…' : 'Registering…'}
                      </>
                    ) : isLogin ? (
                      <>
                        <span>Sign In</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    ) : (
                      <>
                        <span>Register Account</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </motion.button>
                </motion.form>
              )}
            </AnimatePresence>

            <div className="mt-6 text-center text-xs text-slate-500 border-t border-slate-100 pt-4">
              Want to onboard your hospital?{' '}
              <button
                type="button"
                onClick={() => {
                  setIsLogin(false);
                  setSelectedRole('admin');
                }}
                className="font-bold text-sky-600 hover:text-indigo-600 transition-colors cursor-pointer"
              >
                Book a demo
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ─── Forgot-Password Modal (Responsive) ───────────────────────── */}
      <AnimatePresence>
        {forgot && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setForgot(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-7 shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center gap-2.5 mb-5">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-medical-blue flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-base sm:text-lg text-medical-dark truncate">Reset your password</h3>
                  <p className="text-xs text-gray-500 truncate">
                    {forgot.step === 'email' ? "We'll email you a 4-digit code" : `Enter the code sent to ${forgot.email}`}
                  </p>
                </div>
                <button onClick={() => setForgot(null)} className="ml-auto p-1.5 rounded-full text-gray-400 hover:bg-gray-100 cursor-pointer shrink-0">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {forgot.step === 'email' ? (
                <form onSubmit={submitForgotEmail} className="space-y-4">
                  <div>
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1">Email address</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="email"
                        value={forgot.email}
                        onChange={(e) => setForgot((f) => ({ ...f, email: e.target.value }))}
                        placeholder="you@example.com"
                        className="w-full pl-9 pr-4 py-2.5 sm:py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-medical-blue outline-none bg-gray-50 focus:bg-white text-sm"
                        required
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={forgot.sending}
                    className="w-full bg-medical-blue hover:bg-medical-dark text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer text-sm"
                  >
                    {forgot.sending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Sending…
                      </>
                    ) : (
                      'Send code'
                    )}
                  </button>
                </form>
              ) : (
                <form onSubmit={submitReset} className="space-y-4">
                  <div>
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1">4-digit code</label>
                    <input
                      inputMode="numeric"
                      maxLength={4}
                      value={forgot.otp}
                      onChange={(e) => setForgot((f) => ({ ...f, otp: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                      placeholder="1234"
                      className="w-full px-4 py-2.5 sm:py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-medical-blue outline-none bg-gray-50 focus:bg-white tracking-[0.5em] text-center text-lg font-bold"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1">New password</label>
                    <input
                      type="password"
                      value={forgot.password}
                      onChange={(e) => setForgot((f) => ({ ...f, password: e.target.value }))}
                      placeholder="At least 6 characters"
                      className="w-full px-4 py-2.5 sm:py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-medical-blue outline-none bg-gray-50 focus:bg-white text-sm"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={forgot.sending}
                    className="w-full bg-medical-blue hover:bg-medical-dark text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer text-sm"
                  >
                    {forgot.sending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Resetting…
                      </>
                    ) : (
                      'Reset password'
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setForgot((f) => ({ ...f, step: 'email' }))}
                    className="w-full text-xs sm:text-sm text-gray-500 hover:text-medical-blue flex items-center justify-center gap-1 cursor-pointer pt-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Use a different email / resend
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Appointment Booking Notice Modal (Responsive) ───────────── */}
      <AnimatePresence>
        {showNoticeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowNoticeModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-gray-100 pb-3 sm:pb-4 mb-3 sm:mb-4">
                <div className="flex items-center gap-2 sm:gap-2.5">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-blue-50 text-medical-blue flex items-center justify-center shrink-0">
                    <CalendarCheck className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base sm:text-lg text-medical-dark leading-tight">Booking Notice</h3>
                    <p className="text-[10.5px] sm:text-[11px] text-gray-500">Important guidelines for patients</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowNoticeModal(false)}
                  className="p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs sm:text-sm text-gray-600">
                <div className="p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-slate-50 border border-gray-100 flex items-start gap-2.5 sm:gap-3">
                  <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-blue-100 text-medical-blue text-[11px] sm:text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <div>
                    <p className="font-bold text-slate-900 text-[11px] sm:text-xs uppercase tracking-wider">Already Registered?</p>
                    <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">
                      Please <span className="font-semibold text-medical-blue">Sign In</span> with your registered email and password to book your appointment instantly.
                    </p>
                  </div>
                </div>

                <div className="p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-slate-50 border border-gray-100 flex items-start gap-2.5 sm:gap-3">
                  <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-blue-100 text-medical-blue text-[11px] sm:text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <div>
                    <p className="font-bold text-slate-900 text-[11px] sm:text-xs uppercase tracking-wider">Not Registered Yet?</p>
                    <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">
                      Switch to <span className="font-semibold text-medical-blue">Sign Up</span> as <span className="font-semibold text-slate-800">Patient</span>, fill in your name, 10-digit mobile number, email, and password. Once created, sign in to book an appointment.
                    </p>
                  </div>
                </div>

                <div className="p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-indigo-50/70 border border-indigo-100 flex items-start gap-2.5 sm:gap-3">
                  <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-indigo-100 text-indigo-700 text-[11px] sm:text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <div>
                    <p className="font-bold text-slate-900 text-[11px] sm:text-xs uppercase tracking-wider">Want to Add Your Hospital?</p>
                    <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">
                      Hospitals must <span className="font-semibold text-indigo-700">Book a Demo first</span>. Switch to <span className="font-semibold text-indigo-700">Sign Up → Hospital Admin</span> and submit the demo booking form to onboard your hospital.
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowNoticeModal(false)}
                className="mt-5 sm:mt-6 w-full py-2.5 sm:py-3 rounded-xl bg-medical-blue hover:bg-medical-dark text-white font-bold text-xs sm:text-sm transition shadow-md shadow-medical-blue/20 cursor-pointer"
              >
                Got it, Continue
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Plan Expired Modal on Login */}
      <PlanExpiredModal
        isOpen={Boolean(expiredModalUser)}
        onClose={() => {
          const userObj = expiredModalUser;
          setExpiredModalUser(null);
          handlePostLoginRedirect(userObj);
        }}
        subscription={expiredModalUser?.subscription}
        user={expiredModalUser}
      />
    </div>
  );
}