import express from 'express';
import { query } from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();
router.use(authenticate);

function compareClauses(clausesA, clausesB) {
  const mapA = new Map(clausesA.map((c) => [c.clause_number, c]));
  const mapB = new Map(clausesB.map((c) => [c.clause_number, c]));

  const added = [];
  const removed = [];
  const modified = [];
  const unchanged = [];

  for (const [num, cB] of mapB.entries()) {
    if (!mapA.has(num)) {
      added.push({
        clause_number: num,
        category: cB.category,
        text_b: cB.clause_text,
        risk_implication: 'Newly introduced clause — review obligations and protections.',
      });
    } else {
      const cA = mapA.get(num);
      if (cA.clause_text.trim() !== cB.clause_text.trim()) {
        modified.push({
          clause_number: num,
          category: cB.category,
          text_a: cA.clause_text,
          text_b: cB.clause_text,
          risk_implication: 'Clause wording changed — verify whether protections were removed or obligations increased.',
        });
      } else {
        unchanged.push({ clause_number: num, category: cB.category });
      }
    }
  }

  for (const [num, cA] of mapA.entries()) {
    if (!mapB.has(num)) {
      removed.push({
        clause_number: num,
        category: cA.category,
        text_a: cA.clause_text,
        risk_implication: 'Clause was removed — check if a key protection was dropped.',
      });
    }
  }

  return {
    added,
    removed,
    modified,
    unchanged_count: unchanged.length,
    summary: `Comparison complete: ${added.length} added, ${removed.length} removed, ${modified.length} modified, ${unchanged.length} unchanged.`,
  };
}

router.post('/', async (req, res, next) => {
  const { documentAId, documentBId } = req.body;
  if (!documentAId || !documentBId) {
    return res.status(400).json({ error: 'documentAId and documentBId are required' });
  }
  if (documentAId === documentBId) {
    return res.status(400).json({ error: 'Please select two different documents to compare' });
  }

  try {
    const docsRes = await query(
      'SELECT id, filename FROM documents WHERE id IN ($1, $2) AND user_id = $3',
      [documentAId, documentBId, req.user.id]
    );
    if (docsRes.rows.length < 2) {
      return res.status(404).json({ error: 'One or both documents were not found' });
    }

    const clausesARes = await query(
      'SELECT clause_number, category, clause_text FROM clauses WHERE document_id = $1 ORDER BY created_at ASC',
      [documentAId]
    );
    const clausesBRes = await query(
      'SELECT clause_number, category, clause_text FROM clauses WHERE document_id = $1 ORDER BY created_at ASC',
      [documentBId]
    );

    const comparisonResult = compareClauses(clausesARes.rows, clausesBRes.rows);

    const insertRes = await query(
      `INSERT INTO comparisons (user_id, document_a_id, document_b_id, comparison_result, status)
       VALUES ($1, $2, $3, $4, 'completed')
       RETURNING *`,
      [req.user.id, documentAId, documentBId, JSON.stringify(comparisonResult)]
    );

    return res.status(201).json({ comparison: insertRes.rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const result = await query(
      `SELECT c.*, da.filename AS document_a_name, db.filename AS document_b_name
       FROM comparisons c
       JOIN documents da ON da.id = c.document_a_id
       JOIN documents db ON db.id = c.document_b_id
       WHERE c.user_id = $1
       ORDER BY c.created_at DESC`,
      [req.user.id]
    );
    return res.json({ comparisons: result.rows });
  } catch (err) {
    return next(err);
  }
});

export default router;
