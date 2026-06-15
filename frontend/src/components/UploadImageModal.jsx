import React, { useState, useRef, useCallback } from 'react';
import { Upload, X, ImageIcon, CheckCircle } from 'lucide-react';
import api from '../utils/api';
import { formatSize } from '../utils/format';

export default function UploadImageModal({ folderId, onClose, onUploaded }) {
  const [name, setName] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const inputRef = useRef(null);

  const handleFile = (f) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) { setError('Only image files are allowed'); return; }
    if (f.size > 10 * 1024 * 1024) { setError('File must be under 10MB'); return; }
    setFile(f);
    setError('');
    if (!name) setName(f.name.replace(/\.[^/.]+$/, ''));
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(f);
  };

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    handleFile(dropped);
  }, [name]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) { setError('Image name is required'); return; }
    if (!file) { setError('Please select an image'); return; }
    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('folder', folderId);
      formData.append('image', file);
      const res = await api.post('/images', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (p) => setProgress(Math.round((p.loaded / p.total) * 100)),
      });
      onUploaded(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed');
      setProgress(0);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 500 }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h2 className="modal-title" style={{ margin: 0 }}>
            <Upload size={18} style={{ display: 'inline', marginRight: 8, color: 'var(--accent-light)' }} />
            Upload Image
          </h2>
          <button className="btn btn-icon btn-ghost btn-sm" onClick={onClose}><X size={16} /></button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Drop zone */}
          <div
            style={{
              border: `2px dashed ${dragging ? 'var(--accent)' : file ? 'var(--success)' : 'var(--border)'}`,
              borderRadius: 'var(--radius)',
              padding: '24px 16px',
              textAlign: 'center',
              cursor: 'pointer',
              background: dragging ? 'var(--accent-glow)' : 'var(--bg-elevated)',
              transition: 'all 0.18s ease',
              marginBottom: 16,
              position: 'relative',
              overflow: 'hidden',
            }}
            onClick={() => !file && inputRef.current?.click()}
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
          >
            {preview ? (
              <div>
                <img src={preview} alt="preview" style={{ maxHeight: 160, maxWidth: '100%', borderRadius: 8, objectFit: 'contain' }} />
                <p style={{ fontSize: 12, color: 'var(--success)', marginTop: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                  <CheckCircle size={13} /> {file.name} ({formatSize(file.size)})
                </p>
                <button type="button" style={{ marginTop: 8, fontSize: 12, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}
                  onClick={e => { e.stopPropagation(); setFile(null); setPreview(null); setName(''); }}>
                  Remove
                </button>
              </div>
            ) : (
              <>
                <ImageIcon size={36} style={{ color: 'var(--text-muted)', marginBottom: 10 }} />
                <p style={{ fontSize: 14, color: 'var(--text-secondary)', fontWeight: 500 }}>
                  Drag & drop or click to browse
                </p>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                  JPEG, PNG, GIF, WebP — max 10MB
                </p>
              </>
            )}
            <input ref={inputRef} type="file" accept="image/*" style={{ display: 'none' }}
              onChange={e => handleFile(e.target.files[0])} />
          </div>

          {/* Name field */}
          <div style={{ marginBottom: 8 }}>
            <label className="label">Image Name *</label>
            <input
              className="input"
              placeholder="Enter a name for this image"
              value={name}
              onChange={e => { setName(e.target.value); setError(''); }}
            />
          </div>

          {error && <p style={{ color: 'var(--danger)', fontSize: 12, marginBottom: 8 }}>{error}</p>}

          {/* Progress bar */}
          {loading && progress > 0 && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ height: 4, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${progress}%`, background: 'var(--accent)', borderRadius: 4, transition: 'width 0.2s ease' }} />
              </div>
              <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, textAlign: 'right' }}>{progress}%</p>
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <><span className="spinner" /> Uploading...</> : <><Upload size={14} /> Upload</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
