import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);

router.get('/profile', async (req, res, next) => {
  try {
    const userRes = await query(
      'SELECT id, name, email, email_verified, created_at, updated_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (userRes.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({ user: userRes.rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.patch('/profile', async (req, res, next) => {
  try {
    const schema = z.object({
      name: z.string().trim().min(2).max(255),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }

    const result = await query(
      `UPDATE users SET name = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, name, email, email_verified, created_at, updated_at`,
      [parsed.data.name, req.user.id]
    );
    return res.json({ user: result.rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.post('/change-password', async (req, res, next) => {
  try {
    const schema = z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8).max(128),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }

    const userRes = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    if (userRes.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const valid = await bcrypt.compare(parsed.data.currentPassword, userRes.rows[0].password_hash);
    if (!valid) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    const newHash = await bcrypt.hash(parsed.data.newPassword, 12);
    await query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [
      newHash,
      req.user.id,
    ]);
    return res.json({ message: 'Password updated successfully' });
  } catch (err) {
    return next(err);
  }
});

router.delete('/account', async (req, res, next) => {
  try {
    await query('DELETE FROM users WHERE id = $1', [req.user.id]);
    return res.json({ message: 'Account and associated data deleted' });
  } catch (err) {
    return next(err);
  }
});

export default router;
