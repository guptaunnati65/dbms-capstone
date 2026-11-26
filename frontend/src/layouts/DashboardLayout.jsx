import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  PlusSquare,
  Users,
  BookUp,
  BookDown,
  BookmarkCheck,
  Receipt,
  History,
  BarChart3,
  UserCircle,
  Settings,
  LogOut,
  Menu,
  X,
  Library,
  Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

const DashboardLayout = () => {
  const { user, logout, getDashboardPath } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const navigate = useNavigate();

  const role = user?.role || 'student';
  const isStaff = role === 'admin' || role === 'librarian';

  const navItems = [
    { label: 'Dashboard', to: getDashboardPath(role), icon: LayoutDashboard },
    { label: 'Book Catalogue', to: '/books', icon: BookOpen },
    ...(isStaff
      ? [
          { label: 'Add Book', to: '/books/add', icon: PlusSquare },
          { label: 'Members', to: '/members', icon: Users },
          { label: 'Issue Book', to: '/circulation/issue', icon: BookUp },
          { label: 'Return Book', to: '/circulation/return', icon: BookDown },
        ]
      : []),
    { label: 'Reservations', to: '/reservations', icon: BookmarkCheck },
    { label: 'Fines', to: '/fines', icon: Receipt },
    { label: 'Transactions', to: '/transactions', icon: History },
    ...(isStaff ? [{ label: 'Reports & Analytics', to: '/reports', icon: BarChart3 }] : []),
    { label: 'My Profile', to: '/profile', icon: UserCircle },
    { label: 'Settings', to: '/settings', icon: Settings },
  ];

  const handleQuickSearch = (e) => {
    e.preventDefault();
    if (quickQuery.trim()) {
      navigate(`/books?search=${encodeURIComponent(quickQuery.trim())}`);
      setQuickQuery('');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-navy-900 text-slate-100">
      {/* Brand */}
      <Link
        to="/"
        className="flex items-center gap-3 px-6 py-5 border-b border-white/10"
        onClick={() => setSidebarOpen(false)}
      >
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-lavender-500 to-lavender-700 flex items-center justify-center shadow-md">
          <Library className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="text-base font-extrabold tracking-tight text-white">Athenaeum</p>
          <p className="text-[11px] font-medium text-lavender-300">Smart Library Suite</p>
        </div>
      </Link>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/books'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-lavender-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* User Card & Logout */}
      <div className="p-4 border-t border-white/10 bg-navy-950/50">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-lavender-500/20 border border-lavender-400/40 flex items-center justify-center text-sm font-bold text-lavender-200 shrink-0">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
            <p className="text-xs text-lavender-300 capitalize">{user?.role}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-rose-500/20 hover:text-rose-200 text-slate-200 text-xs font-semibold transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F5FC]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-navy-950/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-white/10 text-white"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-lavender-100 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-lavender-50 text-navy-900 hover:bg-lavender-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <form onSubmit={handleQuickSearch} className="hidden sm:flex items-center flex-1 max-w-md">
              <div className="relative w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder="Quick search books by title, author, ISBN..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-lavender-50/70 border border-lavender-200/80 text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-lavender-400/50 focus:bg-white transition-all"
                />
              </div>
            </form>
          </div>

          <div className="flex items-center gap-3">
            <StatusBadge status={user?.role} />
            <Link
              to="/profile"
              className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-lavender-50 transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-navy-800 text-white flex items-center justify-center text-xs font-bold">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-navy-900 leading-none">{user?.name}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{user?.email}</p>
              </div>
            </Link>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-fade-up">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
