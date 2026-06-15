import React, { useState, useRef, useEffect } from 'react';
import { Folder, MoreVertical, Pencil, Trash2, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { formatSize } from '../utils/format';
import styles from './FolderCard.module.css';

export default function FolderCard({ folder, viewMode, onOpen, onDelete, onRenamed }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState(folder.name);
  const [saving, setSaving] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleRename = async () => {
    if (!newName.trim() || newName.trim() === folder.name) { setRenaming(false); return; }
    setSaving(true);
    try {
      const res = await api.put(`/folders/${folder._id}`, { name: newName.trim() });
      onRenamed(res.data.data);
      toast.success('Folder renamed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Rename failed');
      setNewName(folder.name);
    } finally {
      setSaving(false);
      setRenaming(false);
    }
  };

  if (viewMode === 'list') {
    return (
      <div className={`card ${styles.listItem} animate-in`}>
        <div className={styles.listLeft} onClick={onOpen}>
          <Folder size={18} className={styles.folderIcon} fill="currentColor" />
          {renaming ? (
            <input
              className={`input ${styles.renameInput}`}
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onBlur={handleRename}
              onKeyDown={e => { if (e.key === 'Enter') handleRename(); if (e.key === 'Escape') { setRenaming(false); setNewName(folder.name); } }}
              autoFocus
              onClick={e => e.stopPropagation()}
            />
          ) : (
            <span className={styles.listName}>{folder.name}</span>
          )}
        </div>
        <div className={styles.listRight}>
          <span className="size-badge">{formatSize(folder.totalSize)}</span>
          <div className={styles.menuWrap} ref={menuRef}>
            <button className={`btn btn-icon btn-ghost btn-sm ${styles.menuBtn}`} onClick={e => { e.stopPropagation(); setMenuOpen(o => !o); }}>
              <MoreVertical size={15} />
            </button>
            {menuOpen && (
              <div className="dropdown">
                <button className="dropdown-item" onClick={() => { setRenaming(true); setMenuOpen(false); }}><Pencil size={14} /> Rename</button>
                <button className="dropdown-item danger" onClick={() => { setMenuOpen(false); onDelete(); }}><Trash2 size={14} /> Delete</button>
              </div>
            )}
          </div>
          <ChevronRight size={16} className={styles.chevron} onClick={onOpen} />
        </div>
      </div>
    );
  }

  return (
    <div className={`card ${styles.card} animate-in`} onDoubleClick={onOpen}>
      <div className={styles.cardTop}>
        <Folder size={28} className={styles.folderIcon} fill="currentColor" />
        <div className={styles.menuWrap} ref={menuRef}>
          <button
            className={`btn btn-icon btn-ghost btn-sm ${styles.menuBtn}`}
            onClick={e => { e.stopPropagation(); setMenuOpen(o => !o); }}
          >
            <MoreVertical size={15} />
          </button>
          {menuOpen && (
            <div className="dropdown">
              <button className="dropdown-item" onClick={() => { setRenaming(true); setMenuOpen(false); }}><Pencil size={14} /> Rename</button>
              <button className="dropdown-item danger" onClick={() => { setMenuOpen(false); onDelete(); }}><Trash2 size={14} /> Delete</button>
            </div>
          )}
        </div>
      </div>

      {renaming ? (
        <input
          className={`input ${styles.renameInput}`}
          value={newName}
          onChange={e => setNewName(e.target.value)}
          onBlur={handleRename}
          onKeyDown={e => { if (e.key === 'Enter') handleRename(); if (e.key === 'Escape') { setRenaming(false); setNewName(folder.name); } }}
          autoFocus
        />
      ) : (
        <p className={styles.folderName} onClick={onOpen}>{folder.name}</p>
      )}

      <div className={styles.cardFooter}>
        <span className="size-badge">{formatSize(folder.totalSize)}</span>
        <button className={styles.openBtn} onClick={onOpen}>Open <ChevronRight size={12} /></button>
      </div>
    </div>
  );
}
