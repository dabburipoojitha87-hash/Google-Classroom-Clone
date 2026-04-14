import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabase } from '../lib/supabase';
import { motion } from 'framer-motion';
import { UserPlus, Hash, ArrowRight, Loader } from 'lucide-react';

export default function JoinClass() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedCode = code.trim().toUpperCase();
    if (!trimmedCode) {
      addToast('Please enter a class code', 'error');
      return;
    }
    setLoading(true);
    try {
      // Find the class
      const { data: cls, error: findError } = await supabase
        .from('classes')
        .select('class_id, class_name')
        .eq('class_code', trimmedCode)
        .single();

      if (findError || !cls) {
        throw new Error('Class not found. Check the code and try again.');
      }

      // Check if already enrolled
      const { data: existing } = await supabase
        .from('enrollments')
        .select('enrollment_id')
        .eq('class_id', cls.class_id)
        .eq('student_id', user.user_id)
        .single();

      if (existing) {
        addToast('You are already enrolled in this class', 'info');
        navigate(`/class/${cls.class_id}`);
        return;
      }

      // Enroll
      const { error: enrollError } = await supabase
        .from('enrollments')
        .insert([{
          class_id: cls.class_id,
          student_id: user.user_id,
        }]);

      if (enrollError) throw enrollError;

      addToast(`Joined "${cls.class_name}" successfully!`, 'success');
      navigate(`/class/${cls.class_id}`);
    } catch (err) {
      addToast(err.message || 'Failed to join class', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      style={{ maxWidth: 500, margin: '0 auto' }}
    >
      <div className="page-header">
        <h1>Join a Class</h1>
        <p>Enter the class code provided by your teacher</p>
      </div>

      <div className="glass-card" style={{ padding: 'var(--space-2xl)' }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="class-code">Class Code</label>
            <div style={{ position: 'relative' }}>
              <Hash size={16} style={{
                position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
                color: 'var(--text-tertiary)', pointerEvents: 'none'
              }} />
              <input
                id="class-code"
                type="text"
                className="form-input"
                placeholder="e.g., ABC1234"
                value={code}
                onChange={e => setCode(e.target.value.toUpperCase())}
                style={{
                  paddingLeft: 40,
                  fontFamily: 'var(--font-display)',
                  fontSize: 'var(--text-xl)',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                }}
                maxLength={10}
                autoFocus
              />
            </div>
          </div>

          <motion.button
            type="submit"
            className="btn btn-primary btn-lg w-full"
            disabled={loading || !code.trim()}
            whileTap={{ scale: 0.97 }}
          >
            {loading ? <Loader size={18} className="spinner" /> : (
              <><UserPlus size={18} /> Join Class</>
            )}
          </motion.button>
        </form>
      </div>
    </motion.div>
  );
}
