import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { supabase } from '../lib/supabase';
import { motion } from 'framer-motion';
import { Award, Download, FileText, User, Loader, ArrowLeft, MessageSquare } from 'lucide-react';

export default function GradeSubmission() {
  const { submissionId } = useParams();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [submission, setSubmission] = useState(null);
  const [existingGrade, setExistingGrade] = useState(null);
  const [marks, setMarks] = useState('');
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSubmission();
  }, [submissionId]);

  async function loadSubmission() {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('submissions')
        .select('*, users(name, email), assignments!submissions_assignment_id_fkey(title, description, deadline, classes(class_name))')
        .eq('submission_id', submissionId)
        .single();

      if (error || !data) {
        console.error('GradeSubmission fetch error:', error);
        addToast(error?.message || 'Submission not found', 'error');
        navigate('/dashboard');
        return;
      }
      setSubmission(data);

      // Check for existing grade
      const { data: gradeData } = await supabase
        .from('grades')
        .select('*')
        .eq('submission_id', submissionId)
        .single();

      if (gradeData) {
        setExistingGrade(gradeData);
        setMarks(gradeData.marks?.toString() || '');
        setFeedback(gradeData.feedback || '');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const handleSave = async () => {
    const marksNum = parseInt(marks, 10);
    if (isNaN(marksNum) || marksNum < 0 || marksNum > 100) {
      addToast('Marks must be between 0 and 100', 'error');
      return;
    }
    setSaving(true);
    try {
      if (existingGrade) {
        const { error } = await supabase
          .from('grades')
          .update({ marks: marksNum, feedback: feedback.trim() })
          .eq('grade_id', existingGrade.grade_id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('grades')
          .insert([{
            submission_id: submissionId,
            marks: marksNum,
            feedback: feedback.trim(),
          }]);
        if (error) throw error;
      }

      // Also update grade in submissions table
      await supabase
        .from('submissions')
        .update({ grade: marksNum })
        .eq('submission_id', submissionId);

      addToast('Grade saved successfully!', 'success');
      navigate(-1);
    } catch (err) {
      addToast(err.message || 'Failed to save grade', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  if (!submission) return null;

  const getGradeColor = (m) => {
    if (m >= 80) return 'var(--accent-green)';
    if (m >= 60) return 'var(--accent-primary)';
    return 'var(--accent-coral)';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      style={{ maxWidth: 700, margin: '0 auto' }}
    >
      <button className="btn btn-ghost" onClick={() => navigate(-1)} style={{ marginBottom: 'var(--space-lg)' }}>
        <ArrowLeft size={16} /> Back
      </button>

      <div className="page-header">
        <h1>Grade Submission</h1>
        <p>{submission.assignments?.title} — {submission.assignments?.classes?.class_name}</p>
      </div>

      {/* Student Info */}
      <div className="glass-card detail-section" style={{ marginBottom: 'var(--space-xl)' }}>
        <div className="flex items-center gap-lg">
          <div style={{
            width: 48, height: 48, borderRadius: 'var(--radius-full)',
            background: 'var(--gradient-secondary)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontWeight: 700, fontSize: 'var(--text-lg)'
          }}>
            {submission.users?.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 'var(--text-lg)' }}>{submission.users?.name}</div>
            <div style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>{submission.users?.email}</div>
          </div>
          <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)' }}>Submitted</div>
            <div style={{ fontSize: 'var(--text-sm)', fontWeight: 500 }}>
              {new Date(submission.submitted_at).toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Submitted File */}
      <div className="glass-card detail-section" style={{ marginBottom: 'var(--space-xl)' }}>
        <h2><FileText size={18} /> Submitted File</h2>
        <a
          href={submission.file_url}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-secondary"
        >
          <Download size={16} /> Download Submission
        </a>
      </div>

      {/* Grading Form */}
      <div className="glass-card detail-section">
        <h2><Award size={18} /> {existingGrade ? 'Update Grade' : 'Assign Grade'}</h2>

        <div className="form-group">
          <label className="form-label">Marks</label>
          <div className="grade-input-group">
            <input
              type="number"
              className="form-input grade-input"
              value={marks}
              onChange={e => setMarks(e.target.value)}
              min={0}
              max={100}
              placeholder="0"
              style={marks ? { color: getGradeColor(parseInt(marks, 10)) } : {}}
            />
            <span className="grade-max">/ 100</span>
          </div>
          {marks && (
            <div style={{ marginTop: 'var(--space-sm)' }}>
              <div className="progress-bar" style={{ width: 200 }}>
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.min(parseInt(marks, 10) || 0, 100)}%`,
                    background: getGradeColor(parseInt(marks, 10) || 0),
                  }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="form-group">
          <label className="form-label">
            <MessageSquare size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Feedback (optional)
          </label>
          <textarea
            className="form-input"
            value={feedback}
            onChange={e => setFeedback(e.target.value)}
            placeholder="Provide feedback for the student..."
            rows={4}
          />
        </div>

        <motion.button
          className="btn btn-primary btn-lg w-full"
          onClick={handleSave}
          disabled={saving || !marks}
          whileTap={{ scale: 0.97 }}
        >
          {saving ? <Loader size={18} className="spinner" /> : (
            <><Award size={18} /> {existingGrade ? 'Update Grade' : 'Save Grade'}</>
          )}
        </motion.button>
      </div>
    </motion.div>
  );
}
