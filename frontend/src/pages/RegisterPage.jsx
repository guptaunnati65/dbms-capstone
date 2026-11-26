import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Library, ArrowRight, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';

const RegisterPage = () => {
  const { register, getDashboardPath } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    studentId: '',
    email: '',
    phone: '',
    department: 'Computer Science',
    course: '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const user = await register({
        name: form.name,
        studentId: form.studentId,
        email: form.email,
        phone: form.phone,
        department: form.department,
        course: form.course || 'Undergraduate',
        password: form.password,
      });
      showToast('Account created! Welcome to Athenaeum Library.', 'success');
      navigate(getDashboardPath(user.role), { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Registration failed.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F6F5FC]">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white p-12 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-lavender-600/25 rounded-full blur-3xl" />
        <Link to="/" className="flex items-center gap-3 relative z-10">
          <div className="w-10 h-10 rounded-xl bg-lavender-600 flex items-center justify-center">
            <Library className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-extrabold">Athenaeum</span>
        </Link>

        <div className="space-y-4 relative z-10">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-lavender-200 text-xs font-semibold">
            <UserPlus className="w-3.5 h-3.5" /> Student & Member Onboarding
          </span>
          <h1 className="text-3xl font-extrabold leading-tight">
            Unlock Full Access to Our Digital & Physical Catalogue.
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Register once to browse titles, reserve checked-out books, track borrowing due dates,
            and manage your library membership online.
          </p>
        </div>

        <p className="text-xs text-lavender-300/80 relative z-10">
          Instant Member ID Activation
        </p>
      </div>

      {/* Right Form */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-xl card-surface p-8 space-y-6">
          <div>
            <h2 className="text-2xl font-extrabold text-navy-900">Create Member Account</h2>
            <p className="text-sm text-slate-500 mt-1">
              Register as a library student/member to start borrowing and reserving books
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                name="name"
                required
                value={form.name}
                onChange={handleChange}
                placeholder="Jane Doe"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Student ID (Optional)
              </label>
              <input
                type="text"
                name="studentId"
                value={form.studentId}
                onChange={handleChange}
                placeholder="Auto-generated if blank"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Email Address *
              </label>
              <input
                type="email"
                name="email"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="jane@university.edu"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Phone Number
              </label>
              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="+1 (555) 000-0000"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Department
              </label>
              <input
                type="text"
                name="department"
                value={form.department}
                onChange={handleChange}
                placeholder="Computer Science"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Course / Program
              </label>
              <input
                type="text"
                name="course"
                value={form.course}
                onChange={handleChange}
                placeholder="B.Tech / B.A. / M.Sc."
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Password *
              </label>
              <input
                type="password"
                name="password"
                required
                minLength={6}
                value={form.password}
                onChange={handleChange}
                placeholder="Minimum 6 characters"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Confirm Password *
              </label>
              <input
                type="password"
                name="confirmPassword"
                required
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter password"
                className="input-field"
              />
            </div>

            <div className="sm:col-span-2 pt-2">
              <button type="submit" disabled={loading} className="btn-lavender w-full py-3">
                {loading ? 'Creating Account...' : 'Register & Enter Portal'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>

          <p className="text-center text-sm text-slate-600">
            Already registered?{' '}
            <Link to="/login" className="font-bold text-navy-800 hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
