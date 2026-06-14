import { Layers, Zap, Wind } from 'lucide-react';

interface Technology {
  id: number;
  name: string;
  description: string;
  lead_time_days: number;
  enabled: number;
}

interface TechSelectorProps {
  technologies: Technology[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  disabled?: boolean;
}

const techIcons: Record<string, React.ReactNode> = {
  FDM: <Layers className="w-6 h-6" />,
  SLA: <Zap className="w-6 h-6" />,
  SLS: <Wind className="w-6 h-6" />,
};

const techColors: Record<string, string> = {
  FDM: 'text-orange-500 bg-orange-50',
  SLA: 'text-purple-500 bg-purple-50',
  SLS: 'text-blue-500 bg-blue-50',
};

export default function TechSelector({
  technologies,
  selectedId,
  onSelect,
  disabled,
}: TechSelectorProps) {
  if (technologies.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400 text-sm">
        No technologies available
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {technologies.map((tech) => {
        const isSelected = selectedId === tech.id;
        const iconStyle = techColors[tech.name] || 'text-indigo-500 bg-indigo-50';

        return (
          <button
            key={tech.id}
            onClick={() => !disabled && onSelect(tech.id)}
            disabled={disabled}
            className={`relative text-left p-4 rounded-xl border-2 transition-all duration-150 ${
              isSelected
                ? 'border-indigo-500 bg-indigo-50 shadow-sm'
                : 'border-gray-200 bg-white hover:border-indigo-300 hover:shadow-sm'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            {isSelected && (
              <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-indigo-500 flex items-center justify-center">
                <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            )}

            <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${iconStyle}`}>
              {techIcons[tech.name] || <Layers className="w-6 h-6" />}
            </div>

            <h3 className={`font-semibold text-sm ${isSelected ? 'text-indigo-700' : 'text-gray-900'}`}>
              {tech.name}
            </h3>

            <p className="text-xs text-gray-500 mt-1 leading-relaxed line-clamp-2">
              {tech.description}
            </p>

            <div className="mt-3 flex items-center gap-1">
              <span className="text-xs text-gray-400">Lead time:</span>
              <span className="text-xs font-medium text-gray-600">{tech.lead_time_days} days</span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
