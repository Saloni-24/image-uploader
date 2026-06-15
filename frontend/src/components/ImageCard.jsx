import React, { useState, useRef, useEffect } from 'react';
import { ImageIcon, Expand, Trash2, MoreVertical } from 'lucide-react';
import { formatSize, formatDate } from '../utils/format';
import styles from './ImageCard.module.css';

export default function ImageCard({ image, viewMode, onPreview, onDelete }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [imgErr, setImgErr] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  if (viewMode === 'list') {
    return (
      <div className={`card ${styles.listItem} animate-in`}>
        <div className={styles.listThumb} onClick={onPreview}>
          {imgErr ? <ImageIcon size={20} className={styles.imgErrIcon} /> : (
            <img src={image.url} alt={image.name} onError={() => setImgErr(true)} />
          )}
        </div>
        <div className={styles.listInfo} onClick={onPreview}>
          <span className={styles.listName}>{image.name}</span>
          <span className={styles.listMeta}>{formatDate(image.createdAt)}</span>
        </div>
        <div className={styles.listRight}>
          <span className="size-badge">{formatSize(image.size)}</span>
          <div className={styles.menuWrap} ref={menuRef}>
            <button className="btn btn-icon btn-ghost btn-sm" onClick={e => { e.stopPropagation(); setMenuOpen(o => !o); }}>
              <MoreVertical size={15} />
            </button>
            {menuOpen && (
              <div className="dropdown">
                <button className="dropdown-item" onClick={() => { setMenuOpen(false); onPreview(); }}><Expand size={14} /> Preview</button>
                <button className="dropdown-item danger" onClick={() => { setMenuOpen(false); onDelete(); }}><Trash2 size={14} /> Delete</button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`card ${styles.card} animate-in`}>
      <div className={styles.thumb} onClick={onPreview}>
        {imgErr ? (
          <div className={styles.imgErr}><ImageIcon size={32} /></div>
        ) : (
          <img
            src={image.url}
            alt={image.name}
            onError={() => setImgErr(true)}
            loading="lazy"
          />
        )}
        <div className={styles.overlay}>
          <button className={`btn btn-sm ${styles.previewBtn}`} onClick={onPreview}>
            <Expand size={13} /> Preview
          </button>
        </div>
      </div>

      <div className={styles.info}>
        <div className={styles.infoLeft}>
          <p className={styles.imgName} title={image.name}>{image.name}</p>
          <span className="size-badge">{formatSize(image.size)}</span>
        </div>
        <div className={styles.menuWrap} ref={menuRef}>
          <button
            className={`btn btn-icon btn-ghost btn-sm ${styles.menuBtn}`}
            onClick={e => { e.stopPropagation(); setMenuOpen(o => !o); }}
          >
            <MoreVertical size={14} />
          </button>
          {menuOpen && (
            <div className="dropdown" style={{ right: 0 }}>
              <button className="dropdown-item" onClick={() => { setMenuOpen(false); onPreview(); }}><Expand size={14} /> Preview</button>
              <button className="dropdown-item danger" onClick={() => { setMenuOpen(false); onDelete(); }}><Trash2 size={14} /> Delete</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
