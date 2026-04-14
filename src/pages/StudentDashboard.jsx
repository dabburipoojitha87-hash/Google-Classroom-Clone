import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { motion } from 'framer-motion';
import {
  BookOpen, ClipboardList, Clock, CheckCircle,
  Plus, ArrowRight, Users, AlertCircle
} from 'lucide-react';

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } }
};
const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 }
};

export default function StudentDashboard() {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  async function loadData() {
    setLoading(true);
    try {
      // Get enrolled classes
      const { data: enrollments } = await supabase
        .from('enrollments')
        .select('class_id, classes(class_id, class_name, class_code, teacher_id, users(name))')
        .eq('student_id', user.user_id);

      const enrolledClasses = (enrollments || []).map(e => ({
        ...e.classes,
        teacher_name: e.classes?.users?.name
      }));
      setClasses(enrolledClasses);

      // Get assignments for enrolled classes
      const classIds = enrolledClasses.map(c => c.class_id);
      if (classIds.length > 0) {
        const { data: assignmentData } = await supabase
          .from('assignments')
          .select('*, classes(class_name)')
          .in('class_id', classIds)
          .order('deadline', { ascending: true });
        setAssignments(assignmentData || []);
      }

      // Get submissions
      const { data: subData } = await supabase
        .from('submissions')
        .select('*, assignments!submissions_assignment_id_fkey(title, classes(class_name)), grades(marks, feedback)')
        .eq('student_id', user.user_id)
        .order('submitted_at', { ascending: false });
      setSubmissions(subData || []);
    } catch (err) {
      console.error('Error loading dashboard:', err);
    } finally {
      setLoading(false);
    }
  }

  const submittedAssignmentIds = new Set(submissions.map(s => s.assignment_id));
  const pendingAssignments = assignments.filter(a => !submittedAssignmentIds.has(a.assignment_id));
  const overdueAssignments = pendingAssignments.filter(a => new Date(a.deadline) < new Date());
  const upcomingAssignments = pendingAssignments.filter(a => new Date(a.deadline) >= new Date());

  const bannerColors = ['banner-1', 'banner-2', 'banner-3', 'banner-4', 'banner-5', 'banner-6'];

  if (loading) {
    return <div className="loading-spinner"><div className="spinner" /></div>;
  }

  return (
    <motion.div variants={container} initial="hidden" animate="show">
      <motion.div variants={item} className="page-header">
        <h1>Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
        <p>Here's what's happening in your classes</p>
      </motion.div>

      {/* Stats */}
      <motion.div variants={item} className="stats-grid">
        <div className="glass-card stat-card">
          <div className="stat-icon" style={{ background: 'var(--accent-blue-dim)', color: 'var(--accent-blue)' }}>
            <BookOpen size={20} />
          </div>
          <div className="stat-value">{classes.length}</div>
          <div className="stat-label">Enrolled Classes</div>
        </div>
        <div className="glass-card stat-card">
          <div className="stat-icon" style={{ background: 'var(--accent-primary-dim)', color: 'var(--accent-primary)' }}>
            <ClipboardList size={20} />
          </div>
          <div className="stat-value">{upcomingAssignments.length}</div>
          <div className="stat-label">Pending Tasks</div>
        </div>
        <div className="glass-card stat-card">
          <div className="stat-icon" style={{ background: 'var(--accent-coral-dim)', color: 'var(--accent-coral)' }}>
            <AlertCircle size={20} />
          </div>
          <div className="stat-value">{overdueAssignments.length}</div>
          <div className="stat-label">Overdue</div>
        </div>
        <div className="glass-card stat-card">
          <div className="stat-icon" style={{ background: 'var(--accent-green-dim)', color: 'var(--accent-green)' }}>
            <CheckCircle size={20} />
          </div>
          <div className="stat-value">{submissions.length}</div>
          <div className="stat-label">Submitted</div>
        </div>
      </motion.div>

      {/* Pending Assignments */}
      {upcomingAssignments.length > 0 && (
        <motion.div variants={item}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', marginBottom: 'var(--space-lg)' }}>
            <Clock size={20} style={{ verticalAlign: 'middle', marginRight: 8, color: 'var(--accent-primary)' }} />
            Upcoming Deadlines
          </h2>
          <div className="card-grid" style={{ marginBottom: 'var(--space-2xl)' }}>
            {upcomingAssignments.slice(0, 6).map((a, i) => {
              const deadline = new Date(a.deadline);
              const daysLeft = Math.ceil((deadline - new Date()) / (1000 * 60 * 60 * 24));
              return (
                <motion.div
                  key={a.assignment_id}
                  variants={item}
                  className="glass-card assignment-card"
                  whileHover={{ y: -4, transition: { duration: 0.2 } }}
                >
                  <div className="assignment-card-header">
                    <h3>{a.title}</h3>
                    <span className={`badge ${daysLeft <= 1 ? 'badge-coral' : daysLeft <= 3 ? 'badge-amber' : 'badge-green'}`}>
                      {daysLeft <= 0 ? 'Today' : `${daysLeft}d left`}
                    </span>
                  </div>
                  <p>{a.description || 'No description'}</p>
                  <div className="assignment-meta">
                    <span><BookOpen size={12} /> {a.classes?.class_name}</span>
                    <span><Clock size={12} /> {deadline.toLocaleDateString()}</span>
                  </div>
                  <Link
                    to={`/assignment/${a.assignment_id}`}
                    className="btn btn-primary btn-sm"
                    style={{ marginTop: 'var(--space-md)', alignSelf: 'flex-start' }}
                  >
                    View & Submit <ArrowRight size={14} />
                  </Link>
                </motion.div>
              );
            })}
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
          <Link to="/join-class" className="btn btn-secondary btn-sm">
            <Plus size={14} /> Join Class
          </Link>
        </div>

        {classes.length === 0 ? (
          <div className="glass-card empty-state">
            <div className="empty-icon"><BookOpen size={32} /></div>
            <h3>No classes yet</h3>
            <p>Join a class using a class code from your teacher</p>
            <Link to="/join-class" className="btn btn-primary">
              <Plus size={16} /> Join a Class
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
                    <div className="class-teacher">{cls.teacher_name || 'Teacher'}</div>
                    <div className="class-card-meta">
                      <span><ClipboardList size={12} /> {assignments.filter(a => a.class_id === cls.class_id).length} assignments</span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Recent Submissions */}
      {submissions.length > 0 && (
        <motion.div variants={item} style={{ marginTop: 'var(--space-2xl)' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', marginBottom: 'var(--space-lg)' }}>
            <CheckCircle size={20} style={{ verticalAlign: 'middle', marginRight: 8, color: 'var(--accent-green)' }} />
            Recent Submissions
          </h2>
          <div className="glass-card" style={{ overflow: 'hidden' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Assignment</th>
                  <th>Class</th>
                  <th>Submitted</th>
                  <th>Grade</th>
                </tr>
              </thead>
              <tbody>
                {submissions.slice(0, 5).map(sub => {
                  const grade = sub.grades?.[0];
                  return (
                    <tr key={sub.submission_id}>
                      <td style={{ fontWeight: 600 }}>{sub.assignments?.title}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{sub.assignments?.classes?.class_name}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>
                        {new Date(sub.submitted_at).toLocaleDateString()}
                      </td>
                      <td>
                        {grade ? (
                          <span className="badge badge-green">{grade.marks}/100</span>
                        ) : (
                          <span className="badge badge-amber">Pending</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
