import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FolderPlus, Upload, LogOut, Zap, ChevronRight, Home,
  Grid, List, Search, X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import FolderCard from '../components/FolderCard';
import ImageCard from '../components/ImageCard';
import CreateFolderModal from '../components/CreateFolderModal';
import UploadImageModal from '../components/UploadImageModal';
import ImageLightbox from '../components/ImageLightbox';
import styles from './DrivePage.module.css';

export default function DrivePage() {
  const { folderId } = useParams();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [folders, setFolders] = useState([]);
  const [images, setImages] = useState([]);
  const [breadcrumb, setBreadcrumb] = useState([]);
  const [currentFolder, setCurrentFolder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid'); // grid | list

  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [showUploadImage, setShowUploadImage] = useState(false);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const loadContents = useCallback(async () => {
    setLoading(true);
    try {
      const [foldersRes, imagesRes] = await Promise.all([
        api.get('/folders', { params: { parent: folderId || '' } }),
        folderId ? api.get('/images', { params: { folder: folderId } }) : Promise.resolve({ data: { data: [] } }),
      ]);

      setFolders(foldersRes.data.data);
      setImages(imagesRes.data.data);

      // Load current folder info + breadcrumb
      if (folderId) {
        const folderRes = await api.get(`/folders/${folderId}`);
        setCurrentFolder(folderRes.data.data);
        setBreadcrumb(folderRes.data.data.breadcrumb || []);
      } else {
        setCurrentFolder(null);
        setBreadcrumb([]);
      }
    } catch (err) {
      toast.error('Failed to load contents');
    } finally {
      setLoading(false);
    }
  }, [folderId]);

  useEffect(() => { loadContents(); }, [loadContents]);

  const handleFolderCreated = (folder) => {
    setFolders(prev => [...prev, { ...folder, totalSize: 0 }]);
    setShowCreateFolder(false);
    toast.success(`Folder "${folder.name}" created`);
  };

  const handleImageUploaded = (image) => {
    setImages(prev => [image, ...prev]);
    setShowUploadImage(false);
    toast.success(`"${image.name}" uploaded`);
    loadContents(); // refresh folder sizes
  };

  const handleFolderDelete = async (folder) => {
    if (!confirm(`Delete "${folder.name}" and all its contents? This cannot be undone.`)) return;
    try {
      await api.delete(`/folders/${folder._id}`);
      setFolders(prev => prev.filter(f => f._id !== folder._id));
      toast.success('Folder deleted');
    } catch {
      toast.error('Failed to delete folder');
    }
  };

  const handleImageDelete = async (image) => {
    if (!confirm(`Delete "${image.name}"?`)) return;
    try {
      await api.delete(`/images/${image._id}`);
      setImages(prev => prev.filter(i => i._id !== image._id));
      toast.success('Image deleted');
      loadContents();
    } catch {
      toast.error('Failed to delete image');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
    toast.success('Signed out');
  };

  // Filter by search
  const filteredFolders = folders.filter(f =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const filteredImages = images.filter(i =>
    i.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const hasContent = filteredFolders.length > 0 || filteredImages.length > 0;

  return (
    <div className={styles.layout}>
      {/* ── Sidebar ── */}
      <aside className={styles.sidebar}>
        <div className={styles.sidebarLogo}>
          <Zap size={20} strokeWidth={2.5} />
          <span>DobbyDrive</span>
        </div>

        <nav className={styles.sidebarNav}>
          <button
            className={`${styles.navItem} ${!folderId ? styles.navItemActive : ''}`}
            onClick={() => navigate('/drive')}
          >
            <Home size={16} />
            My Drive
          </button>
        </nav>

        <div className={styles.sidebarFooter}>
          <div className={styles.userInfo}>
            <div className={styles.avatar}>
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div>
              <div className={styles.userName}>{user?.name}</div>
              <div className={styles.userEmail}>{user?.email}</div>
            </div>
          </div>
          <button className={`btn btn-ghost btn-sm ${styles.logoutBtn}`} onClick={handleLogout}>
            <LogOut size={14} />
            Sign out
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className={styles.main}>
        {/* Toolbar */}
        <div className={styles.toolbar}>
          {/* Breadcrumb */}
          <nav className={styles.breadcrumb}>
            <button className={styles.breadcrumbItem} onClick={() => navigate('/drive')}>
              <Home size={14} />
              My Drive
            </button>
            {breadcrumb.map((crumb, i) => (
              <React.Fragment key={crumb._id}>
                <ChevronRight size={14} className={styles.breadcrumbSep} />
                <button
                  className={`${styles.breadcrumbItem} ${i === breadcrumb.length - 1 ? styles.breadcrumbActive : ''}`}
                  onClick={() => navigate(`/drive/${crumb._id}`)}
                >
                  {crumb.name}
                </button>
              </React.Fragment>
            ))}
          </nav>

          {/* Right actions */}
          <div className={styles.toolbarActions}>
            {/* Search */}
            <div className={styles.searchWrap}>
              <Search size={14} className={styles.searchIcon} />
              <input
                className={`input ${styles.searchInput}`}
                placeholder="Search..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button className={styles.clearSearch} onClick={() => setSearchQuery('')}>
                  <X size={12} />
                </button>
              )}
            </div>

            {/* View toggle */}
            <div className={styles.viewToggle}>
              <button
                className={`${styles.viewBtn} ${viewMode === 'grid' ? styles.viewBtnActive : ''}`}
                onClick={() => setViewMode('grid')}
                title="Grid view"
              >
                <Grid size={15} />
              </button>
              <button
                className={`${styles.viewBtn} ${viewMode === 'list' ? styles.viewBtnActive : ''}`}
                onClick={() => setViewMode('list')}
                title="List view"
              >
                <List size={15} />
              </button>
            </div>

            <button className="btn btn-ghost btn-sm" onClick={() => setShowCreateFolder(true)}>
              <FolderPlus size={15} />
              New Folder
            </button>
            {folderId && (
              <button className="btn btn-primary btn-sm" onClick={() => setShowUploadImage(true)}>
                <Upload size={15} />
                Upload Image
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        <div className={styles.content}>
          {loading ? (
            <div className={styles.loadingState}>
              <div className="spinner" style={{ width: 32, height: 32 }} />
              <p>Loading...</p>
            </div>
          ) : !hasContent ? (
            <div className="empty-state animate-in">
              <Zap size={48} />
              <h3 style={{ fontSize: 18, color: 'var(--text-secondary)' }}>
                {searchQuery ? 'No results found' : folderId ? 'This folder is empty' : 'Your drive is empty'}
              </h3>
              <p>
                {searchQuery
                  ? 'Try a different search term'
                  : folderId
                  ? 'Upload images or create subfolders here'
                  : 'Create a folder to get started'}
              </p>
              {!searchQuery && !folderId && (
                <button className="btn btn-primary" onClick={() => setShowCreateFolder(true)}>
                  <FolderPlus size={15} /> Create Folder
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Folders section */}
              {filteredFolders.length > 0 && (
                <section className={styles.section}>
                  <h2 className={styles.sectionTitle}>
                    Folders <span className={styles.count}>{filteredFolders.length}</span>
                  </h2>
                  <div className={viewMode === 'grid' ? styles.grid : styles.listView}>
                    {filteredFolders.map(folder => (
                      <FolderCard
                        key={folder._id}
                        folder={folder}
                        viewMode={viewMode}
                        onOpen={() => navigate(`/drive/${folder._id}`)}
                        onDelete={() => handleFolderDelete(folder)}
                        onRenamed={(updated) => setFolders(prev => prev.map(f => f._id === updated._id ? { ...f, name: updated.name } : f))}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* Images section */}
              {filteredImages.length > 0 && (
                <section className={styles.section}>
                  <h2 className={styles.sectionTitle}>
                    Images <span className={styles.count}>{filteredImages.length}</span>
                  </h2>
                  <div className={viewMode === 'grid' ? styles.imageGrid : styles.listView}>
                    {filteredImages.map(image => (
                      <ImageCard
                        key={image._id}
                        image={image}
                        viewMode={viewMode}
                        onPreview={() => setLightboxImage(image)}
                        onDelete={() => handleImageDelete(image)}
                      />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </main>

      {/* Modals */}
      {showCreateFolder && (
        <CreateFolderModal
          parentId={folderId || null}
          onClose={() => setShowCreateFolder(false)}
          onCreated={handleFolderCreated}
        />
      )}
      {showUploadImage && folderId && (
        <UploadImageModal
          folderId={folderId}
          onClose={() => setShowUploadImage(false)}
          onUploaded={handleImageUploaded}
        />
      )}
      {lightboxImage && (
        <ImageLightbox
          image={lightboxImage}
          onClose={() => setLightboxImage(null)}
        />
      )}
    </div>
  );
}
