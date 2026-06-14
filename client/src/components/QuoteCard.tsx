import { DollarSign, Info } from 'lucide-react';

interface QuoteBreakdown {
  base_price: number;
  volume_cost: number;
  surface_cost: number;
  subtotal: number;
  material_multiplier: number;
  markup_amount: number;
  unit_price: number;
  total_price: number;
}

interface ParseResult {
  volume_cm3: number;
  surface_area_cm2: number;
  bounding_box: { x: number; y: number; z: number };
}

interface QuoteCardProps {
  quote: QuoteBreakdown;
  parseResult: ParseResult;
  quantity: number;
  technologyName: string;
  materialName: string;
  leadTimeDays: number;
}

function fmt(value: number): string {
  return value.toFixed(2);
}

export default function QuoteCard({
  quote,
  parseResult,
  quantity,
  technologyName,
  materialName,
  leadTimeDays,
}: QuoteCardProps) {
  return (
    <div className="card overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 px-5 py-4 text-white">
        <div className="flex items-center gap-2 mb-1">
          <DollarSign className="w-5 h-5" />
          <h3 className="font-semibold text-base">Your Quote</h3>
        </div>
        <p className="text-indigo-200 text-xs">
          {technologyName} · {materialName} · Qty {quantity}
        </p>
      </div>

      <div className="p-5">
        {/* Price breakdown */}
        <div className="space-y-2 text-sm">
          <div className="flex justify-between items-center text-gray-600">
            <span>Base price</span>
            <span className="font-medium">${fmt(quote.base_price)}</span>
          </div>

          <div className="flex justify-between items-center text-gray-600">
            <span>
              Volume cost{' '}
              <span className="text-xs text-gray-400">
                ({parseResult.volume_cm3.toFixed(2)} cm³)
              </span>
            </span>
            <span className="font-medium">${fmt(quote.volume_cost)}</span>
          </div>

          <div className="flex justify-between items-center text-gray-600">
            <span>
              Surface cost{' '}
              <span className="text-xs text-gray-400">
                ({parseResult.surface_area_cm2.toFixed(1)} cm²)
              </span>
            </span>
            <span className="font-medium">${fmt(quote.surface_cost)}</span>
          </div>

          <div className="border-t border-gray-100 pt-2 flex justify-between items-center text-gray-600">
            <span>Subtotal (per unit)</span>
            <span className="font-medium">${fmt(quote.subtotal)}</span>
          </div>

          {quote.material_multiplier !== 1 && (
            <div className="flex justify-between items-center text-gray-600">
              <span>Material factor</span>
              <span className="font-medium">{quote.material_multiplier}×</span>
            </div>
          )}

          <div className="flex justify-between items-center text-gray-600">
            <span>Processing markup</span>
            <span className="font-medium">+${fmt(quote.markup_amount)}</span>
          </div>

          <div className="border-t border-gray-100 pt-2 flex justify-between items-center text-gray-700 font-semibold">
            <span>Unit price</span>
            <span>${fmt(quote.unit_price)}</span>
          </div>

          {quantity > 1 && (
            <div className="flex justify-between items-center text-gray-600 text-xs">
              <span>× {quantity} units</span>
              <span></span>
            </div>
          )}
        </div>

        {/* Total */}
        <div className="mt-4 bg-indigo-50 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-indigo-600 font-medium uppercase tracking-wide">Total Price</p>
            <p className="text-3xl font-bold text-indigo-700 mt-0.5">${fmt(quote.total_price)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500">Est. lead time</p>
            <p className="text-sm font-semibold text-gray-700">{leadTimeDays} business days</p>
          </div>
        </div>

        {/* Info note */}
        <div className="mt-3 flex items-start gap-2 text-xs text-gray-400">
          <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
          <p>Final price may vary slightly after manual review. Taxes not included.</p>
        </div>
      </div>
    </div>
  );
}
