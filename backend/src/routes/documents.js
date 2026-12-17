import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { query, getClient } from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';
import {
  validateFileSignature,
  extractDocumentText,
  segmentClauses,
} from '../services/documentProcessor.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const MAX_FILE_SIZE_MB = Number(process.env.MAX_FILE_SIZE_MB || 50);
const MAX_PAGE_LIMIT = Number(process.env.MAX_PAGE_LIMIT || 100);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuidv4()}${ext}`);
  },
});

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx', '.jpg', '.jpeg', '.png']);

const upload = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return cb(new Error('Unsupported file format. Only PDF, DOCX, JPG, and PNG files are allowed.'));
    }
    return cb(null, true);
  },
});

const router = express.Router();
router.use(authenticate);

router.post('/upload', (req, res, next) => {
  upload.array('files', 20)(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: `File exceeds maximum size limit of ${MAX_FILE_SIZE_MB}MB.` });
      }
      return res.status(400).json({ error: err.message });
    }
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    return next();
  });
}, async (req, res, next) => {
  const files = req.files && req.files.length > 0 ? req.files : req.file ? [req.file] : [];
  if (files.length === 0) {
    return res.status(400).json({ error: 'No document file provided.' });
  }

  const cleanupFiles = () => {
    for (const f of files) {
      if (f.path && fs.existsSync(f.path)) fs.unlinkSync(f.path);
    }
  };

  const category = req.body.category || 'General Business Agreements';
  const jurisdiction = req.body.jurisdiction || null;

  try {
    let combinedText = '';
    let totalPages = 0;
    let totalSize = 0;

    for (const file of files) {
      const ext = path.extname(file.originalname).toLowerCase();
      const fileType =
        ext === '.pdf' ? 'PDF' : ext === '.docx' ? 'DOCX' : ext === '.png' ? 'PNG' : 'JPG';

      const buffer = fs.readFileSync(file.path);
      if (!validateFileSignature(buffer, ext)) {
        cleanupFiles();
        return res.status(400).json({ error: `Invalid ${fileType} file signature for ${file.originalname}.` });
      }

      let extracted;
      try {
        extracted = await extractDocumentText(file.path, fileType);
      } catch {
        cleanupFiles();
        return res.status(400).json({ error: `Failed to extract text from ${file.originalname}.` });
      }

      if (extracted.text) {
        combinedText += (combinedText ? '\n\n' : '') + extracted.text;
      }
      totalPages += extracted.pageCount || 1;
      totalSize += file.size;
    }

    if (!combinedText || combinedText.length < 20) {
      cleanupFiles();
      return res.status(400).json({ error: 'Document appears empty or unreadable. Please ensure the text is clear and legible.' });
    }

    if (totalPages > MAX_PAGE_LIMIT) {
      cleanupFiles();
      return res.status(400).json({ error: `Document exceeds maximum page limit of ${MAX_PAGE_LIMIT} pages.` });
    }

    const primaryFile = files[0];
    const primaryExt = path.extname(primaryFile.originalname).toLowerCase();
    const primaryType =
      files.length > 1
        ? 'IMAGES'
        : primaryExt === '.pdf'
          ? 'PDF'
          : primaryExt === '.docx'
            ? 'DOCX'
            : primaryExt === '.png'
              ? 'PNG'
              : 'JPG';
    const displayName =
      files.length > 1
        ? `${primaryFile.originalname} (+${files.length - 1} more)`
        : primaryFile.originalname;

    const clauses = segmentClauses(combinedText, totalPages);
    const client = await getClient();
    try {
      await client.query('BEGIN');
      const docRes = await client.query(
        `INSERT INTO documents (user_id, filename, file_type, file_size, storage_path, category, jurisdiction, processing_status, extracted_text, page_count)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'processed', $8, $9)
         RETURNING id, user_id, filename, file_type, file_size, category, jurisdiction, processing_status, page_count, created_at`,
        [
          req.user.id,
          displayName,
          primaryType,
          totalSize,
          primaryFile.path,
          category,
          jurisdiction,
          combinedText,
          totalPages,
        ]
      );
      const doc = docRes.rows[0];

      for (const c of clauses) {
        await client.query(
          `INSERT INTO clauses (document_id, clause_number, category, clause_text, page_number)
           VALUES ($1, $2, $3, $4, $5)`,
          [doc.id, c.clause_number, c.category, c.clause_text, c.page_number]
        );
      }

      await client.query(
        `INSERT INTO revisions (document_id, version_number) VALUES ($1, 1)`,
        [doc.id]
      );

      await client.query('COMMIT');
      return res.status(201).json({
        document: doc,
        clauseCount: clauses.length,
      });
    } catch (dbErr) {
      await client.query('ROLLBACK');
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
      throw dbErr;
    } finally {
      client.release();
    }
  } catch (err) {
    return next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));
    const offset = (page - 1) * limit;

    const result = await query(
      `SELECT d.id, d.filename, d.file_type, d.file_size, d.category, d.jurisdiction,
              d.processing_status, d.page_count, d.created_at,
              (SELECT COUNT(*)::int FROM clauses c WHERE c.document_id = d.id) AS clause_count,
              (SELECT a.id FROM analyses a WHERE a.document_id = d.id AND a.status = 'completed' ORDER BY a.created_at DESC LIMIT 1) AS latest_analysis_id,
              (SELECT a.overall_risk FROM analyses a WHERE a.document_id = d.id AND a.status = 'completed' ORDER BY a.created_at DESC LIMIT 1) AS latest_overall_risk
       FROM documents d
       WHERE d.user_id = $1
       ORDER BY d.created_at DESC
       LIMIT $2 OFFSET $3`,
      [req.user.id, limit, offset]
    );

    const countRes = await query('SELECT COUNT(*)::int AS total FROM documents WHERE user_id = $1', [
      req.user.id,
    ]);

    return res.json({
      documents: result.rows,
      total: countRes.rows[0].total,
      page,
      limit,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const docRes = await query(
      `SELECT id, user_id, filename, file_type, file_size, category, jurisdiction,
              processing_status, extracted_text, page_count, created_at
       FROM documents WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.user.id]
    );
    if (docRes.rows.length === 0) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const clausesRes = await query(
      `SELECT id, clause_number, category, clause_text, page_number, created_at
       FROM clauses WHERE document_id = $1 ORDER BY created_at ASC`,
      [req.params.id]
    );

    return res.json({
      document: docRes.rows[0],
      clauses: clausesRes.rows,
    });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const docRes = await query(
      'SELECT id, storage_path FROM documents WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    if (docRes.rows.length === 0) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const storagePath = docRes.rows[0].storage_path;
    await query('DELETE FROM documents WHERE id = $1 AND user_id = $2', [
      req.params.id,
      req.user.id,
    ]);

    if (storagePath && fs.existsSync(storagePath)) {
      fs.unlinkSync(storagePath);
    }

    return res.json({ message: 'Document and associated analyses deleted' });
  } catch (err) {
    return next(err);
  }
});

export default router;
