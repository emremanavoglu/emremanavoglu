import { Router, Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import multer from 'multer';
import db from '../db';
import { parseFile } from '../stl-parser';
import { UPLOADS_DIR as uploadsDir } from '../paths';

const router = Router();

// Configure multer for file uploads
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuidv4()}${ext}`);
  },
});

const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowed = ['.stl', '.obj', '.3mf'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Only STL, OBJ, and 3MF files are allowed'));
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
});

interface PricingRule {
  id: number;
  technology_id: number;
  base_price: number;
  price_per_cm3: number;
  price_per_cm2: number;
  minimum_price: number;
  markup_percent: number;
}

interface Material {
  id: number;
  technology_id: number;
  name: string;
  price_multiplier: number;
}

export function calculateQuote(
  pricing: PricingRule,
  material: Material,
  volume_cm3: number,
  surface_area_cm2: number,
  quantity: number
): {
  base_price: number;
  volume_cost: number;
  surface_cost: number;
  subtotal: number;
  material_multiplier: number;
  markup_amount: number;
  unit_price: number;
  total_price: number;
} {
  const base_price = pricing.base_price;
  const volume_cost = volume_cm3 * pricing.price_per_cm3;
  const surface_cost = surface_area_cm2 * pricing.price_per_cm2;

  const subtotalBeforeMultiplier = base_price + volume_cost + surface_cost;
  const material_multiplier = material.price_multiplier;
  const subtotal = subtotalBeforeMultiplier * material_multiplier;

  const markup_amount = subtotal * (pricing.markup_percent / 100);
  const unit_price_calculated = subtotal + markup_amount;

  // Apply minimum price per unit
  const unit_price = Math.max(unit_price_calculated, pricing.minimum_price);
  const total_price = unit_price * quantity;

  return {
    base_price,
    volume_cost,
    surface_cost,
    subtotal: subtotalBeforeMultiplier,
    material_multiplier,
    markup_amount: unit_price === pricing.minimum_price
      ? pricing.minimum_price - (subtotal)
      : markup_amount,
    unit_price,
    total_price,
  };
}

// POST /api/quote — get a quote for a file
router.post('/', upload.single('file'), async (req: Request, res: Response) => {
  const uploadedFile = req.file;

  try {
    const { technology_id, material_id, quantity = 1 } = req.body;

    if (!technology_id || !material_id) {
      // Clean up uploaded file if validation fails
      if (uploadedFile) fs.unlinkSync(uploadedFile.path);
      return res.status(400).json({ error: 'technology_id and material_id are required' });
    }

    if (!uploadedFile) {
      return res.status(400).json({ error: 'A 3D model file is required' });
    }

    // Validate technology and material
    const technology = db.prepare('SELECT * FROM technologies WHERE id = ? AND enabled = 1').get(technology_id);
    if (!technology) {
      fs.unlinkSync(uploadedFile.path);
      return res.status(400).json({ error: 'Technology not found or disabled' });
    }

    const material = db.prepare('SELECT * FROM materials WHERE id = ? AND technology_id = ? AND enabled = 1').get(
      material_id,
      technology_id
    ) as Material | undefined;

    if (!material) {
      fs.unlinkSync(uploadedFile.path);
      return res.status(400).json({ error: 'Material not found or not compatible with selected technology' });
    }

    const pricing = db.prepare('SELECT * FROM pricing_rules WHERE technology_id = ?').get(technology_id) as PricingRule | undefined;
    if (!pricing) {
      fs.unlinkSync(uploadedFile.path);
      return res.status(400).json({ error: 'No pricing rules configured for this technology' });
    }

    // Parse the uploaded file
    const fileBuffer = fs.readFileSync(uploadedFile.path);
    let parseResult;

    try {
      parseResult = parseFile(fileBuffer, uploadedFile.originalname);
    } catch (parseError: any) {
      fs.unlinkSync(uploadedFile.path);
      return res.status(422).json({ error: `Failed to parse 3D model: ${parseError.message}` });
    }

    const qty = parseInt(quantity as string, 10) || 1;

    // Calculate quote
    const quote = calculateQuote(pricing, material, parseResult.volume_cm3, parseResult.surface_area_cm2, qty);

    // Return quote with file info stored temporarily
    res.json({
      file_path: uploadedFile.filename,
      original_filename: uploadedFile.originalname,
      parse_result: parseResult,
      quote,
      technology_id: parseInt(technology_id),
      material_id: parseInt(material_id),
      quantity: qty,
    });
  } catch (error: any) {
    if (uploadedFile && fs.existsSync(uploadedFile.path)) {
      fs.unlinkSync(uploadedFile.path);
    }
    console.error('Error generating quote:', error);
    res.status(500).json({ error: 'Failed to generate quote' });
  }
});

export default router;
