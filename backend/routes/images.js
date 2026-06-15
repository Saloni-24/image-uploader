const express = require('express');
const router = express.Router();
const cloudinary = require('cloudinary').v2;
const Image = require('../models/Image');
const Folder = require('../models/Folder');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

// GET /api/images?folder=<id>
router.get('/', protect, async (req, res) => {
  try {
    const { folder } = req.query;
    if (!folder) {
      return res.status(400).json({ success: false, message: 'Folder ID is required' });
    }
    const folderDoc = await Folder.findOne({ _id: folder, owner: req.user._id });
    if (!folderDoc) {
      return res.status(404).json({ success: false, message: 'Folder not found' });
    }
    const images = await Image.find({ folder, owner: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, data: images });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/images - upload image to a folder
router.post('/', protect, upload.single('image'), async (req, res) => {
  try {
    const { name, folder } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Image name is required' });
    }
    if (!folder) {
      return res.status(400).json({ success: false, message: 'Folder ID is required' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Image file is required' });
    }

    const folderDoc = await Folder.findOne({ _id: folder, owner: req.user._id });
    if (!folderDoc) {
      // Delete uploaded file from Cloudinary if folder check fails
      if (req.file.filename) await cloudinary.uploader.destroy(req.file.filename);
      return res.status(404).json({ success: false, message: 'Folder not found' });
    }

    const image = await Image.create({
      name: name.trim(),
      url: req.file.path,           // Cloudinary secure URL
      publicId: req.file.filename,  // Cloudinary public_id (for deletion)
      size: req.file.size,
      mimeType: req.file.mimetype,
      folder,
      owner: req.user._id,
    });

    res.status(201).json({ success: true, data: image });
  } catch (err) {
    // Clean up Cloudinary upload if DB save fails
    if (req.file?.filename) {
      try { await cloudinary.uploader.destroy(req.file.filename); } catch (_) {}
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/images/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const image = await Image.findOne({ _id: req.params.id, owner: req.user._id });
    if (!image) {
      return res.status(404).json({ success: false, message: 'Image not found' });
    }

    // Delete from Cloudinary
    if (image.publicId) {
      try { await cloudinary.uploader.destroy(image.publicId); } catch (_) {}
    }

    await image.deleteOne();
    res.json({ success: true, message: 'Image deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;