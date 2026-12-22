const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const { Readable } = require('stream');

function isBlob(pathname) { return typeof pathname === 'string' && pathname.startsWith('blob:resumes/'); }

async function storeResume(file) {
  if (process.env.RESUME_STORAGE !== 'blob') return file.path;
  const { put } = await import('@vercel/blob');
  const key = 'resumes/' + crypto.randomUUID() + path.extname(file.originalname).toLowerCase();
  const result = await put(key, file.buffer, { access: 'private', contentType: file.mimetype, addRandomSuffix: false });
  return 'blob:' + result.pathname;
}

async function deleteStoredResume(storagePath) {
  if (!storagePath) return;
  if (isBlob(storagePath)) {
    const { del } = await import('@vercel/blob');
    await del(storagePath.slice(5));
  } else {
    await fs.unlink(storagePath).catch((error) => { if (error.code !== 'ENOENT') throw error; });
  }
}

async function readStoredResume(storagePath) {
  if (isBlob(storagePath)) {
    const { get } = await import('@vercel/blob');
    const result = await get(storagePath.slice(5), { access: 'private' });
    return result?.statusCode === 200 ? Readable.fromWeb(result.stream) : null;
  }
  try {
    const handle = await fs.open(path.resolve(storagePath), 'r');
    return handle.createReadStream();
  } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}

module.exports = { storeResume, deleteStoredResume, readStoredResume };
