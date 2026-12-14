import express from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const result = await query(
      'SELECT retention_policy, retention_days, updated_at FROM user_preferences WHERE user_id = $1',
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.json({
        preferences: { retention_policy: 'manual', retention_days: 90 },
      });
    }
    return res.json({ preferences: result.rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.put('/', async (req, res, next) => {
  try {
    const schema = z.object({
      retention_policy: z.enum(['manual', 'auto_delete']),
      retention_days: z.number().int().min(1).max(3650).default(90),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }

    const { retention_policy, retention_days } = parsed.data;
    const result = await query(
      `INSERT INTO user_preferences (user_id, retention_policy, retention_days, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (user_id)
       DO UPDATE SET retention_policy = $2, retention_days = $3, updated_at = NOW()
       RETURNING retention_policy, retention_days, updated_at`,
      [req.user.id, retention_policy, retention_days]
    );
    return res.json({ preferences: result.rows[0] });
  } catch (err) {
    return next(err);
  }
});

export default router;
