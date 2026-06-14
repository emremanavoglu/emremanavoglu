import { Check } from 'lucide-react';

interface Material {
  id: number;
  name: string;
  description: string;
  color_hex: string;
  price_multiplier: number;
  density_g_cm3: number;
}

interface MaterialSelectorProps {
  materials: Material[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  disabled?: boolean;
}

export default function MaterialSelector({
  materials,
  selectedId,
  onSelect,
  disabled,
}: MaterialSelectorProps) {
  if (materials.length === 0) {
    return (
      <div className="text-center py-6 text-gray-400 text-sm">
        Select a technology first
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
      {materials.map((mat) => {
        const isSelected = selectedId === mat.id;

        return (
          <button
            key={mat.id}
            onClick={() => !disabled && onSelect(mat.id)}
            disabled={disabled}
            className={`relative group text-left p-3 rounded-xl border-2 transition-all duration-150 ${
              isSelected
                ? 'border-indigo-500 bg-indigo-50 shadow-sm'
                : 'border-gray-200 bg-white hover:border-indigo-300 hover:shadow-sm'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            {/* Color swatch */}
            <div className="flex items-center gap-2 mb-2">
              <div
                className={`w-7 h-7 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${
                  isSelected ? 'border-indigo-400' : 'border-gray-200'
                }`}
                style={{ backgroundColor: mat.color_hex }}
              >
                {isSelected && (
                  <Check className="w-3.5 h-3.5 text-white drop-shadow-sm" />
                )}
              </div>
              <span className={`text-xs font-semibold truncate ${isSelected ? 'text-indigo-700' : 'text-gray-800'}`}>
                {mat.name}
              </span>
            </div>

            <p className="text-xs text-gray-500 leading-snug line-clamp-2">{mat.description}</p>

            <div className="mt-2 flex items-center gap-1">
              <span
                className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                  mat.price_multiplier > 1.5
                    ? 'bg-red-50 text-red-600'
                    : mat.price_multiplier > 1.2
                    ? 'bg-yellow-50 text-yellow-700'
                    : 'bg-green-50 text-green-700'
                }`}
              >
                {mat.price_multiplier === 1.0
                  ? 'Standard'
                  : `${mat.price_multiplier}x cost`}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
