import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { motion } from 'framer-motion';
import { Award, BookOpen, ArrowRight, Clock, CheckCircle } from 'lucide-react';

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } }
};
const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0 }
};

export default function Grades() {
  const { user, isTeacher, isStudent } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) loadGrades();
  }, [user]);

  async function loadGrades() {
    setLoading(true);
    try {
      if (isStudent) {
        const { data: subs } = await supabase
          .from('submissions')
          .select('*, assignments!submissions_assignment_id_fkey(title, deadline, classes(class_name)), grades(marks, feedback, graded_at)')
          .eq('student_id', user.user_id)
          .order('submitted_at', { ascending: false });
        setData(subs || []);
      }

      if (isTeacher) {
        // Get all classes taught
        const { data: classes } = await supabase
          .from('classes')
          .select('class_id, class_name')
          .eq('teacher_id', user.user_id);

        const classIds = (classes || []).map(c => c.class_id);
        if (classIds.length > 0) {
          const { data: assignments } = await supabase
            .from('assignments')
            .select('assignment_id, title, deadline, class_id, classes(class_name)')
            .in('class_id', classIds);

          const assignmentIds = (assignments || []).map(a => a.assignment_id);
          if (assignmentIds.length > 0) {
            const { data: subs } = await supabase
              .from('submissions')
              .select('*, users(name), assignments!submissions_assignment_id_fkey(title, deadline, classes(class_name)), grades(marks, feedback)')
              .in('assignment_id', assignmentIds)
              .order('submitted_at', { ascending: false });
            setData(subs || []);
          }
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;

  const getGradeColor = (m) => {
    if (m >= 80) return 'badge-green';
    if (m >= 60) return 'badge-amber';
    return 'badge-coral';
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show">
      <motion.div variants={item} className="page-header">
        <h1>{isTeacher ? 'Grading Overview' : 'My Grades'}</h1>
        <p>{isTeacher ? 'Review and manage student grades' : 'View your grades and feedback'}</p>
      </motion.div>

      {/* Stats */}
      {isStudent && data.length > 0 && (
        <motion.div variants={item} className="stats-grid" style={{ marginBottom: 'var(--space-2xl)' }}>
          <div className="glass-card stat-card">
            <div className="stat-icon" style={{ background: 'var(--accent-green-dim)', color: 'var(--accent-green)' }}>
              <CheckCircle size={20} />
            </div>
            <div className="stat-value">{data.length}</div>
            <div className="stat-label">Total Submissions</div>
          </div>
          <div className="glass-card stat-card">
            <div className="stat-icon" style={{ background: 'var(--accent-primary-dim)', color: 'var(--accent-primary)' }}>
              <Award size={20} />
            </div>
            <div className="stat-value">
              {data.filter(d => d.grades?.[0]).length > 0
                ? Math.round(data.filter(d => d.grades?.[0]).reduce((sum, d) => sum + (d.grades[0].marks || 0), 0) / data.filter(d => d.grades?.[0]).length)
                : '—'}
            </div>
            <div className="stat-label">Average Grade</div>
          </div>
          <div className="glass-card stat-card">
            <div className="stat-icon" style={{ background: 'var(--accent-blue-dim)', color: 'var(--accent-blue)' }}>
              <Clock size={20} />
            </div>
            <div className="stat-value">{data.filter(d => !d.grades?.[0]).length}</div>
            <div className="stat-label">Awaiting Grade</div>
          </div>
        </motion.div>
      )}

      {data.length === 0 ? (
        <motion.div variants={item} className="glass-card empty-state">
          <div className="empty-icon"><Award size={32} /></div>
          <h3>{isTeacher ? 'No submissions to grade' : 'No grades yet'}</h3>
          <p>{isTeacher ? 'Once students submit work, it will appear here' : 'Submit assignments to see your grades here'}</p>
        </motion.div>
      ) : (
        <motion.div variants={item} className="glass-card" style={{ overflow: 'hidden' }}>
          <table className="data-table">
            <thead>
              <tr>
                {isTeacher && <th>Student</th>}
                <th>Assignment</th>
                <th>Class</th>
                <th>Submitted</th>
                <th>Grade</th>
                <th>Feedback</th>
                {isTeacher && <th>Action</th>}
              </tr>
            </thead>
            <tbody>
              {data.map(sub => {
                const grade = sub.grades?.[0];
                return (
                  <motion.tr key={sub.submission_id} variants={item}>
                    {isTeacher && <td style={{ fontWeight: 600 }}>{sub.users?.name}</td>}
                    <td style={{ fontWeight: 500 }}>{sub.assignments?.title}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{sub.assignments?.classes?.class_name}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>
                      {new Date(sub.submitted_at).toLocaleDateString()}
                    </td>
                    <td>
                      {grade ? (
                        <span className={`badge ${getGradeColor(grade.marks)}`}>
                          {grade.marks}/100
                        </span>
                      ) : (
                        <span className="badge badge-amber">Pending</span>
                      )}
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {grade?.feedback || '—'}
                    </td>
                    {isTeacher && (
                      <td>
                        <Link to={`/grade/${sub.submission_id}`} className="btn btn-primary btn-sm">
                          {grade ? 'Edit' : 'Grade'} <ArrowRight size={12} />
                        </Link>
                      </td>
                    )}
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </motion.div>
      )}
    </motion.div>
  );
}
