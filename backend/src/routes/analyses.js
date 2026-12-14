import express from 'express';
import { query, getClient } from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';
import { analyzeDocumentClauses } from '../services/aiService.js';

const router = express.Router();
router.use(authenticate);

router.post('/start', async (req, res, next) => {
  const { documentId } = req.body;
  if (!documentId) {
    return res.status(400).json({ error: 'documentId is required' });
  }

  try {
    const docRes = await query(
      `SELECT id, filename, category, jurisdiction, processing_status
       FROM documents WHERE id = $1 AND user_id = $2`,
      [documentId, req.user.id]
    );
    if (docRes.rows.length === 0) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const doc = docRes.rows[0];
    if (doc.processing_status !== 'processed') {
      return res.status(400).json({ error: 'Document must be processed before AI analysis' });
    }

    const clausesRes = await query(
      `SELECT id, clause_number, category, clause_text, page_number
       FROM clauses WHERE document_id = $1 ORDER BY created_at ASC`,
      [doc.id]
    );
    const clauses = clausesRes.rows;
    if (clauses.length === 0) {
      return res.status(400).json({ error: 'No clauses found in document' });
    }

    let aiResult;
    try {
      aiResult = await analyzeDocumentClauses(clauses, doc.category, doc.jurisdiction);
    } catch (aiErr) {
      await query(
        `INSERT INTO analyses (document_id, status, summary, ai_provider)
         VALUES ($1, 'failed', $2, $3)`,
        [doc.id, aiErr.message || 'AI analysis failed', process.env.AI_PROVIDER || 'mock']
      );
      return res.status(502).json({
        error: 'AI analysis service failed or returned invalid output. Please retry.',
      });
    }

    const client = await getClient();
    try {
      await client.query('BEGIN');
      const analysisRes = await client.query(
        `INSERT INTO analyses (document_id, status, overall_risk, risk_score, summary, cross_clause_findings, ai_provider, model_version)
         VALUES ($1, 'completed', $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          doc.id,
          aiResult.overall_risk,
          aiResult.risk_score,
          aiResult.summary,
          JSON.stringify(aiResult.cross_clause_findings),
          aiResult.ai_provider,
          aiResult.model_version,
        ]
      );
      const analysis = analysisRes.rows[0];

      for (const f of aiResult.clause_findings) {
        await client.query(
          `INSERT INTO risks (analysis_id, clause_id, risk_level, explanation, potential_impact, suggested_action, suggested_edit, negotiation_message, uncertainty)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            analysis.id,
            f.clause_id,
            f.risk_level,
            f.explanation,
            f.potential_impact,
            f.suggested_action,
            f.suggested_edit,
            f.negotiation_message,
            f.uncertainty,
          ]
        );
      }

      await client.query('COMMIT');
      return res.status(201).json({ analysis });
    } catch (dbErr) {
      await client.query('ROLLBACK');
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
    const result = await query(
      `SELECT a.id, a.document_id, a.status, a.overall_risk, a.risk_score, a.summary,
              a.ai_provider, a.model_version, a.created_at,
              d.filename, d.file_type, d.category, d.jurisdiction
       FROM analyses a
       JOIN documents d ON d.id = a.document_id
       WHERE d.user_id = $1
       ORDER BY a.created_at DESC`,
      [req.user.id]
    );
    return res.json({ analyses: result.rows });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const analysisRes = await query(
      `SELECT a.*, d.filename, d.file_type, d.category, d.jurisdiction, d.extracted_text, d.page_count
       FROM analyses a
       JOIN documents d ON d.id = a.document_id
       WHERE a.id = $1 AND d.user_id = $2`,
      [req.params.id, req.user.id]
    );
    if (analysisRes.rows.length === 0) {
      return res.status(404).json({ error: 'Analysis not found' });
    }

    const risksRes = await query(
      `SELECT r.*, c.clause_number, c.category AS clause_category, c.clause_text, c.page_number
       FROM risks r
       JOIN clauses c ON c.id = r.clause_id
       WHERE r.analysis_id = $1
       ORDER BY c.created_at ASC`,
      [req.params.id]
    );

    return res.json({
      analysis: analysisRes.rows[0],
      findings: risksRes.rows,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
