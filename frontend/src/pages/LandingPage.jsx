import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Library,
  BookOpen,
  Users,
  BarChart3,
  Clock,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { bookService } from '../services/api';
import BookCover from '../components/BookCover';
import StatusBadge from '../components/StatusBadge';

const FEATURES = [
  {
    icon: BookOpen,
    title: 'Smart Catalogue & Search',
    desc: 'Instant search across title, author, ISBN, and category with real-time shelf availability.',
  },
  {
    icon: Clock,
    title: 'Automated Circulation & Fines',
    desc: 'Streamlined issue/return desk with configurable borrowing periods and automatic overdue fine calculation.',
  },
  {
    icon: Users,
    title: 'Member & Reservation Queues',
    desc: 'Students can reserve checked-out titles and receive instant pickup alerts when copies return.',
  },
  {
    icon: BarChart3,
    title: 'Real-Time Analytics & CSV Reports',
    desc: 'Interactive monthly circulation charts, category distribution breakdowns, and downloadable reports.',
  },
];

const LandingPage = () => {
  const { isAuthenticated, getDashboardPath } = useAuth();
  const [featuredBooks, setFeaturedBooks] = useState([]);

  useEffect(() => {
    bookService
      .getAll({ limit: 4 })
      .then((res) => setFeaturedBooks(res.books || []))
      .catch(() => setFeaturedBooks([]));
  }, []);

  return (
    <div className="min-h-screen bg-[#F6F5FC] text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-lavender-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-navy-800 to-lavender-600 flex items-center justify-center text-white shadow-sm">
              <Library className="w-5 h-5" />
            </div>
            <span className="text-lg font-extrabold text-navy-900 tracking-tight">Athenaeum</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link to="/books" className="hidden sm:inline-flex text-sm font-semibold text-navy-800 hover:text-lavender-700 px-3 py-2">
              Browse Books
            </Link>
            {isAuthenticated ? (
              <Link to={getDashboardPath()} className="btn-primary">
                Go to Dashboard <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">
                  Sign In
                </Link>
                <Link to="/register" className="btn-lavender">
                  Join Library
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-lavender-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-lavender-400/15 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-lavender-300/30 text-lavender-200 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              Next-Generation Campus Library Platform
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
              Intelligent Library Management,{' '}
              <span className="text-lavender-300">Effortlessly Organized.</span>
            </h1>
            <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
              Manage your entire academic collection, student memberships, book circulation,
              reservations, overdue fines, and analytics from one unified dashboard built for
              Admins, Librarians, and Students.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to={isAuthenticated ? getDashboardPath() : '/register'}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-lavender-600 hover:bg-lavender-500 text-white font-bold text-sm shadow-lg shadow-lavender-950/30 transition-all"
              >
                {isAuthenticated ? 'Open Workspace' : 'Create Student Account'}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-semibold text-sm transition-all"
              >
                Staff & Member Login
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-6 pt-4 text-xs font-medium text-lavender-200">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-lavender-400" /> Role-Based Access Control
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-lavender-400" /> Automated Fine Engine
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-lavender-400" /> Live Reservation Alerts
              </span>
            </div>
          </div>

          {/* Right Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-white/10 backdrop-blur-md border border-white/15 p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-lavender-200">
                  Role Dashboards Included
                </span>
                <ShieldCheck className="w-5 h-5 text-lavender-300" />
              </div>
              {[
                {
                  role: 'Administrator',
                  desc: 'Full catalogue, member management, fine oversight, system policies & analytics.',
                },
                {
                  role: 'Librarian',
                  desc: 'Book CRUD, fast issue/return desk, reservation fulfillment & due-date tracking.',
                },
                {
                  role: 'Student / Member',
                  desc: 'Browse & reserve books, track borrowed due dates, view history & pay fines.',
                },
              ].map((item) => (
                <div
                  key={item.role}
                  className="p-4 rounded-2xl bg-navy-950/50 border border-white/10 hover:border-lavender-400/50 transition-colors"
                >
                  <p className="text-sm font-bold text-white">{item.role}</p>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-bold uppercase tracking-widest text-lavender-700">
            Platform Capabilities
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 mt-2">
            Everything a Modern Library Needs
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="card-surface p-6 hover:-translate-y-1 hover:border-lavender-300"
              >
                <div className="w-11 h-11 rounded-2xl bg-lavender-100 text-lavender-700 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-navy-900">{feat.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Live Catalogue Preview */}
      {featuredBooks.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-navy-900">
                Featured in the Collection
              </h2>
              <p className="text-sm text-slate-500">Live inventory synced from MongoDB</p>
            </div>
            <Link to="/books" className="btn-secondary">
              Explore Catalogue <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredBooks.map((book) => (
              <Link
                key={book._id}
                to={`/books/${book._id}`}
                className="card-surface p-4 hover:-translate-y-1 hover:border-lavender-300 flex gap-4 items-start"
              >
                <BookCover
                  coverImage={book.coverImage}
                  title={book.title}
                  author={book.author}
                  className="w-16 h-24"
                />
                <div className="min-w-0 flex-1">
                  <StatusBadge
                    status={book.availableCopies > 0 ? 'available' : 'unavailable'}
                    label={book.availableCopies > 0 ? `${book.availableCopies} Available` : 'Checked Out'}
                  />
                  <h3 className="text-sm font-bold text-navy-900 mt-2 line-clamp-2">{book.title}</h3>
                  <p className="text-xs text-slate-500 mt-1 truncate">{book.author}</p>
                  <p className="text-[11px] font-semibold text-lavender-700 mt-2">{book.category}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="bg-navy-950 text-slate-400 py-8 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p className="font-semibold text-white">Athenaeum Smart Library Management System</p>
          <p>Built with MongoDB, Express, React & Tailwind CSS</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
