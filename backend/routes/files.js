const express = require('express');
const multer = require('multer');
const { minioClient, BUCKET_NAME } = require('../config/minio');
const File = require('../models/File');
const auth = require('../middleware/auth');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
});

router.post('/upload', auth, (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'File too large. Maximum size is 50 MB.' });
      }
      return res.status(400).json({ error: err.message });
    }
    if (err) return next(err);
    next();
  });
}, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const userId = req.user._id.toString();
    const timestamp = Date.now();
    const originalName = req.file.originalname;
    const storageKey = `${userId}/${timestamp}-${originalName}`;

    await minioClient.putObject(
      BUCKET_NAME,
      storageKey,
      req.file.buffer,
      req.file.size,
      { 'Content-Type': req.file.mimetype }
    );

    const fileDoc = new File({
      originalName,
      mimeType: req.file.mimetype,
      size: req.file.size,
      storageKey,
      user: req.user._id,
    });

    await fileDoc.save();

    res.status(201).json({
      file: {
        id: fileDoc._id,
        originalName: fileDoc.originalName,
        mimeType: fileDoc.mimeType,
        size: fileDoc.size,
        createdAt: fileDoc.createdAt,
      },
    });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: 'Upload failed' });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    const files = await File.find({ user: req.user._id }).sort({ createdAt: -1 });

    const filesWithUrls = files.map((file) => ({
      id: file._id,
      originalName: file.originalName,
      mimeType: file.mimeType,
      size: file.size,
      createdAt: file.createdAt,
      url: `/api/files/stream/${file._id}?token=${req.token}`,
    }));

    res.json({ files: filesWithUrls });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch files' });
  }
});

router.get('/stream/:id', auth, async (req, res) => {
  try {
    const file = await File.findOne({ _id: req.params.id, user: req.user._id });
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    const stat = await minioClient.statObject(BUCKET_NAME, file.storageKey);
    res.set('Content-Type', file.mimeType);
    res.set('Content-Length', stat.size);
    res.set('Content-Disposition', 'inline');

    const stream = await minioClient.getObject(BUCKET_NAME, file.storageKey);
    stream.on('error', (err) => {
      console.error('Stream error:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to stream file' });
      }
    });
    stream.pipe(res);
  } catch (err) {
    console.error('Stream error:', err);
    res.status(500).json({ error: 'Failed to stream file' });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const file = await File.findOne({ _id: req.params.id, user: req.user._id });
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    await minioClient.removeObject(BUCKET_NAME, file.storageKey);
    await File.findByIdAndDelete(file._id);

    res.json({ message: 'File deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete file' });
  }
});

module.exports = router;
