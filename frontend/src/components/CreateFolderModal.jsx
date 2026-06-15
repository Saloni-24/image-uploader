import React, { useState, useEffect, useRef } from 'react';
import { FolderPlus, X } from 'lucide-react';
import api from '../utils/api';

export default function CreateFolderModal({ parentId, onClose, onCreated }) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) { setError('Folder name is required'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/folders', { name: name.trim(), parent: parentId });
      onCreated(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create folder');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h2 className="modal-title" style={{ margin: 0 }}>
            <FolderPlus size={18} style={{ display: 'inline', marginRight: 8, color: 'var(--accent-light)' }} />
            New Folder
          </h2>
          <button className="btn btn-icon btn-ghost btn-sm" onClick={onClose}><X size={16} /></button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 8 }}>
            <label className="label">Folder Name</label>
            <input
              ref={inputRef}
              className="input"
              placeholder="e.g. Projects, Campaigns..."
              value={name}
              onChange={e => { setName(e.target.value); setError(''); }}
            />
            {error && <p style={{ color: 'var(--danger)', fontSize: 12, marginTop: 6 }}>{error}</p>}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner" /> : 'Create Folder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
