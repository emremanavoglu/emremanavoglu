import React, { useState, useEffect } from 'react';
import { Plus, Pencil, Check, X, ToggleLeft, ToggleRight, Loader2, AlertCircle, Filter } from 'lucide-react';

interface Technology {
  id: number;
  name: string;
}

interface Material {
  id: number;
  technology_id: number;
  technology_name: string;
  name: string;
  description: string;
  color_hex: string;
  price_multiplier: number;
  density_g_cm3: number;
  enabled: number;
}

interface MaterialsTabProps {
  technologies: Technology[];
  onRefresh: () => void;
}

interface MaterialFormData {
  technology_id: number | string;
  name: string;
  description: string;
  color_hex: string;
  price_multiplier: number;
  density_g_cm3: number;
  enabled: boolean;
}

const defaultForm = (techId: number | string = ''): MaterialFormData => ({
  technology_id: techId,
  name: '',
  description: '',
  color_hex: '#888888',
  price_multiplier: 1.0,
  density_g_cm3: 1.24,
  enabled: true,
});

export default function MaterialsTab({ technologies, onRefresh }: MaterialsTabProps) {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [filterTechId, setFilterTechId] = useState<string>('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<MaterialFormData>(defaultForm());
  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState<MaterialFormData>(defaultForm());
  const [loading, setLoading] = useState<number | string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fetchLoading, setFetchLoading] = useState(true);

  const fetchMaterials = async () => {
    setFetchLoading(true);
    try {
      const url = filterTechId
        ? `/api/admin/materials?technology_id=${filterTechId}`
        : '/api/admin/materials';
      const res = await fetch(url);
      const data = await res.json();
      setMaterials(Array.isArray(data) ? data : []);
    } catch {
      setError('Failed to load materials');
    } finally {
      setFetchLoading(false);
    }
  };

  useEffect(() => { fetchMaterials(); }, [filterTechId]);

  const startEdit = (mat: Material) => {
    setEditingId(mat.id);
    setEditForm({
      technology_id: mat.technology_id,
      name: mat.name,
      description: mat.description,
      color_hex: mat.color_hex,
      price_multiplier: mat.price_multiplier,
      density_g_cm3: mat.density_g_cm3,
      enabled: mat.enabled === 1,
    });
    setError(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setError(null);
  };

  const saveEdit = async (id: number) => {
    setLoading(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/materials/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to save');
      }
      setEditingId(null);
      fetchMaterials();
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  };

  const toggleEnabled = async (mat: Material) => {
    setLoading(mat.id);
    try {
      const res = await fetch(`/api/admin/materials/${mat.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: mat.enabled === 0 }),
      });
      if (!res.ok) throw new Error('Failed to toggle');
      fetchMaterials();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  };

  const createMaterial = async () => {
    if (!addForm.technology_id || !addForm.name.trim() || !addForm.description.trim()) {
      setError('Technology, name, and description are required');
      return;
    }
    setLoading('add');
    setError(null);
    try {
      const res = await fetch('/api/admin/materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(addForm),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to create');
      }
      setShowAddForm(false);
      setAddForm(defaultForm());
      fetchMaterials();
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  };

  const FieldInput = ({ form, setForm, field, type = 'text', step }: any) => (
    <input
      type={type}
      step={step}
      value={form[field]}
      onChange={e => setForm((f: any) => ({ ...f, [field]: type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value }))}
      className="input-field text-xs"
    />
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Materials</h2>
          <p className="text-sm text-gray-500 mt-0.5">Manage print materials per technology</p>
        </div>
        <button onClick={() => { setShowAddForm(true); setError(null); }} className="btn-primary">
          <Plus className="w-4 h-4" />
          Add Material
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-auto"><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Filter */}
      <div className="flex items-center gap-2">
        <Filter className="w-4 h-4 text-gray-400" />
        <select
          value={filterTechId}
          onChange={e => setFilterTechId(e.target.value)}
          className="input-field w-auto text-xs"
        >
          <option value="">All technologies</option>
          {technologies.map(t => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </div>

      {/* Add Form */}
      {showAddForm && (
        <div className="card p-5 border-indigo-200">
          <h3 className="font-semibold text-gray-800 mb-4 text-sm">New Material</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Technology</label>
              <select
                value={addForm.technology_id}
                onChange={e => setAddForm(f => ({ ...f, technology_id: e.target.value }))}
                className="input-field text-xs"
              >
                <option value="">Select...</option>
                {technologies.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Name</label>
              <FieldInput form={addForm} setForm={setAddForm} field="name" />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
              <FieldInput form={addForm} setForm={setAddForm} field="description" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Color</label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={addForm.color_hex}
                  onChange={e => setAddForm(f => ({ ...f, color_hex: e.target.value }))}
                  className="h-9 w-12 rounded border border-gray-300 cursor-pointer p-0.5"
                />
                <input
                  type="text"
                  value={addForm.color_hex}
                  onChange={e => setAddForm(f => ({ ...f, color_hex: e.target.value }))}
                  className="input-field text-xs font-mono"
                  maxLength={7}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Price Multiplier</label>
              <FieldInput form={addForm} setForm={setAddForm} field="price_multiplier" type="number" step="0.01" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Density (g/cm³)</label>
              <FieldInput form={addForm} setForm={setAddForm} field="density_g_cm3" type="number" step="0.01" />
            </div>
            <div className="flex items-center gap-2 pt-4">
              <input
                type="checkbox"
                id="add-mat-enabled"
                checked={addForm.enabled}
                onChange={e => setAddForm(f => ({ ...f, enabled: e.target.checked }))}
                className="rounded border-gray-300 text-indigo-600"
              />
              <label htmlFor="add-mat-enabled" className="text-sm text-gray-600">Enabled</label>
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <button onClick={createMaterial} disabled={loading === 'add'} className="btn-primary">
              {loading === 'add' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              Save
            </button>
            <button onClick={() => { setShowAddForm(false); setError(null); }} className="btn-secondary">Cancel</button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-3 text-left font-medium text-gray-600 text-xs uppercase tracking-wide">Color</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600 text-xs uppercase tracking-wide">Name</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600 text-xs uppercase tracking-wide">Technology</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600 text-xs uppercase tracking-wide">Multiplier</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600 text-xs uppercase tracking-wide">Density</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600 text-xs uppercase tracking-wide">Status</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600 text-xs uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {fetchLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center">
                    <Loader2 className="w-5 h-5 animate-spin text-indigo-500 mx-auto" />
                  </td>
                </tr>
              ) : materials.map((mat) => (
                <tr key={mat.id} className="hover:bg-gray-50/50">
                  {editingId === mat.id ? (
                    <>
                      <td className="px-4 py-3">
                        <div className="flex gap-1.5 items-center">
                          <input
                            type="color"
                            value={editForm.color_hex}
                            onChange={e => setEditForm(f => ({ ...f, color_hex: e.target.value }))}
                            className="h-8 w-10 rounded border border-gray-300 cursor-pointer p-0.5"
                          />
                          <input
                            type="text"
                            value={editForm.color_hex}
                            onChange={e => setEditForm(f => ({ ...f, color_hex: e.target.value }))}
                            className="input-field text-xs font-mono w-24"
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <input type="text" value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} className="input-field text-xs w-32" />
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-gray-500 text-xs">{mat.technology_name}</span>
                      </td>
                      <td className="px-4 py-3">
                        <input type="number" step="0.01" value={editForm.price_multiplier} onChange={e => setEditForm(f => ({ ...f, price_multiplier: parseFloat(e.target.value) || 1 }))} className="input-field text-xs w-20" />
                      </td>
                      <td className="px-4 py-3">
                        <input type="number" step="0.01" value={editForm.density_g_cm3} onChange={e => setEditForm(f => ({ ...f, density_g_cm3: parseFloat(e.target.value) || 1 }))} className="input-field text-xs w-20" />
                      </td>
                      <td className="px-4 py-3">
                        <input type="checkbox" checked={editForm.enabled} onChange={e => setEditForm(f => ({ ...f, enabled: e.target.checked }))} className="rounded border-gray-300 text-indigo-600" />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <button onClick={() => saveEdit(mat.id)} disabled={loading === mat.id} className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg">
                            {loading === mat.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                          </button>
                          <button onClick={cancelEdit} className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-lg">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-4 py-3">
                        <div
                          className="w-6 h-6 rounded-full border border-gray-200 shadow-sm"
                          style={{ backgroundColor: mat.color_hex }}
                          title={mat.color_hex}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium text-gray-900">{mat.name}</p>
                          <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{mat.description}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full font-medium">{mat.technology_name}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-gray-700">{mat.price_multiplier}×</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-gray-700">{mat.density_g_cm3} g/cm³</span>
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => toggleEnabled(mat)} disabled={loading === mat.id} className="flex items-center gap-1.5 text-xs">
                          {loading === mat.id ? (
                            <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                          ) : mat.enabled ? (
                            <ToggleRight className="w-5 h-5 text-green-500" />
                          ) : (
                            <ToggleLeft className="w-5 h-5 text-gray-400" />
                          )}
                          <span className={mat.enabled ? 'text-green-600' : 'text-gray-400'}>
                            {mat.enabled ? 'On' : 'Off'}
                          </span>
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end">
                          <button onClick={() => startEdit(mat)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
                            <Pencil className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              ))}
              {!fetchLoading && materials.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-400 text-sm">No materials found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
