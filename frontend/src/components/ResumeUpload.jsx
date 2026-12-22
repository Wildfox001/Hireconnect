import React, { useRef, useState } from 'react';
import { uploadResumeFile } from '../services/api';

const ALLOWED_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
const ResumeUpload = ({ candidateId, applicationId = null, token, onUploadSuccess, maxSizeMb = 5 }) => {
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (!selected) return;

    if (!ALLOWED_TYPES.includes(selected.type)) {
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return setStatus({ type: 'error', message: 'Only PDF, DOC, and DOCX files are allowed.' });
    }
    if (selected.size > maxSizeMb * 1024 * 1024) {
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return setStatus({ type: 'error', message: `File size must be ${maxSizeMb} MB or less.` });
    }

    setFile(selected);
    setStatus({ type: '', message: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    try {
      const resume = await uploadResumeFile({
        file,
        candidateId,
        applicationId,
        token,
      });

      setStatus({ type: 'success', message: `Uploaded: ${resume.original_filename}` });
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (onUploadSuccess) onUploadSuccess(resume);
    } catch (err) {
      setStatus({ type: 'error', message: err.message });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="resume-upload" style={{ padding: '1.25rem', border: '1px solid #cbd5e1', borderRadius: '12px', background: '#f1f5fb' }}>
      <h3 style={{ marginTop: 0 }}>Upload Resume (PDF, DOC, DOCX - Max {maxSizeMb} MB)</h3>
      <form onSubmit={handleSubmit}>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.doc,.docx"
          onChange={handleFileChange}
          disabled={uploading}
          style={{ color: '#475569' }}
        />
        <div style={{ marginTop: '1rem' }}>
          <button
            type="submit"
            disabled={uploading || !file}
            style={{
              padding: '0.5rem 0.9rem',
              background: uploading || !file ? '#cbd5e1' : '#2563eb',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              cursor: uploading || !file ? 'not-allowed' : 'pointer',
              fontWeight: 600,
            }}
          >
            {uploading ? 'Uploading...' : 'Upload Resume'}
          </button>
        </div>
      </form>
      {status.message && (
        <p role="status" style={{ marginTop: '0.75rem', marginBottom: 0, color: status.type === 'error' ? '#b91c1c' : '#166534' }}>
          {status.message}
        </p>
      )}
    </div>
  );
};

export default ResumeUpload;
