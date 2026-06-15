import React, { useEffect } from 'react';
import { X, Download } from 'lucide-react';
import { formatSize, formatDate } from '../utils/format';

export default function ImageLightbox({ image, onClose }) {
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const isMobile = window.innerWidth <= 768;

  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        zIndex: 2000, padding: isMobile ? '12px 12px' : '24px', animation: 'fadeIn 0.2s ease',
        boxSizing: 'border-box',
      }}
      onClick={onClose}
    >
      {/* Top bar */}
      <div
        style={{
          display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
          width: '100%', maxWidth: 900, marginBottom: isMobile ? 10 : 16,
          padding: '0 4px', gap: 8,
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ minWidth: 0, flex: 1 }}>
          <p style={{
            fontWeight: 600, fontSize: isMobile ? 13 : 16, color: '#fff',
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {image.name}
          </p>
          <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', marginTop: 2 }}>
            {formatSize(image.size)} · {formatDate(image.createdAt)}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
          <a
            href={image.url}
            download={image.name}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost btn-sm"
            style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.2)', fontSize: isMobile ? 12 : 14, padding: isMobile ? '4px 8px' : undefined }}
            onClick={e => e.stopPropagation()}
          >
            <Download size={13} /> {!isMobile && 'Download'}
          </a>
          <button
            className="btn btn-ghost btn-sm"
            style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.2)', fontSize: isMobile ? 12 : 14, padding: isMobile ? '4px 8px' : undefined }}
            onClick={onClose}
          >
            <X size={13} /> {!isMobile && 'Close'}
          </button>
        </div>
      </div>

      {/* Image */}
      <div
        style={{
          width: '100%', maxWidth: 900,
          maxHeight: isMobile ? '75vh' : '75vh',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flex: 1, minHeight: 0,
        }}
        onClick={e => e.stopPropagation()}
      >
        <img
          src={image.url}
          alt={image.name}
          style={{
            maxWidth: '100%',
            maxHeight: isMobile ? '70vh' : '75vh',
            width: 'auto', height: 'auto',
            borderRadius: isMobile ? 8 : 12,
            boxShadow: '0 24px 80px rgba(0,0,0,0.7)',
            objectFit: 'contain',
            display: 'block',
          }}
        />
      </div>

      <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginTop: isMobile ? 8 : 16, flexShrink: 0 }}>
        {isMobile ? 'Tap outside to close' : 'Press ESC or click outside to close'}
      </p>
    </div>
  );
}