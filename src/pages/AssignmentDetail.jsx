import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabase } from '../lib/supabase';
import { motion } from 'framer-motion';
import {
  ClipboardList, Clock, Upload, FileText, CheckCircle,
  ArrowRight, Download, Users, Award, X, Loader, AlertCircle
} from 'lucide-react';

export default function AssignmentDetail() {
  const { assignmentId } = useParams();
  const { user, isTeacher, isStudent } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [assignment, setAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [mySubmission, setMySubmission] = useState(null);
  const [myGrade, setMyGrade] = useState(null);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dragover, setDragover] = useState(false);
  const [referenceFiles, setReferenceFiles] = useState([]);

  useEffect(() => {
    loadData();
  }, [assignmentId]);

  async function loadData() {
    setLoading(true);
    try {
      // Get assignment details
      const { data: a, error } = await supabase
        .from('assignments')
        .select('*, classes(class_id, class_name, teacher_id)')
        .eq('assignment_id', assignmentId)
        .single();

      if (error || !a) {
        addToast('Assignment not found', 'error');
        navigate('/dashboard');
        return;
      }
      setAssignment(a);

      // Get reference files
      try {
        const { data: refFiles } = await supabase.storage
          .from('submissions')
          .list(`references/${assignmentId}`);
          
        if (refFiles && refFiles.length > 0) {
          const filesWithUrls = refFiles
            .filter(f => f.name !== '.emptyFolderPlaceholder')
            .map(f => {
              const { data: urlData } = supabase.storage
                .from('submissions')
                .getPublicUrl(`references/${assignmentId}/${f.name}`);
              return { name: f.name, url: urlData.publicUrl };
            });
          setReferenceFiles(filesWithUrls);
        }
      } catch (err) {
        console.error('Failed to load reference files:', err);
      }

      if (isTeacher) {
        // Get all submissions for this assignment
        const { data: subData } = await supabase
          .from('submissions')
          .select('*, users(name, email), grades(marks, feedback)')
          .eq('assignment_id', assignmentId)
          .order('submitted_at', { ascending: false });
        setSubmissions(subData || []);
      }

      if (isStudent) {
        // Get student's own submission
        const { data: mySub } = await supabase
          .from('submissions')
          .select('*, grades(marks, feedback)')
          .eq('assignment_id', assignmentId)
          .eq('student_id', user.user_id)
          .single();
        setMySubmission(mySub);
        if (mySub?.grades?.[0]) {
          setMyGrade(mySub.grades[0]);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const handleFileDrop = (e) => {
    e.preventDefault();
    setDragover(false);
    const droppedFile = e.dataTransfer?.files?.[0] || e.target?.files?.[0];
    if (droppedFile) setFile(droppedFile);
  };

  const handleSubmit = async () => {
    if (!file) {
      addToast('Please select a file to submit', 'error');
      return;
    }
    setUploading(true);
    try {
      // Upload file to storage
      const filePath = `submissions/${assignmentId}/${user.user_id}/${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from('submissions')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('submissions')
        .getPublicUrl(filePath);

      const fileUrl = urlData.publicUrl;

      // Create submission record
      if (mySubmission) {
        // Update existing submission
        const { error: updateError } = await supabase
          .from('submissions')
          .update({ file_url: fileUrl })
          .eq('submission_id', mySubmission.submission_id);
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from('submissions')
          .insert([{
            assignment_id: assignmentId,
            student_id: user.user_id,
            file_url: fileUrl,
          }]);
        if (insertError) throw insertError;
      }

      addToast('Assignment submitted successfully!', 'success');
      setFile(null);
      loadData();
    } catch (err) {
      console.error('Submit exception:', err);
      addToast(err.message || 'Submit failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this assignment? This cannot be undone.')) return;
    try {
      const { error } = await supabase
        .from('assignments')
        .delete()
        .eq('assignment_id', assignmentId);
      if (error) {
        console.error('Delete error:', error);
        addToast(error.message || 'Failed to delete assignment', 'error');
        return;
      }
      addToast('Assignment deleted', 'success');
      navigate(-1);
    } catch (err) {
      console.error('Delete exception:', err);
      addToast('Failed to delete', 'error');
    }
  };

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  if (!assignment) return null;

  const isPast = new Date(assignment.deadline) < new Date();
  const deadline = new Date(assignment.deadline);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {/* Header */}
      <div className="detail-header">
        <div>
          <div className="flex items-center gap-md" style={{ marginBottom: 'var(--space-sm)' }}>
            <span className={`badge ${isPast ? 'badge-coral' : 'badge-green'}`}>
              {isPast ? 'Closed' : 'Active'}
            </span>
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
              {assignment.classes?.class_name}
            </span>
          </div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)' }}>
            {assignment.title}
          </h1>
        </div>
        {isTeacher && (
          <div className="detail-actions">
            <button className="btn btn-danger btn-sm" onClick={handleDelete}>
              Delete
            </button>
          </div>
        )}
      </div>

      <div className="detail-content two-col">
        {/* Main content */}
        <div>
          {/* Description */}
          <div className="glass-card detail-section" style={{ marginBottom: 'var(--space-xl)' }}>
            <h2><ClipboardList size={18} /> Description</h2>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.8 }}>
              {assignment.description || 'No description provided for this assignment.'}
            </p>
            {referenceFiles.length > 0 && (
              <div style={{ marginTop: 'var(--space-lg)', paddingTop: 'var(--space-lg)', borderTop: '1px solid var(--glass-border)' }}>
                <h3 style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-md)' }}>Reference Files</h3>
                <div className="flex flex-col gap-sm">
                  {referenceFiles.map((f, i) => (
                    <a key={i} href={f.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-md" style={{ padding: 'var(--space-md)', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', textDecoration: 'none' }}>
                      <FileText size={16} style={{ color: 'var(--accent-blue)' }} />
                      <span style={{ color: 'var(--text-primary)', fontSize: 'var(--text-sm)', flex: 1 }} className="truncate">{f.name}</span>
                      <Download size={14} style={{ color: 'var(--text-tertiary)' }} />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Student Submission Area */}
          {isStudent && (
            <div className="glass-card detail-section">
              <h2><Upload size={18} /> Your Submission</h2>
              {mySubmission ? (
                <div>
                  <div className="flex items-center gap-md" style={{ padding: 'var(--space-lg)', background: 'var(--accent-green-dim)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-lg)' }}>
                    <CheckCircle size={20} style={{ color: 'var(--accent-green)' }} />
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--accent-green)' }}>Submitted</div>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                        {new Date(mySubmission.submitted_at).toLocaleString()}
                      </div>
                    </div>
                    <a
                      href={mySubmission.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary btn-sm"
                      style={{ marginLeft: 'auto' }}
                    >
                      <Download size={14} /> View File
                    </a>
                  </div>

                  {myGrade && (
                    <div style={{ padding: 'var(--space-lg)', background: 'var(--accent-primary-dim)', borderRadius: 'var(--radius-md)' }}>
                      <div className="flex items-center gap-md" style={{ marginBottom: 'var(--space-md)' }}>
                        <Award size={20} style={{ color: 'var(--accent-primary)' }} />
                        <span style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--accent-primary)' }}>
                          {myGrade.marks}/100
                        </span>
                      </div>
                      {myGrade.feedback && (
                        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                          <strong>Feedback:</strong> {myGrade.feedback}
                        </p>
                      )}
                    </div>
                  )}

                  {!isPast && (
                    <div style={{ marginTop: 'var(--space-xl)' }}>
                      <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-tertiary)', marginBottom: 'var(--space-md)' }}>
                        Want to resubmit? Upload a new file:
                      </p>
                      <div
                        className={`file-upload-zone ${dragover ? 'dragover' : ''}`}
                        onDragOver={e => { e.preventDefault(); setDragover(true); }}
                        onDragLeave={() => setDragover(false)}
                        onDrop={handleFileDrop}
                        onClick={() => document.getElementById('submit-file').click()}
                        style={{ padding: 'var(--space-xl)' }}
                      >
                        <input id="submit-file" type="file" style={{ display: 'none' }} onChange={handleFileDrop} />
                        {file ? (
                          <div className="flex items-center gap-md">
                            <FileText size={18} style={{ color: 'var(--accent-green)' }} />
                            <span className="file-name">{file.name}</span>
                            <button type="button" className="btn-icon btn-ghost" onClick={e => { e.stopPropagation(); setFile(null); }}>
                              <X size={14} />
                            </button>
                          </div>
                        ) : (
                          <>
                            <Upload size={20} className="upload-icon" />
                            <p>Drop file or click to browse</p>
                          </>
                        )}
                      </div>
                      {file && (
                        <motion.button
                          className="btn btn-primary w-full"
                          onClick={handleSubmit}
                          disabled={uploading}
                          whileTap={{ scale: 0.97 }}
                          style={{ marginTop: 'var(--space-md)' }}
                        >
                          {uploading ? <Loader size={16} className="spinner" /> : <><Upload size={16} /> Resubmit</>}
                        </motion.button>
                      )}
                    </div>
                  )}
                </div>
              ) : isPast ? (
                <div className="flex items-center gap-md" style={{ padding: 'var(--space-lg)', background: 'var(--accent-coral-dim)', borderRadius: 'var(--radius-md)' }}>
                  <AlertCircle size={20} style={{ color: 'var(--accent-coral)' }} />
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--accent-coral)' }}>Deadline passed</div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                      You did not submit this assignment
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <div
                    className={`file-upload-zone ${dragover ? 'dragover' : ''}`}
                    onDragOver={e => { e.preventDefault(); setDragover(true); }}
                    onDragLeave={() => setDragover(false)}
                    onDrop={handleFileDrop}
                    onClick={() => document.getElementById('submit-file').click()}
                  >
                    <input id="submit-file" type="file" style={{ display: 'none' }} onChange={handleFileDrop} />
                    {file ? (
                      <div className="flex items-center gap-md">
                        <FileText size={18} style={{ color: 'var(--accent-green)' }} />
                        <span className="file-name">{file.name}</span>
                        <button type="button" className="btn-icon btn-ghost" onClick={e => { e.stopPropagation(); setFile(null); }}>
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <Upload size={24} className="upload-icon" />
                        <p>Drop your submission here or click to browse</p>
                        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)' }}>PDF, DOC, images, etc.</p>
                      </>
                    )}
                  </div>
                  {file && (
                    <motion.button
                      className="btn btn-primary btn-lg w-full"
                      onClick={handleSubmit}
                      disabled={uploading}
                      whileTap={{ scale: 0.97 }}
                      style={{ marginTop: 'var(--space-lg)' }}
                    >
                      {uploading ? <Loader size={18} className="spinner" /> : <><Upload size={18} /> Submit Assignment</>}
                    </motion.button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Teacher: Submissions list */}
          {isTeacher && (
            <div className="glass-card detail-section">
              <h2><Users size={18} /> Student Submissions ({submissions.length})</h2>
              {submissions.length === 0 ? (
                <div className="empty-state" style={{ padding: 'var(--space-2xl)' }}>
                  <div className="empty-icon"><FileText size={28} /></div>
                  <h3>No submissions yet</h3>
                  <p>Students haven't submitted work for this assignment</p>
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Submitted</th>
                      <th>File</th>
                      <th>Grade</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.map(sub => {
                      const grade = sub.grades?.[0];
                      return (
                        <tr key={sub.submission_id}>
                          <td style={{ fontWeight: 600 }}>{sub.users?.name}</td>
                          <td style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>
                            {new Date(sub.submitted_at).toLocaleString()}
                          </td>
                          <td>
                            <a
                              href={sub.file_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-ghost btn-sm"
                            >
                              <Download size={12} /> File
                            </a>
                          </td>
                          <td>
                            {grade ? (
                              <span className="badge badge-green">{grade.marks}/100</span>
                            ) : (
                              <span className="badge badge-amber">Pending</span>
                            )}
                          </td>
                          <td>
                            <Link to={`/grade/${sub.submission_id}`} className="btn btn-primary btn-sm">
                              {grade ? 'Edit' : 'Grade'} <ArrowRight size={12} />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>

        {/* Sidebar info */}
        <div>
          <div className="glass-card detail-section">
            <h2><Clock size={18} /> Details</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
              <div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', textTransform: 'uppercase', marginBottom: 4 }}>Deadline</div>
                <div style={{ fontWeight: 600 }}>
                  {deadline.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </div>
                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  {deadline.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', textTransform: 'uppercase', marginBottom: 4 }}>Status</div>
                <span className={`badge ${isPast ? 'badge-coral' : 'badge-green'}`}>
                  {isPast ? 'Deadline Passed' : 'Accepting Submissions'}
                </span>
              </div>
              <div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', textTransform: 'uppercase', marginBottom: 4 }}>Created</div>
                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  {new Date(assignment.created_at).toLocaleDateString()}
                </div>
              </div>
              {isTeacher && (
                <div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', textTransform: 'uppercase', marginBottom: 4 }}>Submissions</div>
                  <div style={{ fontWeight: 600 }}>{submissions.length}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
