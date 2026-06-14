import { Router, Request, Response } from 'express';
import db from '../db';

const router = Router();

// GET /api/technologies — list enabled technologies with their materials
router.get('/', (req: Request, res: Response) => {
  try {
    const technologies = db.prepare(`
      SELECT * FROM technologies WHERE enabled = 1 ORDER BY id ASC
    `).all();

    const result = technologies.map((tech: any) => {
      const materials = db.prepare(`
        SELECT * FROM materials WHERE technology_id = ? AND enabled = 1 ORDER BY id ASC
      `).all(tech.id);

      const pricing = db.prepare(`
        SELECT * FROM pricing_rules WHERE technology_id = ?
      `).get(tech.id);

      return { ...tech, materials, pricing };
    });

    res.json(result);
  } catch (error) {
    console.error('Error fetching technologies:', error);
    res.status(500).json({ error: 'Failed to fetch technologies' });
  }
});

// GET /api/admin/technologies — all technologies including disabled
router.get('/admin', (req: Request, res: Response) => {
  try {
    const technologies = db.prepare(`
      SELECT * FROM technologies ORDER BY id ASC
    `).all();

    const result = technologies.map((tech: any) => {
      const materials = db.prepare(`
        SELECT * FROM materials WHERE technology_id = ? ORDER BY id ASC
      `).all(tech.id);

      const pricing = db.prepare(`
        SELECT * FROM pricing_rules WHERE technology_id = ?
      `).get(tech.id);

      return { ...tech, materials, pricing };
    });

    res.json(result);
  } catch (error) {
    console.error('Error fetching admin technologies:', error);
    res.status(500).json({ error: 'Failed to fetch technologies' });
  }
});

// POST /api/admin/technologies — create new technology
router.post('/admin', (req: Request, res: Response) => {
  try {
    const { name, description, lead_time_days = 3, enabled = 1 } = req.body;

    if (!name || !description) {
      return res.status(400).json({ error: 'Name and description are required' });
    }

    const result = db.prepare(`
      INSERT INTO technologies (name, description, lead_time_days, enabled)
      VALUES (?, ?, ?, ?)
    `).run(name, description, lead_time_days, enabled ? 1 : 0);

    const newTech = db.prepare('SELECT * FROM technologies WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(newTech);
  } catch (error: any) {
    console.error('Error creating technology:', error);
    if (error.message?.includes('UNIQUE')) {
      return res.status(400).json({ error: 'Technology name must be unique' });
    }
    res.status(500).json({ error: 'Failed to create technology' });
  }
});

// PUT /api/admin/technologies/:id — update technology
router.put('/admin/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, description, lead_time_days, enabled } = req.body;

    const tech = db.prepare('SELECT * FROM technologies WHERE id = ?').get(id);
    if (!tech) {
      return res.status(404).json({ error: 'Technology not found' });
    }

    db.prepare(`
      UPDATE technologies SET
        name = COALESCE(?, name),
        description = COALESCE(?, description),
        lead_time_days = COALESCE(?, lead_time_days),
        enabled = COALESCE(?, enabled)
      WHERE id = ?
    `).run(
      name ?? null,
      description ?? null,
      lead_time_days ?? null,
      enabled !== undefined ? (enabled ? 1 : 0) : null,
      id
    );

    const updated = db.prepare('SELECT * FROM technologies WHERE id = ?').get(id);
    res.json(updated);
  } catch (error) {
    console.error('Error updating technology:', error);
    res.status(500).json({ error: 'Failed to update technology' });
  }
});

export default router;
