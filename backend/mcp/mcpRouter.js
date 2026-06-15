/**
 * MCP (Model Context Protocol) Compatible API Router
 *
 * BONUS FEATURE: This exposes backend actions as MCP-compatible tools.
 * An AI assistant like Claude Desktop can connect to this MCP server
 * and interact with the application through natural language.
 *
 * Example: "Create a folder called Campaigns inside Projects"
 * → Claude calls mcp_create_folder({ name: "Campaigns", parentName: "Projects" })
 * → This endpoint handles the logic and returns the result.
 *
 * Usage with Claude Desktop (mcp_config.json):
 * {
 *   "mcpServers": {
 *     "dobby-drive": {
 *       "url": "http://localhost:5000/api/mcp/sse",
 *       "transport": "sse"
 *     }
 *   }
 * }
 */

const express = require('express');
const router = express.Router();
const Folder = require('../models/Folder');
const Image = require('../models/Image');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// MCP auth middleware (uses same JWT)
const mcpAuth = async (req, res, next) => {
  const token =
    req.headers.authorization?.split(' ')[1] ||
    req.query.token;

  if (!token) {
    return res.status(401).json({ error: 'MCP requires authentication token' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id);
    if (!req.user) throw new Error();
    next();
  } catch {
    res.status(401).json({ error: 'Invalid MCP token' });
  }
};

// GET /api/mcp/tools - list all available MCP tools (tool discovery)
router.get('/tools', (req, res) => {
  res.json({
    tools: [
      {
        name: 'create_folder',
        description: 'Create a new folder. Optionally nest it inside a parent folder by name or ID.',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Name for the new folder' },
            parentName: { type: 'string', description: 'Name of the parent folder (optional)' },
            parentId: { type: 'string', description: 'ID of the parent folder (optional, takes priority over parentName)' },
          },
          required: ['name'],
        },
      },
      {
        name: 'list_folders',
        description: 'List all folders at root level or inside a specific folder.',
        inputSchema: {
          type: 'object',
          properties: {
            parentName: { type: 'string', description: 'Parent folder name to list inside (optional, omit for root)' },
            parentId: { type: 'string', description: 'Parent folder ID (optional)' },
          },
        },
      },
      {
        name: 'upload_image',
        description: 'Upload an image to a specific folder.',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Display name for the image' },
            folderName: { type: 'string', description: 'Name of the folder to upload into' },
            folderId: { type: 'string', description: 'ID of the folder (takes priority over folderName)' },
            imageUrl: { type: 'string', description: 'Public URL of the image to save' },
            imageSize: { type: 'number', description: 'Size in bytes' },
          },
          required: ['name'],
        },
      },
      {
        name: 'list_images',
        description: 'List all images inside a specific folder.',
        inputSchema: {
          type: 'object',
          properties: {
            folderName: { type: 'string', description: 'Folder name to list images from' },
            folderId: { type: 'string', description: 'Folder ID (takes priority)' },
          },
        },
      },
      {
        name: 'delete_folder',
        description: 'Delete a folder and all its contents recursively.',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Name of the folder to delete' },
            id: { type: 'string', description: 'ID of the folder (takes priority over name)' },
          },
        },
      },
    ],
  });
});

