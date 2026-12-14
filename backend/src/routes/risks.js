import express from 'express';
import { query } from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();
router.use(authenticate);

router.get('/analysis/:analysisId', async (req, res, next) => {
  try {
    const check = await query(
      `SELECT a.id FROM analyses a
       JOIN documents d ON d.id = a.document_id
       WHERE a.id = $1 AND d.user_id = $2`,
      [req.params.analysisId, req.user.id]
    );
    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'Analysis not found' });
    }

    const risksRes = await query(
      `SELECT r.*, c.clause_number, c.category AS clause_category, c.clause_text, c.page_number
       FROM risks r
       JOIN clauses c ON c.id = r.clause_id
       WHERE r.analysis_id = $1
       ORDER BY c.created_at ASC`,
      [req.params.analysisId]
    );
    return res.json({ risks: risksRes.rows });
  } catch (err) {
    return next(err);
  }
});

export default router;
