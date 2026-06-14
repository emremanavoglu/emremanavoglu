import path from 'path';

// Centralized writable paths. In production (e.g. Render) these can be pointed
// at a mounted persistent disk via the DATA_DIR / UPLOADS_DIR env vars.
// Defaults keep local dev working with no configuration.
export const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
export const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(__dirname, '..', 'uploads');