// POST /api/mcp/call - execute an MCP tool call
router.post('/call', mcpAuth, async (req, res) => {
  const { tool, input = {} } = req.body;

  if (!tool) {
    return res.status(400).json({ error: 'Tool name is required' });
  }

  try {
    switch (tool) {
      // ─── CREATE FOLDER ────────────────────────────────────────────
      case 'create_folder': {
        const { name, parentName, parentId } = input;
        if (!name) return res.status(400).json({ error: 'Folder name is required' });

        let parent = null;
        let parentPath = '';
        let depth = 0;

        if (parentId || parentName) {
          const query = parentId
            ? { _id: parentId, owner: req.user._id }
            : { name: parentName, owner: req.user._id };

          const parentFolder = await Folder.findOne(query);
          if (!parentFolder) {
            return res.status(404).json({ error: `Parent folder "${parentName || parentId}" not found` });
          }

          parent = parentFolder._id;
          parentPath = parentFolder.path
            ? `${parentFolder.path}/${parentFolder._id}`
            : `${parentFolder._id}`;
          depth = parentFolder.depth + 1;
        }

        const folder = await Folder.create({
          name: name.trim(),
          owner: req.user._id,
          parent,
          path: parentPath,
          depth,
        });

        return res.status(201).json({
          success: true,
          message: `Folder "${folder.name}" created${parent ? ` inside "${input.parentName || input.parentId}"` : ' at root'}`,
          data: folder,
        });
      }

      // ─── LIST FOLDERS ─────────────────────────────────────────────
      case 'list_folders': {
        const { parentName, parentId } = input;
        let parentRef = null;

        if (parentId || parentName) {
          const query = parentId
            ? { _id: parentId, owner: req.user._id }
            : { name: parentName, owner: req.user._id };

          const parentFolder = await Folder.findOne(query);
          if (!parentFolder) {
            return res.status(404).json({ error: `Folder "${parentName || parentId}" not found` });
          }
          parentRef = parentFolder._id;
        }

        const folders = await Folder.find({
          owner: req.user._id,
          parent: parentRef,
        }).sort({ name: 1 });

        return res.json({
          success: true,
          count: folders.length,
          data: folders.map((f) => ({ id: f._id, name: f.name, depth: f.depth })),
        });
      }

      // ─── UPLOAD IMAGE (URL-based for MCP) ─────────────────────────
      case 'upload_image': {
        const { name, folderName, folderId, imageUrl, imageSize = 0 } = input;
        if (!name) return res.status(400).json({ error: 'Image name is required' });

        const query = folderId
          ? { _id: folderId, owner: req.user._id }
          : folderName
          ? { name: folderName, owner: req.user._id }
          : null;

        if (!query) return res.status(400).json({ error: 'folderName or folderId is required' });

        const folder = await Folder.findOne(query);
        if (!folder) {
          return res.status(404).json({ error: `Folder "${folderName || folderId}" not found` });
        }

        const image = await Image.create({
          name: name.trim(),
          url: imageUrl || 'https://via.placeholder.com/400x300',
          size: imageSize,
          mimeType: 'image/jpeg',
          folder: folder._id,
          owner: req.user._id,
        });

        return res.status(201).json({
          success: true,
          message: `Image "${image.name}" saved to folder "${folder.name}"`,
          data: image,
        });
      }

      // ─── LIST IMAGES ──────────────────────────────────────────────
      case 'list_images': {
        const { folderName, folderId } = input;
        const query = folderId
          ? { _id: folderId, owner: req.user._id }
          : { name: folderName, owner: req.user._id };

        const folder = await Folder.findOne(query);
        if (!folder) {
          return res.status(404).json({ error: `Folder "${folderName || folderId}" not found` });
        }

        const images = await Image.find({ folder: folder._id, owner: req.user._id });
        return res.json({
          success: true,
          count: images.length,
          data: images.map((img) => ({
            id: img._id,
            name: img.name,
            url: img.url,
            size: img.size,
          })),
        });
      }

      // ─── DELETE FOLDER ────────────────────────────────────────────
      case 'delete_folder': {
        const { name, id } = input;
        const query = id
          ? { _id: id, owner: req.user._id }
          : { name, owner: req.user._id };

        const folder = await Folder.findOne(query);
        if (!folder) {
          return res.status(404).json({ error: `Folder "${name || id}" not found` });
        }

        const pathPrefix = folder.path
          ? `${folder.path}/${folder._id}`
          : `${folder._id}`;

        const allFolders = await Folder.find({
          owner: req.user._id,
          $or: [{ _id: folder._id }, { path: { $regex: `^${pathPrefix}` } }],
        }).select('_id');

        const folderIds = allFolders.map((f) => f._id);
        await Image.deleteMany({ folder: { $in: folderIds }, owner: req.user._id });
        await Folder.deleteMany({ _id: { $in: folderIds } });

        return res.json({
          success: true,
          message: `Folder "${folder.name}" and all its contents have been deleted`,
        });
      }

      default:
        return res.status(400).json({ error: `Unknown tool: ${tool}` });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
