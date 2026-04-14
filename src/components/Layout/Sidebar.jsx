import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GraduationCap,
  LayoutDashboard,
  BookOpen,
  Plus,
  UserPlus,
  ClipboardList,
  Award,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useState } from 'react';

const TEACHER_LINKS = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/create-class', icon: Plus, label: 'Create Class' },
  { to: '/classes', icon: BookOpen, label: 'My Classes' },
  { to: '/grades', icon: Award, label: 'Grading' },
];

const STUDENT_LINKS = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/join-class', icon: UserPlus, label: 'Join Class' },
  { to: '/classes', icon: BookOpen, label: 'My Classes' },
  { to: '/grades', icon: Award, label: 'My Grades' },
];

export default function Sidebar() {
  const { user, logout, isTeacher } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = isTeacher ? TEACHER_LINKS : STUDENT_LINKS;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getInitials = (name) => {
    return name
      ?.split(' ')
      .map(w => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || '?';
  };

  const avatarColors = [
    'var(--accent-primary)',
    'var(--gradient-secondary)',
    'var(--gradient-success)',
  ];
  const colorIndex = (user?.name?.length || 0) % avatarColors.length;

  const sidebarContent = (
    <>
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="logo-icon">
            <GraduationCap size={20} />
          </div>
          <h2>Classroom</h2>
        </div>
      </div>

      <nav className="sidebar-nav">
        <span className="sidebar-section-label">
          {isTeacher ? 'Teaching' : 'Learning'}
        </span>
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            <link.icon size={18} />
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div
            className="sidebar-avatar"
            style={{ background: avatarColors[colorIndex] }}
          >
            {getInitials(user?.name)}
          </div>
          <div className="sidebar-user-info">
            <div className="user-name">{user?.name}</div>
            <div className="user-role">{user?.role}</div>
          </div>
          <button
            className="btn-icon btn-ghost"
            onClick={handleLogout}
            title="Sign out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        {sidebarContent}
      </aside>

      {/* Mobile backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="sidebar-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Mobile toggle */}
      <button
        className="mobile-nav-toggle"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        {mobileOpen ? 'Close' : 'Menu'}
      </button>
    </>
  );
}
