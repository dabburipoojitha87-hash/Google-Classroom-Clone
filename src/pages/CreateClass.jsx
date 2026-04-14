import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabase } from '../lib/supabase';
import { motion } from 'framer-motion';
import { Plus, BookOpen, Copy, Check, Sparkles } from 'lucide-react';

function generateClassCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 7; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export default function CreateClass() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [className, setClassName] = useState('');
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!className.trim()) {
      addToast('Please enter a class name', 'error');
      return;
    }
    setLoading(true);
    try {
      const classCode = generateClassCode();
      const { data, error } = await supabase
        .from('classes')
        .insert([{
          teacher_id: user.user_id,
          class_name: className.trim(),
          class_code: classCode,
        }])
        .select()
        .single();

      if (error) throw error;
      setCreated(data);
      addToast('Class created successfully!', 'success');
    } catch (err) {
      addToast(err.message || 'Failed to create class', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(created.class_code);
    setCopied(true);
    addToast('Class code copied!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  if (created) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        style={{ maxWidth: 500, margin: '0 auto', paddingTop: 'var(--space-4xl)' }}
      >
        <div className="glass-card" style={{ padding: 'var(--space-3xl)', textAlign: 'center' }}>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
            style={{
              width: 64, height: 64, borderRadius: 'var(--radius-xl)',
              background: 'var(--accent-green-dim)', color: 'var(--accent-green)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto var(--space-xl)'
            }}
          >
            <Sparkles size={32} />
          </motion.div>

          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', marginBottom: 'var(--space-sm)' }}>
            Class Created!
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-2xl)' }}>
            Share this code with your students so they can join
          </p>

          <div className="class-code-display" style={{ justifyContent: 'center', marginBottom: 'var(--space-xl)' }}>
            <code>{created.class_code}</code>
            <button className="btn btn-ghost btn-icon" onClick={handleCopy}>
              {copied ? <Check size={18} /> : <Copy size={18} />}
            </button>
          </div>

          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-tertiary)', marginBottom: 'var(--space-xl)' }}>
            {created.class_name}
          </p>

          <div className="flex gap-md" style={{ justifyContent: 'center' }}>
            <button className="btn btn-secondary" onClick={() => { setCreated(null); setClassName(''); }}>
              Create Another
            </button>
            <button className="btn btn-primary" onClick={() => navigate(`/class/${created.class_id}`)}>
              Go to Class <BookOpen size={14} />
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      style={{ maxWidth: 500, margin: '0 auto' }}
    >
      <div className="page-header">
        <h1>Create a Class</h1>
        <p>Set up a new classroom for your students</p>
      </div>

      <div className="glass-card" style={{ padding: 'var(--space-2xl)' }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="class-name">Class Name</label>
            <input
              id="class-name"
              type="text"
              className="form-input"
              placeholder="e.g., Cloud Computing 101"
              value={className}
              onChange={e => setClassName(e.target.value)}
              autoFocus
            />
          </div>

          <motion.button
            type="submit"
            className="btn btn-primary btn-lg w-full"
            disabled={loading}
            whileTap={{ scale: 0.97 }}
          >
            {loading ? <div className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} /> : (
              <><Plus size={18} /> Create Class</>
            )}
          </motion.button>
        </form>
      </div>
    </motion.div>
  );
}
