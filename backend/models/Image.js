const mongoose = require('mongoose');

const imageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Image name is required'],
      trim: true,
      maxlength: [200, 'Image name cannot exceed 200 characters'],
    },
    url: {
      type: String,
      required: true,
    },
    publicId: {
      type: String, // Cloudinary public ID for deletion
      default: null,
    },
    size: {
      type: Number, // Size in bytes
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    folder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Folder',
      required: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

imageSchema.index({ owner: 1 });
imageSchema.index({ folder: 1 });

module.exports = mongoose.model('Image', imageSchema);
