import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabase } from '../lib/supabase';
import { motion } from 'framer-motion';
import {
  BookOpen, Users, ClipboardList, Plus, Copy, Check,
  Clock, ArrowRight, Settings, Trash2, Award
} from 'lucide-react';

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } }
};
const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0 }
};

export default function ClassDetail() {
  const { classId } = useParams();
  const { user, isTeacher } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [cls, setCls] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [activeTab, setActiveTab] = useState('assignments');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadClass();
  }, [classId]);

  async function loadClass() {
    setLoading(true);
    try {
      const { data: classData, error } = await supabase
        .from('classes')
        .select('*, users(name)')
        .eq('class_id', classId)
        .single();

      if (error || !classData) {
        addToast('Class not found', 'error');
        navigate('/dashboard');
        return;
      }
      setCls({ ...classData, teacher_name: classData.users?.name });

      // Load assignments
      const { data: assignmentData } = await supabase
        .from('assignments')
        .select('*')
        .eq('class_id', classId)
        .order('created_at', { ascending: false });
      setAssignments(assignmentData || []);

      // Load students
      const { data: enrollmentData } = await supabase
        .from('enrollments')
        .select('*, users(user_id, name, email)')
        .eq('class_id', classId);
      setStudents((enrollmentData || []).map(e => e.users));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(cls.class_code);
    setCopied(true);
    addToast('Class code copied!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this class? This cannot be undone.')) return;
    try {
      const { error } = await supabase.from('classes').delete().eq('class_id', classId);
      if (error) throw error;
      addToast('Class deleted', 'success');
      navigate('/dashboard');
    } catch (err) {
      addToast('Failed to delete class', 'error');
    }
  };

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  if (!cls) return null;

  const bannerIndex = cls.class_name.length % 6;
  const bannerColors = ['banner-1', 'banner-2', 'banner-3', 'banner-4', 'banner-5', 'banner-6'];

  return (
    <motion.div variants={container} initial="hidden" animate="show">
      {/* Header Banner */}
      <motion.div
        variants={item}
        className={`${bannerColors[bannerIndex]}`}
        style={{
          borderRadius: 'var(--radius-xl)', padding: 'var(--space-2xl)',
          marginBottom: 'var(--space-2xl)', position: 'relative', overflow: 'hidden'
        }}
      >
        <div style={{ position: 'relative', zIndex: 1 }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', color: '#fff', marginBottom: 'var(--space-sm)' }}>
            {cls.class_name}
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.8)', marginBottom: 'var(--space-lg)' }}>
            {isTeacher ? 'Your class' : `Teacher: ${cls.teacher_name}`}
          </p>
          <div className="flex items-center gap-md" style={{ flexWrap: 'wrap' }}>
            <div className="class-code-display" style={{ background: 'rgba(0,0,0,0.3)', borderColor: 'rgba(255,255,255,0.2)' }}>
              <code style={{ color: '#fff' }}>{cls.class_code}</code>
              <button className="btn-icon" onClick={handleCopy} style={{ color: '#fff' }}>
                {copied ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
            <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: 'var(--text-sm)' }}>
              <Users size={14} style={{ verticalAlign: 'middle' }} /> {students.length} students
            </span>
          </div>
        </div>
      </motion.div>

      {/* Actions */}
      {isTeacher && (
        <motion.div variants={item} className="flex gap-md" style={{ marginBottom: 'var(--space-xl)', flexWrap: 'wrap' }}>
          <Link to={`/create-assignment/${classId}`} className="btn btn-primary">
            <Plus size={16} /> New Assignment
          </Link>
          <button className="btn btn-danger btn-sm" onClick={handleDelete}>
            <Trash2 size={14} /> Delete Class
          </button>
        </motion.div>
      )}

      {/* Tabs */}
      <motion.div variants={item} className="tabs">
        <button
          className={`tab ${activeTab === 'assignments' ? 'active' : ''}`}
          onClick={() => setActiveTab('assignments')}
        >
          <ClipboardList size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Assignments ({assignments.length})
        </button>
        <button
          className={`tab ${activeTab === 'students' ? 'active' : ''}`}
          onClick={() => setActiveTab('students')}
        >
          <Users size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Students ({students.length})
        </button>
      </motion.div>

      {/* Tab Content */}
      {activeTab === 'assignments' && (
        <motion.div variants={container} initial="hidden" animate="show">
          {assignments.length === 0 ? (
            <div className="glass-card empty-state">
              <div className="empty-icon"><ClipboardList size={32} /></div>
              <h3>No assignments yet</h3>
              <p>{isTeacher ? 'Create your first assignment for this class' : 'Your teacher hasn\'t posted any assignments yet'}</p>
              {isTeacher && (
                <Link to={`/create-assignment/${classId}`} className="btn btn-primary">
                  <Plus size={16} /> Create Assignment
                </Link>
              )}
            </div>
          ) : (
            <div className="card-grid">
              {assignments.map(a => {
                const isPast = new Date(a.deadline) < new Date();
                const deadline = new Date(a.deadline);
                return (
                  <motion.div key={a.assignment_id} variants={item} whileHover={{ y: -4 }}>
                    <Link to={`/assignment/${a.assignment_id}`} className="glass-card assignment-card" style={{ display: 'block', height: '100%' }}>
                      <div className="assignment-card-header">
                        <h3>{a.title}</h3>
                        <span className={`badge ${isPast ? 'badge-coral' : 'badge-green'}`}>
                          {isPast ? 'Closed' : 'Active'}
                        </span>
                      </div>
                      <p>{a.description || 'No description provided'}</p>
                      <div className="assignment-meta">
                        <span><Clock size={12} /> {deadline.toLocaleDateString()} {deadline.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        <span className="mt-auto"><ArrowRight size={12} /> View</span>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>
      )}

      {activeTab === 'students' && (
        <motion.div variants={container} initial="hidden" animate="show">
          {students.length === 0 ? (
            <div className="glass-card empty-state">
              <div className="empty-icon"><Users size={32} /></div>
              <h3>No students enrolled</h3>
              <p>Share the class code with students so they can join</p>
            </div>
          ) : (
            <div className="glass-card" style={{ overflow: 'hidden' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map(s => (
                    <motion.tr key={s.user_id} variants={item}>
                      <td style={{ fontWeight: 600 }}>{s.name}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{s.email}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      )}
    </motion.div>
  );
}
