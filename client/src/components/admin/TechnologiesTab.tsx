import React, { useState } from 'react';
import { Plus, Pencil, Check, X, ToggleLeft, ToggleRight, Loader2, AlertCircle } from 'lucide-react';

interface Technology {
  id: number;
  name: string;
  description: string;
  lead_time_days: number;
  enabled: number;
}

interface TechnologiesTabProps {
  technologies: Technology[];
  onRefresh: () => void;
}

interface TechFormData {
  name: string;
  description: string;
  lead_time_days: number;
  enabled: boolean;
}

const defaultForm: TechFormData = {
  name: '',
  description: '',
  lead_time_days: 3,
  enabled: true,
};

export default function TechnologiesTab({ technologies, onRefresh }: TechnologiesTabProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<TechFormData>(defaultForm);
  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState<TechFormData>(defaultForm);
  const [loading, setLoading] = useState<number | string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startEdit = (tech: Technology) => {
    setEditingId(tech.id);
    setEditForm({
      name: tech.name,
      description: tech.description,
      lead_time_days: tech.lead_time_days,
      enabled: tech.enabled === 1,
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
      const res = await fetch(`/api/admin/technologies/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to save');
      }
      setEditingId(null);
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  };

  const toggleEnabled = async (tech: Technology) => {
    setLoading(tech.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/technologies/${tech.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: tech.enabled === 0 }),
      });
      if (!res.ok) throw new Error('Failed to toggle');
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  };

  const createTechnology = async () => {
    if (!addForm.name.trim() || !addForm.description.trim()) {
      setError('Name and description are required');
      return;
    }
    setLoading('add');
    setError(null);
    try {
      const res = await fetch('/api/admin/technologies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(addForm),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to create');
      }
      setShowAddForm(false);
      setAddForm(defaultForm);
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Technologies</h2>
          <p className="text-sm text-gray-500 mt-0.5">Manage available 3D printing technologies</p>
        </div>
        <button
          onClick={() => { setShowAddForm(true); setError(null); }}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          Add Technology
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-auto">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Add Form */}
      {showAddForm && (
        <div className="card p-5 border-indigo-200">
          <h3 className="font-semibold text-gray-800 mb-4 text-sm">New Technology</h3>
          <div className="grid grid-cols-1 gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Name</label>
                <input
                  type="text"
                  value={addForm.name}
                  onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. FDM"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Lead Time (days)</label>
                <input
                  type="number"
                  value={addForm.lead_time_days}
                  onChange={e => setAddForm(f => ({ ...f, lead_time_days: parseInt(e.target.value) || 3 }))}
                  className="input-field"
                  min={1}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
              <textarea
                value={addForm.description}
                onChange={e => setAddForm(f => ({ ...f, description: e.target.value }))}
                rows={2}
                placeholder="Brief description of the technology..."
                className="input-field resize-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="add-enabled"
                checked={addForm.enabled}
                onChange={e => setAddForm(f => ({ ...f, enabled: e.target.checked }))}
                className="rounded border-gray-300 text-indigo-600"
              />
              <label htmlFor="add-enabled" className="text-sm text-gray-600">Enabled</label>
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <button
              onClick={createTechnology}
              disabled={loading === 'add'}
              className="btn-primary"
            >
              {loading === 'add' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              Save
            </button>
            <button onClick={() => { setShowAddForm(false); setError(null); }} className="btn-secondary">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-3 text-left font-medium text-gray-600 text-xs uppercase tracking-wide">Name</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600 text-xs uppercase tracking-wide">Description</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600 text-xs uppercase tracking-wide">Lead Time</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600 text-xs uppercase tracking-wide">Status</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600 text-xs uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {technologies.map((tech) => (
                <tr key={tech.id} className="hover:bg-gray-50/50">
                  {editingId === tech.id ? (
                    <>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={editForm.name}
                          onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                          className="input-field text-xs"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={editForm.description}
                          onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))}
                          className="input-field text-xs"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          value={editForm.lead_time_days}
                          onChange={e => setEditForm(f => ({ ...f, lead_time_days: parseInt(e.target.value) || 3 }))}
                          className="input-field text-xs w-20"
                          min={1}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editForm.enabled}
                            onChange={e => setEditForm(f => ({ ...f, enabled: e.target.checked }))}
                            className="rounded border-gray-300 text-indigo-600"
                          />
                          <span className="text-xs text-gray-600">Enabled</span>
                        </label>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() => saveEdit(tech.id)}
                            disabled={loading === tech.id}
                            className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                          >
                            {loading === tech.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                          </button>
                          <button
                            onClick={cancelEdit}
                            className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-gray-900">{tech.name}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-gray-600 text-xs line-clamp-2 max-w-xs">{tech.description}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-gray-700">{tech.lead_time_days} days</span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => toggleEnabled(tech)}
                          disabled={loading === tech.id}
                          className="flex items-center gap-1.5 text-xs transition-colors"
                        >
                          {loading === tech.id ? (
                            <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                          ) : tech.enabled ? (
                            <ToggleRight className="w-5 h-5 text-green-500" />
                          ) : (
                            <ToggleLeft className="w-5 h-5 text-gray-400" />
                          )}
                          <span className={tech.enabled ? 'text-green-600' : 'text-gray-400'}>
                            {tech.enabled ? 'Enabled' : 'Disabled'}
                          </span>
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end">
                          <button
                            onClick={() => startEdit(tech)}
                            className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              ))}

              {technologies.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-400 text-sm">
                    No technologies found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
