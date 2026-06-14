import React, { useState, useEffect } from 'react';
import { DollarSign, Save, Loader2, AlertCircle, X, Check } from 'lucide-react';

interface PricingRule {
  id: number;
  technology_id: number;
  technology_name: string;
  base_price: number;
  price_per_cm3: number;
  price_per_cm2: number;
  minimum_price: number;
  markup_percent: number;
}

interface PricingTabProps {
  onRefresh: () => void;
}

export default function PricingTab({ onRefresh }: PricingTabProps) {
  const [pricingRules, setPricingRules] = useState<PricingRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editedRules, setEditedRules] = useState<Record<number, Partial<PricingRule>>>({});

  const fetchPricing = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/pricing');
      const data = await res.json();
      setPricingRules(Array.isArray(data) ? data : []);
    } catch {
      setError('Failed to load pricing rules');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPricing(); }, []);

  const updateField = (id: number, field: keyof PricingRule, value: number) => {
    setEditedRules(prev => ({
      ...prev,
      [id]: { ...prev[id], [field]: value },
    }));
  };

  const getFieldValue = (rule: PricingRule, field: keyof PricingRule): number => {
    const edited = editedRules[rule.id];
    if (edited && field in edited) return edited[field] as number;
    return rule[field] as number;
  };

  const savePricing = async (rule: PricingRule) => {
    setSavingId(rule.id);
    setError(null);
    try {
      const updates = {
        base_price: getFieldValue(rule, 'base_price'),
        price_per_cm3: getFieldValue(rule, 'price_per_cm3'),
        price_per_cm2: getFieldValue(rule, 'price_per_cm2'),
        minimum_price: getFieldValue(rule, 'minimum_price'),
        markup_percent: getFieldValue(rule, 'markup_percent'),
      };

      const res = await fetch(`/api/admin/pricing/${rule.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to save pricing');
      }

      // Clear local edits for this rule
      setEditedRules(prev => {
        const next = { ...prev };
        delete next[rule.id];
        return next;
      });

      // Show saved indicator
      setSavedId(rule.id);
      setTimeout(() => setSavedId(null), 2000);

      fetchPricing();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSavingId(null);
    }
  };

  const PriceField = ({ rule, field, label, prefix = '$', suffix = '' }: {
    rule: PricingRule;
    field: keyof PricingRule;
    label: string;
    prefix?: string;
    suffix?: string;
  }) => {
    const value = getFieldValue(rule, field);
    const originalValue = rule[field] as number;
    const isEdited = editedRules[rule.id] && field in editedRules[rule.id];

    return (
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
        <div className="relative">
          {prefix && (
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm">{prefix}</span>
          )}
          <input
            type="number"
            step="0.01"
            min="0"
            value={value}
            onChange={e => updateField(rule.id, field, parseFloat(e.target.value) || 0)}
            className={`input-field text-sm ${prefix ? 'pl-6' : ''} ${suffix ? 'pr-8' : ''} ${
              isEdited ? 'border-amber-400 bg-amber-50/50' : ''
            }`}
          />
          {suffix && (
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm">{suffix}</span>
          )}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Pricing Rules</h2>
        <p className="text-sm text-gray-500 mt-0.5">
          Configure pricing formulas per technology.{' '}
          <span className="text-indigo-600 font-medium">
            Price = (base + vol×cm³ rate + surf×cm² rate) × material multiplier × (1 + markup%)
          </span>
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-auto"><X className="w-4 h-4" /></button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
        {pricingRules.map((rule) => {
          const hasEdits = Boolean(editedRules[rule.id] && Object.keys(editedRules[rule.id]).length > 0);

          return (
            <div key={rule.id} className={`card p-5 transition-shadow ${hasEdits ? 'shadow-md ring-1 ring-amber-300' : ''}`}>
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center">
                    <DollarSign className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 text-sm">{rule.technology_name}</h3>
                    {hasEdits && (
                      <p className="text-xs text-amber-600">Unsaved changes</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Fields */}
              <div className="grid grid-cols-2 gap-3">
                <PriceField rule={rule} field="base_price" label="Base Price" />
                <PriceField rule={rule} field="minimum_price" label="Minimum Price" />
                <PriceField rule={rule} field="price_per_cm3" label="Per cm³" />
                <PriceField rule={rule} field="price_per_cm2" label="Per cm²" />
                <div className="col-span-2">
                  <PriceField rule={rule} field="markup_percent" label="Markup %" prefix="" suffix="%" />
                </div>
              </div>

              {/* Preview */}
              <div className="mt-4 bg-gray-50 rounded-lg p-3 text-xs text-gray-600">
                <p className="font-medium text-gray-700 mb-1">Example (10cm³, 50cm², qty 1):</p>
                <p>
                  = (${getFieldValue(rule, 'base_price').toFixed(2)} +{' '}
                  ${(getFieldValue(rule, 'price_per_cm3') * 10).toFixed(2)} +{' '}
                  ${(getFieldValue(rule, 'price_per_cm2') * 50).toFixed(2)}) ×{' '}
                  {(1 + getFieldValue(rule, 'markup_percent') / 100).toFixed(2)} ={' '}
                  <span className="font-semibold text-indigo-600">
                    ${(
                      (getFieldValue(rule, 'base_price') +
                        getFieldValue(rule, 'price_per_cm3') * 10 +
                        getFieldValue(rule, 'price_per_cm2') * 50) *
                      (1 + getFieldValue(rule, 'markup_percent') / 100)
                    ).toFixed(2)}
                  </span>
                </p>
                <p className="mt-0.5 text-gray-400">
                  (min ${getFieldValue(rule, 'minimum_price').toFixed(2)})
                </p>
              </div>

              {/* Save Button */}
              <button
                onClick={() => savePricing(rule)}
                disabled={savingId === rule.id || !hasEdits}
                className={`w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  hasEdits
                    ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                    : savedId === rule.id
                    ? 'bg-green-500 text-white'
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                }`}
              >
                {savingId === rule.id ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
                ) : savedId === rule.id ? (
                  <><Check className="w-4 h-4" /> Saved!</>
                ) : (
                  <><Save className="w-4 h-4" /> Save Changes</>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {pricingRules.length === 0 && !loading && (
        <div className="text-center py-12 text-gray-400">
          <DollarSign className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>No pricing rules configured</p>
        </div>
      )}
    </div>
  );
}
