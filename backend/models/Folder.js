const mongoose = require('mongoose');

const folderSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Folder name is required'],
      trim: true,
      maxlength: [100, 'Folder name cannot exceed 100 characters'],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Folder',
      default: null, // null = root folder
    },
    // Ancestry path for efficient nested queries (materialized path pattern)
    path: {
      type: String,
      default: '',
    },
    depth: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// Compound index: user can't have two folders with same name under same parent
folderSchema.index({ owner: 1, parent: 1, name: 1 }, { unique: true });
folderSchema.index({ owner: 1 });
folderSchema.index({ path: 1 });

module.exports = mongoose.model('Folder', folderSchema);
