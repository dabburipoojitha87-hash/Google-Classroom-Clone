import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { motion } from 'framer-motion';
import { BookOpen, ClipboardList, Users, Plus, UserPlus } from 'lucide-react';

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } }
};
const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 }
};

export default function ClassList() {
  const { user, isTeacher } = useAuth();
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) loadClasses();
  }, [user]);

  async function loadClasses() {
    setLoading(true);
    try {
      if (isTeacher) {
        const { data } = await supabase
          .from('classes')
          .select('*, enrollments(count)')
          .eq('teacher_id', user.user_id)
          .order('created_at', { ascending: false });
        setClasses(data || []);
      } else {
        const { data: enrollments } = await supabase
          .from('enrollments')
          .select('classes(*, users(name), enrollments(count))')
          .eq('student_id', user.user_id);
        setClasses((enrollments || []).map(e => ({
          ...e.classes,
          teacher_name: e.classes?.users?.name,
        })));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const bannerColors = ['banner-1', 'banner-2', 'banner-3', 'banner-4', 'banner-5', 'banner-6'];

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;

  return (
    <motion.div variants={container} initial="hidden" animate="show">
      <motion.div variants={item} className="flex items-center justify-between" style={{ marginBottom: 'var(--space-2xl)' }}>
        <div className="page-header" style={{ marginBottom: 0 }}>
          <h1>My Classes</h1>
          <p>{isTeacher ? 'Classes you have created' : 'Classes you are enrolled in'}</p>
        </div>
        <Link to={isTeacher ? '/create-class' : '/join-class'} className="btn btn-primary">
          {isTeacher ? <><Plus size={16} /> New Class</> : <><UserPlus size={16} /> Join Class</>}
        </Link>
      </motion.div>

      {classes.length === 0 ? (
        <motion.div variants={item} className="glass-card empty-state">
          <div className="empty-icon"><BookOpen size={32} /></div>
          <h3>No classes</h3>
          <p>{isTeacher ? 'Create your first class to get started' : 'Join a class using a code from your teacher'}</p>
          <Link to={isTeacher ? '/create-class' : '/join-class'} className="btn btn-primary">
            {isTeacher ? <><Plus size={16} /> Create Class</> : <><UserPlus size={16} /> Join Class</>}
          </Link>
        </motion.div>
      ) : (
        <div className="card-grid">
          {classes.map((cls, i) => (
            <motion.div key={cls.class_id} variants={item} whileHover={{ y: -4, transition: { duration: 0.2 } }}>
              <Link to={`/class/${cls.class_id}`} className="glass-card class-card" style={{ display: 'block' }}>
                <div className={`class-card-banner ${bannerColors[i % bannerColors.length]}`} />
                <div className="class-card-body">
                  <h3>{cls.class_name}</h3>
                  <div className="class-teacher">
                    {isTeacher ? `Code: ${cls.class_code}` : cls.teacher_name || 'Teacher'}
                  </div>
                  <div className="class-card-meta">
                    <span><Users size={12} /> {cls.enrollments?.[0]?.count || 0} students</span>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
