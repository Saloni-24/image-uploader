const express = require('express');
const router = express.Router();
const Folder = require('../models/Folder');
const Image = require('../models/Image');
const { protect } = require('../middleware/auth');

// Helper: recursively compute total size of a folder (all nested images)
async function computeFolderSize(folderId, ownerId) {
  // Get all descendant folder IDs using path prefix matching
  const folder = await Folder.findById(folderId);
  if (!folder) return 0;

  // Find all folders whose path starts with this folder's path
  const pathPrefix = folder.path ? `${folder.path}/${folderId}` : `${folderId}`;
  
  const descendantFolders = await Folder.find({
    owner: ownerId,
    $or: [
      { _id: folderId },
      { path: { $regex: `^${pathPrefix}` } },
    ],
  }).select('_id');

  const folderIds = descendantFolders.map((f) => f._id);

  const result = await Image.aggregate([
    { $match: { folder: { $in: folderIds }, owner: ownerId } },
    { $group: { _id: null, totalSize: { $sum: '$size' } } },
  ]);

  return result.length > 0 ? result[0].totalSize : 0;
}

// GET /api/folders - list folders at root or inside a parent
router.get('/', protect, async (req, res) => {
  try {
    const { parent = null } = req.query;

    const query = { owner: req.user._id, parent: parent || null };
    const folders = await Folder.find(query).sort({ name: 1 });

    // Attach size to each folder
    const foldersWithSize = await Promise.all(
      folders.map(async (folder) => {
        const size = await computeFolderSize(folder._id, req.user._id);
        return { ...folder.toObject(), totalSize: size };
      })
    );

    res.json({ success: true, data: foldersWithSize });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/folders/:id - get single folder with breadcrumb
router.get('/:id', protect, async (req, res) => {
  try {
    const folder = await Folder.findOne({
      _id: req.params.id,
      owner: req.user._id,
    });

    if (!folder) {
      return res.status(404).json({ success: false, message: 'Folder not found' });
    }

    // Build breadcrumb from path
    const pathIds = folder.path ? folder.path.split('/').filter(Boolean) : [];
    const breadcrumb = await Promise.all(
      pathIds.map((id) => Folder.findById(id).select('name _id'))
    );
    breadcrumb.push({ _id: folder._id, name: folder.name });

    const totalSize = await computeFolderSize(folder._id, req.user._id);

    res.json({
      success: true,
      data: { ...folder.toObject(), totalSize, breadcrumb },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/folders - create a folder
router.post('/', protect, async (req, res) => {
  try {
    const { name, parent = null } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Folder name is required' });
    }

    // Validate parent belongs to user
    let parentPath = '';
    let depth = 0;

    if (parent) {
      const parentFolder = await Folder.findOne({
        _id: parent,
        owner: req.user._id,
      });

      if (!parentFolder) {
        return res.status(404).json({ success: false, message: 'Parent folder not found' });
      }

      parentPath = parentFolder.path
        ? `${parentFolder.path}/${parentFolder._id}`
        : `${parentFolder._id}`;
      depth = parentFolder.depth + 1;
    }

    const folder = await Folder.create({
      name: name.trim(),
      owner: req.user._id,
      parent: parent || null,
      path: parentPath,
      depth,
    });

    res.status(201).json({ success: true, data: folder });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A folder with this name already exists here',
      });
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/folders/:id - rename folder
router.put('/:id', protect, async (req, res) => {
  try {
    const { name } = req.body;

    const folder = await Folder.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { name: name.trim() },
      { new: true, runValidators: true }
    );

    if (!folder) {
      return res.status(404).json({ success: false, message: 'Folder not found' });
    }

    res.json({ success: true, data: folder });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/folders/:id - delete folder and all its contents recursively
router.delete('/:id', protect, async (req, res) => {
  try {
    const folder = await Folder.findOne({
      _id: req.params.id,
      owner: req.user._id,
    });

    if (!folder) {
      return res.status(404).json({ success: false, message: 'Folder not found' });
    }

    // Find all descendant folders
    const pathPrefix = folder.path
      ? `${folder.path}/${folder._id}`
      : `${folder._id}`;

    const allFolders = await Folder.find({
      owner: req.user._id,
      $or: [{ _id: folder._id }, { path: { $regex: `^${pathPrefix}` } }],
    }).select('_id');

    const folderIds = allFolders.map((f) => f._id);

    // Delete all images in those folders
    await Image.deleteMany({ folder: { $in: folderIds }, owner: req.user._id });

    // Delete all folders
    await Folder.deleteMany({ _id: { $in: folderIds } });

    res.json({ success: true, message: 'Folder and all contents deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
module.exports.computeFolderSize = computeFolderSize;
