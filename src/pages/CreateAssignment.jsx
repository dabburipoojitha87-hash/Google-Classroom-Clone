import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabase } from '../lib/supabase';
import { motion } from 'framer-motion';
import { Plus, Upload, Calendar, FileText, Loader, X } from 'lucide-react';

export default function CreateAssignment() {
  const { classId } = useParams();
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dragover, setDragover] = useState(false);

  const handleFileDrop = (e) => {
    e.preventDefault();
    setDragover(false);
    const droppedFile = e.dataTransfer?.files?.[0] || e.target?.files?.[0];
    if (droppedFile) setFile(droppedFile);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !deadline) {
      addToast('Title and deadline are required', 'error');
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('assignments')
        .insert([{
          class_id: classId,
          title: title.trim(),
          description: description.trim(),
          deadline: new Date(deadline).toISOString(),
        }])
        .select()
        .single();

      if (error) throw error;

      // Upload reference file if provided
      if (file) {
        const filePath = `references/${data.assignment_id}/${file.name}`;
        const { error: uploadError } = await supabase.storage.from('submissions').upload(filePath, file);
        if (uploadError) {
          console.error('File upload error:', uploadError);
          // Don't throw for file upload error, just notify (assignment was created)
          addToast('Assignment created, but file upload failed.', 'error');
          navigate(`/class/${classId}`);
          return;
        }
      }

      addToast('Assignment created successfully!', 'success');
      navigate(`/class/${classId}`);
    } catch (err) {
      console.error('Assignment creation error:', err);
      addToast(err.message || 'Failed to create assignment', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      style={{ maxWidth: 600, margin: '0 auto' }}
    >
      <div className="page-header">
        <h1>Create Assignment</h1>
        <p>Add a new assignment for your class</p>
      </div>

      <div className="glass-card" style={{ padding: 'var(--space-2xl)' }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="assign-title">Title</label>
            <input
              id="assign-title"
              type="text"
              className="form-input"
              placeholder="e.g., Cloud Architecture Diagram"
              value={title}
              onChange={e => setTitle(e.target.value)}
              autoFocus
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="assign-desc">Description</label>
            <textarea
              id="assign-desc"
              className="form-input"
              placeholder="Describe what students need to do..."
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={4}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="assign-deadline">
              <Calendar size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Deadline
            </label>
            <input
              id="assign-deadline"
              type="datetime-local"
              className="form-input"
              value={deadline}
              onChange={e => setDeadline(e.target.value)}
              min={new Date().toISOString().slice(0, 16)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Reference File (optional)</label>
            <div
              className={`file-upload-zone ${dragover ? 'dragover' : ''}`}
              onDragOver={e => { e.preventDefault(); setDragover(true); }}
              onDragLeave={() => setDragover(false)}
              onDrop={handleFileDrop}
              onClick={() => document.getElementById('ref-file').click()}
            >
              <input
                id="ref-file"
                type="file"
                style={{ display: 'none' }}
                onChange={handleFileDrop}
              />
              {file ? (
                <div className="flex items-center gap-md">
                  <FileText size={20} style={{ color: 'var(--accent-green)' }} />
                  <span className="file-name">{file.name}</span>
                  <button
                    type="button"
                    className="btn-icon btn-ghost"
                    onClick={e => { e.stopPropagation(); setFile(null); }}
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <>
                  <Upload size={24} className="upload-icon" />
                  <p>Drop a file here or click to browse</p>
                  <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)' }}>
                    PDF, DOC, images, etc.
                  </p>
                </>
              )}
            </div>
          </div>

          <motion.button
            type="submit"
            className="btn btn-primary btn-lg w-full"
            disabled={loading}
            whileTap={{ scale: 0.97 }}
          >
            {loading ? <Loader size={18} className="spinner" /> : (
              <><Plus size={18} /> Create Assignment</>
            )}
          </motion.button>
        </form>
      </div>
    </motion.div>
  );
}
