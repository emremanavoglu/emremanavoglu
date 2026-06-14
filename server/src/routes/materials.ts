import { Router, Request, Response } from 'express';
import db from '../db';

const router = Router();

// GET /api/admin/materials — all materials
router.get('/', (req: Request, res: Response) => {
  try {
    const { technology_id } = req.query;

    let query = `
      SELECT m.*, t.name as technology_name
      FROM materials m
      JOIN technologies t ON m.technology_id = t.id
    `;
    const params: any[] = [];

    if (technology_id) {
      query += ' WHERE m.technology_id = ?';
      params.push(technology_id);
    }

    query += ' ORDER BY m.technology_id ASC, m.id ASC';

    const materials = db.prepare(query).all(...params);
    res.json(materials);
  } catch (error) {
    console.error('Error fetching materials:', error);
    res.status(500).json({ error: 'Failed to fetch materials' });
  }
});

// POST /api/admin/materials — create material
router.post('/', (req: Request, res: Response) => {
  try {
    const {
      technology_id,
      name,
      description,
      color_hex = '#888888',
      price_multiplier = 1.0,
      density_g_cm3 = 1.24,
      enabled = 1,
    } = req.body;

    if (!technology_id || !name || !description) {
      return res.status(400).json({ error: 'technology_id, name, and description are required' });
    }

    const tech = db.prepare('SELECT * FROM technologies WHERE id = ?').get(technology_id);
    if (!tech) {
      return res.status(400).json({ error: 'Technology not found' });
    }

    const result = db.prepare(`
      INSERT INTO materials (technology_id, name, description, color_hex, price_multiplier, density_g_cm3, enabled)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(technology_id, name, description, color_hex, price_multiplier, density_g_cm3, enabled ? 1 : 0);

    const newMaterial = db.prepare('SELECT * FROM materials WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(newMaterial);
  } catch (error) {
    console.error('Error creating material:', error);
    res.status(500).json({ error: 'Failed to create material' });
  }
});

// PUT /api/admin/materials/:id — update material
router.put('/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, description, color_hex, price_multiplier, density_g_cm3, enabled } = req.body;

    const material = db.prepare('SELECT * FROM materials WHERE id = ?').get(id);
    if (!material) {
      return res.status(404).json({ error: 'Material not found' });
    }

    db.prepare(`
      UPDATE materials SET
        name = COALESCE(?, name),
        description = COALESCE(?, description),
        color_hex = COALESCE(?, color_hex),
        price_multiplier = COALESCE(?, price_multiplier),
        density_g_cm3 = COALESCE(?, density_g_cm3),
        enabled = COALESCE(?, enabled)
      WHERE id = ?
    `).run(
      name ?? null,
      description ?? null,
      color_hex ?? null,
      price_multiplier ?? null,
      density_g_cm3 ?? null,
      enabled !== undefined ? (enabled ? 1 : 0) : null,
      id
    );

    const updated = db.prepare('SELECT * FROM materials WHERE id = ?').get(id);
    res.json(updated);
  } catch (error) {
    console.error('Error updating material:', error);
    res.status(500).json({ error: 'Failed to update material' });
  }
});

export default router;
