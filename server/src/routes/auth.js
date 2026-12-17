import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
// Stub; Task 7 melengkapi rute auth lainnya.
router.get('/me', requireAuth, (req, res) => res.json(req.user));
export default router;
