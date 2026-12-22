const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const backendRoot = path.resolve(__dirname, '../..');
const configuredDir = process.env.UPLOAD_DIR || '../uploads/resumes';
const uploadDir = path.isAbsolute(configuredDir)
  ? configuredDir
  : path.resolve(backendRoot, configuredDir);
const blobStorage = process.env.RESUME_STORAGE === 'blob';
if (!blobStorage && !fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const ALLOWED_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);
const ALLOWED_EXTS = new Set(['.pdf', '.doc', '.docx']);
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const storage = blobStorage ? multer.memoryStorage() : multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    // Randomized UUID prevents path traversal and filename collisions
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_MIMES.has(file.mimetype) || !ALLOWED_EXTS.has(ext)) {
    return cb(new Error('Invalid file type. Only PDF, DOC, and DOCX are allowed.'), false);
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: blobStorage ? 4 * 1024 * 1024 : MAX_FILE_SIZE },
});

// Magic-byte verification after Multer writes to disk
const verifyMagicBytes = (req, res, next) => {
  if (!req.file) return next();

  const filePath = req.file.path;
  const buffer = req.file.buffer ? req.file.buffer.subarray(0, 4) : Buffer.alloc(4);
  if (filePath) {
    const fd = fs.openSync(filePath, 'r');
    try { fs.readSync(fd, buffer, 0, 4, 0); } finally { fs.closeSync(fd); }
  }

  const hex = buffer.toString('hex').toUpperCase();
  const isPDF = hex.startsWith('25504446'); // %PDF
  const isDOCX = hex.startsWith('504B0304'); // ZIP header for .docx
  const isDOC = hex.startsWith('D0CF11E0'); // OLE2 header for .doc

  if (!isPDF && !isDOCX && !isDOC) {
    if (filePath) fs.unlinkSync(filePath);
    return res.status(400).json({ error: 'File content does not match an allowed resume format.' });
  }
  next();
};

module.exports = { upload, verifyMagicBytes };
