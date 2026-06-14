import { Router, Request, Response } from 'express';
import db from '../db';

const router = Router();

// GET /api/admin/pricing — all pricing rules
router.get('/', (req: Request, res: Response) => {
  try {
    const pricing = db.prepare(`
      SELECT p.*, t.name as technology_name
      FROM pricing_rules p
      JOIN technologies t ON p.technology_id = t.id
      ORDER BY p.technology_id ASC
    `).all();

    res.json(pricing);
  } catch (error) {
    console.error('Error fetching pricing rules:', error);
    res.status(500).json({ error: 'Failed to fetch pricing rules' });
  }
});

// POST /api/admin/pricing — create or update pricing rule for a technology
router.post('/', (req: Request, res: Response) => {
  try {
    const {
      technology_id,
      base_price,
      price_per_cm3,
      price_per_cm2,
      minimum_price,
      markup_percent,
    } = req.body;

    if (!technology_id) {
      return res.status(400).json({ error: 'technology_id is required' });
    }

    const tech = db.prepare('SELECT * FROM technologies WHERE id = ?').get(technology_id);
    if (!tech) {
      return res.status(400).json({ error: 'Technology not found' });
    }

    // Check if rule already exists for this technology
    const existing = db.prepare('SELECT * FROM pricing_rules WHERE technology_id = ?').get(technology_id);

    if (existing) {
      // Update existing
      db.prepare(`
        UPDATE pricing_rules SET
          base_price = COALESCE(?, base_price),
          price_per_cm3 = COALESCE(?, price_per_cm3),
          price_per_cm2 = COALESCE(?, price_per_cm2),
          minimum_price = COALESCE(?, minimum_price),
          markup_percent = COALESCE(?, markup_percent)
        WHERE technology_id = ?
      `).run(
        base_price ?? null,
        price_per_cm3 ?? null,
        price_per_cm2 ?? null,
        minimum_price ?? null,
        markup_percent ?? null,
        technology_id
      );
    } else {
      // Create new
      db.prepare(`
        INSERT INTO pricing_rules (technology_id, base_price, price_per_cm3, price_per_cm2, minimum_price, markup_percent)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        technology_id,
        base_price ?? 5.0,
        price_per_cm3 ?? 0.05,
        price_per_cm2 ?? 0.01,
        minimum_price ?? 10.0,
        markup_percent ?? 20.0
      );
    }

    const updated = db.prepare(`
      SELECT p.*, t.name as technology_name
      FROM pricing_rules p
      JOIN technologies t ON p.technology_id = t.id
      WHERE p.technology_id = ?
    `).get(technology_id);

    res.json(updated);
  } catch (error) {
    console.error('Error creating/updating pricing rule:', error);
    res.status(500).json({ error: 'Failed to save pricing rule' });
  }
});

// PUT /api/admin/pricing/:id — update pricing rule by ID
router.put('/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { base_price, price_per_cm3, price_per_cm2, minimum_price, markup_percent } = req.body;

    const pricing = db.prepare('SELECT * FROM pricing_rules WHERE id = ?').get(id);
    if (!pricing) {
      return res.status(404).json({ error: 'Pricing rule not found' });
    }

    db.prepare(`
      UPDATE pricing_rules SET
        base_price = COALESCE(?, base_price),
        price_per_cm3 = COALESCE(?, price_per_cm3),
        price_per_cm2 = COALESCE(?, price_per_cm2),
        minimum_price = COALESCE(?, minimum_price),
        markup_percent = COALESCE(?, markup_percent)
      WHERE id = ?
    `).run(
      base_price ?? null,
      price_per_cm3 ?? null,
      price_per_cm2 ?? null,
      minimum_price ?? null,
      markup_percent ?? null,
      id
    );

    const updated = db.prepare(`
      SELECT p.*, t.name as technology_name
      FROM pricing_rules p
      JOIN technologies t ON p.technology_id = t.id
      WHERE p.id = ?
    `).get(id);

    res.json(updated);
  } catch (error) {
    console.error('Error updating pricing rule:', error);
    res.status(500).json({ error: 'Failed to update pricing rule' });
  }
});

export default router;
