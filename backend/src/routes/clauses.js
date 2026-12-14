import express from 'express';
import { query } from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();
router.use(authenticate);

router.get('/document/:documentId', async (req, res, next) => {
  try {
    const docCheck = await query('SELECT id FROM documents WHERE id = $1 AND user_id = $2', [
      req.params.documentId,
      req.user.id,
    ]);
    if (docCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const clausesRes = await query(
      `SELECT id, clause_number, category, clause_text, page_number, created_at
       FROM clauses WHERE document_id = $1 ORDER BY created_at ASC`,
      [req.params.documentId]
    );
    return res.json({ clauses: clausesRes.rows });
  } catch (err) {
    return next(err);
  }
});

export default router;
