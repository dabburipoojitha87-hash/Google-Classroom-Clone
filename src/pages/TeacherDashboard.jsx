import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { motion } from 'framer-motion';
import {
  BookOpen, ClipboardList, Users, Award,
  Plus, ArrowRight, Clock, CheckCircle
} from 'lucide-react';

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } }
};
const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 }
};

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [pendingSubmissions, setPendingSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  async function loadData() {
    setLoading(true);
    try {
      // Get teacher's classes
      const { data: classData } = await supabase
        .from('classes')
        .select('*, enrollments(count)')
        .eq('teacher_id', user.user_id)
        .order('created_at', { ascending: false });
      setClasses(classData || []);

      const classIds = (classData || []).map(c => c.class_id);
      if (classIds.length > 0) {
        // Get assignments
        const { data: assignmentData } = await supabase
          .from('assignments')
          .select('*, classes(class_name)')
          .in('class_id', classIds)
          .order('created_at', { ascending: false });
        setAssignments(assignmentData || []);

        // Get ungraded submissions
        const assignmentIds = (assignmentData || []).map(a => a.assignment_id);
        if (assignmentIds.length > 0) {
          const { data: subData } = await supabase
            .from('submissions')
            .select('*, assignments!submissions_assignment_id_fkey(title, classes(class_name)), users(name)')
            .in('assignment_id', assignmentIds)
            .order('submitted_at', { ascending: false });

          // Filter for ungraded: check grades table
          const subIds = (subData || []).map(s => s.submission_id);
          let gradedIds = new Set();
          if (subIds.length > 0) {
            const { data: gradeData } = await supabase
              .from('grades')
              .select('submission_id')
              .in('submission_id', subIds);
            gradedIds = new Set((gradeData || []).map(g => g.submission_id));
          }

          setPendingSubmissions((subData || []).filter(s => !gradedIds.has(s.submission_id)));
        }
      }
    } catch (err) {
      console.error('Error loading dashboard:', err);
    } finally {
      setLoading(false);
    }
  }

  const totalStudents = classes.reduce((sum, c) => sum + (c.enrollments?.[0]?.count || 0), 0);
  const bannerColors = ['banner-1', 'banner-2', 'banner-3', 'banner-4', 'banner-5', 'banner-6'];

  if (loading) {
    return <div className="loading-spinner"><div className="spinner" /></div>;
  }

  return (
    <motion.div variants={container} initial="hidden" animate="show">
      <motion.div variants={item} className="page-header">
        <h1>Teacher Dashboard ✨</h1>
        <p>Manage your classes, assignments, and students</p>
      </motion.div>

      {/* Stats */}
      <motion.div variants={item} className="stats-grid">
        <div className="glass-card stat-card">
          <div className="stat-icon" style={{ background: 'var(--accent-blue-dim)', color: 'var(--accent-blue)' }}>
            <BookOpen size={20} />
          </div>
          <div className="stat-value">{classes.length}</div>
          <div className="stat-label">Classes Created</div>
        </div>
        <div className="glass-card stat-card">
          <div className="stat-icon" style={{ background: 'var(--accent-purple-dim)', color: 'var(--accent-purple)' }}>
            <Users size={20} />
          </div>
          <div className="stat-value">{totalStudents}</div>
          <div className="stat-label">Total Students</div>
        </div>
        <div className="glass-card stat-card">
          <div className="stat-icon" style={{ background: 'var(--accent-primary-dim)', color: 'var(--accent-primary)' }}>
            <ClipboardList size={20} />
          </div>
          <div className="stat-value">{assignments.length}</div>
          <div className="stat-label">Assignments</div>
        </div>
        <div className="glass-card stat-card">
          <div className="stat-icon" style={{ background: 'var(--accent-coral-dim)', color: 'var(--accent-coral)' }}>
            <Award size={20} />
          </div>
          <div className="stat-value">{pendingSubmissions.length}</div>
          <div className="stat-label">To Grade</div>
        </div>
      </motion.div>

      {/* Pending Grading */}
      {pendingSubmissions.length > 0 && (
        <motion.div variants={item} style={{ marginBottom: 'var(--space-2xl)' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', marginBottom: 'var(--space-lg)' }}>
            <Award size={20} style={{ verticalAlign: 'middle', marginRight: 8, color: 'var(--accent-coral)' }} />
            Needs Grading
          </h2>
          <div className="glass-card" style={{ overflow: 'hidden' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Assignment</th>
                  <th>Class</th>
                  <th>Submitted</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingSubmissions.slice(0, 8).map(sub => (
                  <tr key={sub.submission_id}>
                    <td style={{ fontWeight: 600 }}>{sub.users?.name}</td>
                    <td>{sub.assignments?.title}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{sub.assignments?.classes?.class_name}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {new Date(sub.submitted_at).toLocaleDateString()}
                    </td>
                    <td>
                      <Link
                        to={`/grade/${sub.submission_id}`}
                        className="btn btn-primary btn-sm"
                      >
                        Grade <ArrowRight size={12} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* My Classes */}
      <motion.div variants={item}>
        <div className="flex items-center justify-between" style={{ marginBottom: 'var(--space-lg)' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)' }}>
            <BookOpen size={20} style={{ verticalAlign: 'middle', marginRight: 8, color: 'var(--accent-blue)' }} />
            My Classes
          </h2>
          <Link to="/create-class" className="btn btn-primary btn-sm">
            <Plus size={14} /> New Class
          </Link>
        </div>

        {classes.length === 0 ? (
          <div className="glass-card empty-state">
            <div className="empty-icon"><BookOpen size={32} /></div>
            <h3>No classes yet</h3>
            <p>Create your first classroom and start teaching</p>
            <Link to="/create-class" className="btn btn-primary">
              <Plus size={16} /> Create a Class
            </Link>
          </div>
        ) : (
          <div className="card-grid">
            {classes.map((cls, i) => (
              <motion.div key={cls.class_id} variants={item} whileHover={{ y: -4 }}>
                <Link to={`/class/${cls.class_id}`} className="glass-card class-card" style={{ display: 'block' }}>
                  <div className={`class-card-banner ${bannerColors[i % bannerColors.length]}`} />
                  <div className="class-card-body">
                    <h3>{cls.class_name}</h3>
                    <div className="class-teacher">Code: {cls.class_code}</div>
                    <div className="class-card-meta">
                      <span><Users size={12} /> {cls.enrollments?.[0]?.count || 0} students</span>
                      <span><ClipboardList size={12} /> {assignments.filter(a => a.class_id === cls.class_id).length} assignments</span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Recent Assignments */}
      {assignments.length > 0 && (
        <motion.div variants={item} style={{ marginTop: 'var(--space-2xl)' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', marginBottom: 'var(--space-lg)' }}>
            <ClipboardList size={20} style={{ verticalAlign: 'middle', marginRight: 8, color: 'var(--accent-primary)' }} />
            Recent Assignments
          </h2>
          <div className="card-grid">
            {assignments.slice(0, 4).map((a, i) => {
              const isPast = new Date(a.deadline) < new Date();
              return (
                <motion.div key={a.assignment_id} variants={item} whileHover={{ y: -4 }}>
                  <Link to={`/assignment/${a.assignment_id}`} className="glass-card assignment-card" style={{ display: 'block' }}>
                    <div className="assignment-card-header">
                      <h3>{a.title}</h3>
                      <span className={`badge ${isPast ? 'badge-coral' : 'badge-green'}`}>
                        {isPast ? 'Closed' : 'Active'}
                      </span>
                    </div>
                    <p>{a.description || 'No description'}</p>
                    <div className="assignment-meta">
                      <span><BookOpen size={12} /> {a.classes?.class_name}</span>
                      <span><Clock size={12} /> {new Date(a.deadline).toLocaleDateString()}</span>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
