import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Library, Mail, Lock, Eye, EyeOff, ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@athenaeum.edu', password: 'Password@123' },
  { label: 'Librarian', email: 'librarian@athenaeum.edu', password: 'Password@123' },
  { label: 'Student', email: 'aarav.sharma@athenaeum.edu', password: 'Password@123' },
];

const LoginPage = () => {
  const { login, getDashboardPath } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${user.name}!`, 'success');
      navigate(getDashboardPath(user.role), { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Invalid credentials.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const applyDemo = (acc) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setError('');
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[#F6F5FC]">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white p-12 relative overflow-hidden">
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-lavender-600/25 rounded-full blur-3xl" />
        <Link to="/" className="flex items-center gap-3 relative z-10">
          <div className="w-10 h-10 rounded-xl bg-lavender-600 flex items-center justify-center shadow-lg">
            <Library className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-extrabold tracking-tight">Athenaeum</span>
        </Link>

        <div className="relative z-10 max-w-md space-y-5">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-lavender-200 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" /> Secure JWT Portal
          </span>
          <h1 className="text-4xl font-extrabold leading-tight">
            Manage Books, Members & Circulation in One Place.
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            Sign in with your university or staff credentials to access real-time inventory,
            automated overdue fine tracking, and reservation queues.
          </p>
        </div>

        <p className="text-xs text-lavender-300/80 relative z-10">
          Athenaeum Smart Library Management System
        </p>
      </div>

      {/* Right Login Card */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md card-surface p-8 space-y-6">
          <div className="text-center sm:text-left">
            <Link to="/" className="inline-flex lg:hidden items-center gap-2 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-800 text-white flex items-center justify-center">
                <Library className="w-5 h-5" />
              </div>
              <span className="text-lg font-extrabold text-navy-900">Athenaeum</span>
            </Link>
            <h2 className="text-2xl font-extrabold text-navy-900">Welcome Back</h2>
            <p className="text-sm text-slate-500 mt-1">Sign in to continue to your library portal</p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@athenaeum.edu"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input-field pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Demo Quick-Fill */}
          <div className="pt-4 border-t border-lavender-100">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
              Quick-Fill Demo Accounts
            </p>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.label}
                  type="button"
                  onClick={() => applyDemo(acc)}
                  className="px-2.5 py-2 rounded-xl bg-lavender-50 hover:bg-lavender-100 border border-lavender-200 text-xs font-semibold text-navy-900 transition-colors"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-sm text-slate-600">
            New student or member?{' '}
            <Link to="/register" className="font-bold text-lavender-700 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
