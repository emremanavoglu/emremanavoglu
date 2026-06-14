import { Router, Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import db from '../db';
import { parseFile } from '../stl-parser';
import { upload, calculateQuote } from './quote';
import { UPLOADS_DIR as uploadsDir } from '../paths';

const router = Router();

const VALID_STATUSES = ['pending', 'reviewing', 'printing', 'shipped', 'delivered', 'cancelled'];

// POST /api/orders — submit an order
router.post('/', upload.single('file'), async (req: Request, res: Response) => {
  const uploadedFile = req.file;

  try {
    const {
      customer_name,
      customer_email,
      technology_id,
      material_id,
      quantity = 1,
      notes = '',
      // These can come from a previous quote
      file_path: existing_file_path,
      original_filename: existing_original_filename,
      volume_cm3: existing_volume,
      surface_area_cm2: existing_surface,
      bounding_box_json: existing_bbox,
      quoted_price: existing_price,
    } = req.body;

    if (!customer_name || !customer_email || !technology_id || !material_id) {
      if (uploadedFile) fs.unlinkSync(uploadedFile.path);
      return res.status(400).json({
        error: 'customer_name, customer_email, technology_id, and material_id are required',
      });
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(customer_email)) {
      if (uploadedFile) fs.unlinkSync(uploadedFile.path);
      return res.status(400).json({ error: 'Invalid email address' });
    }

    const technology = db.prepare('SELECT * FROM technologies WHERE id = ?').get(technology_id) as any;
    if (!technology) {
      if (uploadedFile) fs.unlinkSync(uploadedFile.path);
      return res.status(400).json({ error: 'Technology not found' });
    }

    const material = db.prepare('SELECT * FROM materials WHERE id = ? AND technology_id = ?').get(material_id, technology_id) as any;
    if (!material) {
      if (uploadedFile) fs.unlinkSync(uploadedFile.path);
      return res.status(400).json({ error: 'Material not found' });
    }

    const pricing = db.prepare('SELECT * FROM pricing_rules WHERE technology_id = ?').get(technology_id) as any;
    if (!pricing) {
      if (uploadedFile) fs.unlinkSync(uploadedFile.path);
      return res.status(400).json({ error: 'No pricing rules configured for this technology' });
    }

    let file_path: string;
    let original_filename: string;
    let volume_cm3: number;
    let surface_area_cm2: number;
    let bounding_box_json: string;
    let quoted_price: number;

    const qty = parseInt(quantity as string, 10) || 1;

    if (uploadedFile) {
      // New file uploaded with the order
      const fileBuffer = fs.readFileSync(uploadedFile.path);
      let parseResult;

      try {
        parseResult = parseFile(fileBuffer, uploadedFile.originalname);
      } catch (parseError: any) {
        fs.unlinkSync(uploadedFile.path);
        return res.status(422).json({ error: `Failed to parse 3D model: ${parseError.message}` });
      }

      const quote = calculateQuote(pricing, material, parseResult.volume_cm3, parseResult.surface_area_cm2, qty);

      file_path = uploadedFile.filename;
      original_filename = uploadedFile.originalname;
      volume_cm3 = parseResult.volume_cm3;
      surface_area_cm2 = parseResult.surface_area_cm2;
      bounding_box_json = JSON.stringify(parseResult.bounding_box);
      quoted_price = quote.total_price;
    } else if (existing_file_path && existing_original_filename) {
      // Using previously quoted file
      file_path = existing_file_path;
      original_filename = existing_original_filename;
      volume_cm3 = parseFloat(existing_volume) || 0;
      surface_area_cm2 = parseFloat(existing_surface) || 0;
      bounding_box_json = existing_bbox || '{}';
      quoted_price = parseFloat(existing_price) || 0;

      // Recalculate price to ensure accuracy
      if (volume_cm3 > 0) {
        const quote = calculateQuote(pricing, material, volume_cm3, surface_area_cm2, qty);
        quoted_price = quote.total_price;
      }
    } else {
      return res.status(400).json({ error: 'A 3D model file is required' });
    }

    // Insert order
    const result = db.prepare(`
      INSERT INTO orders (
        customer_name, customer_email, technology_id, material_id, quantity,
        volume_cm3, surface_area_cm2, bounding_box_json, quoted_price,
        notes, status, file_path, original_filename
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
    `).run(
      customer_name,
      customer_email,
      technology_id,
      material_id,
      qty,
      volume_cm3,
      surface_area_cm2,
      bounding_box_json,
      quoted_price,
      notes || '',
      file_path,
      original_filename
    );

    const order = db.prepare(`
      SELECT o.*, t.name as technology_name, m.name as material_name
      FROM orders o
      JOIN technologies t ON o.technology_id = t.id
      JOIN materials m ON o.material_id = m.id
      WHERE o.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json(order);
  } catch (error: any) {
    if (uploadedFile && fs.existsSync(uploadedFile.path)) {
      fs.unlinkSync(uploadedFile.path);
    }
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// GET /api/admin/orders — list all orders
router.get('/admin', (req: Request, res: Response) => {
  try {
    const { status, page = 1, limit = 50 } = req.query;

    let query = `
      SELECT o.*, t.name as technology_name, m.name as material_name, m.color_hex
      FROM orders o
      JOIN technologies t ON o.technology_id = t.id
      JOIN materials m ON o.material_id = m.id
    `;

    const params: any[] = [];

    if (status) {
      query += ' WHERE o.status = ?';
      params.push(status);
    }

    query += ' ORDER BY o.created_at DESC';

    const offset = (parseInt(page as string) - 1) * parseInt(limit as string);
    query += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(limit as string), offset);

    const orders = db.prepare(query).all(...params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as count FROM orders';
    const countParams: any[] = [];
    if (status) {
      countQuery += ' WHERE status = ?';
      countParams.push(status);
    }
    const total = (db.prepare(countQuery).get(...countParams) as { count: number }).count;

    res.json({
      orders,
      total,
      page: parseInt(page as string),
      limit: parseInt(limit as string),
    });
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// PUT /api/admin/orders/:id/status — update order status
router.put('/admin/:id/status', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`,
      });
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);

    const updated = db.prepare(`
      SELECT o.*, t.name as technology_name, m.name as material_name, m.color_hex
      FROM orders o
      JOIN technologies t ON o.technology_id = t.id
      JOIN materials m ON o.material_id = m.id
      WHERE o.id = ?
    `).get(id);

    res.json(updated);
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

// GET /api/admin/orders/:id/file — download order file
router.get('/admin/:id/file', (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as any;
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (!order.file_path) {
      return res.status(404).json({ error: 'No file associated with this order' });
    }

    const filePath = path.join(uploadsDir, order.file_path);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found on server' });
    }

    res.download(filePath, order.original_filename || order.file_path);
  } catch (error) {
    console.error('Error downloading file:', error);
    res.status(500).json({ error: 'Failed to download file' });
  }
});

export default router;
