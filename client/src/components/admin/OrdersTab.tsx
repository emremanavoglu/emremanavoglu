import React, { useState, useEffect } from 'react';
import {
  Download, Package, Loader2, AlertCircle, X, RefreshCw, Filter,
  ChevronLeft, ChevronRight, ExternalLink
} from 'lucide-react';

interface Order {
  id: number;
  customer_name: string;
  customer_email: string;
  technology_name: string;
  material_name: string;
  color_hex: string;
  quantity: number;
  volume_cm3: number;
  surface_area_cm2: number;
  quoted_price: number;
  status: string;
  notes: string;
  original_filename: string;
  created_at: string;
}

const STATUS_OPTIONS = ['pending', 'reviewing', 'printing', 'shipped', 'delivered', 'cancelled'];

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  reviewing: 'bg-blue-100 text-blue-800 border-blue-200',
  printing: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  shipped: 'bg-purple-100 text-purple-800 border-purple-200',
  delivered: 'bg-green-100 text-green-800 border-green-200',
  cancelled: 'bg-red-100 text-red-800 border-red-200',
};

export default function OrdersTab() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const LIMIT = 20;

  const fetchOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      let url = `/api/admin/orders?page=${page}&limit=${LIMIT}`;
      if (statusFilter) url += `&status=${statusFilter}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to load orders');
      const data = await res.json();
      setOrders(data.orders || []);
      setTotal(data.total || 0);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchOrders(); }, [page, statusFilter]);

  const updateStatus = async (order: Order, newStatus: string) => {
    setUpdatingId(order.id);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error('Failed to update status');
      fetchOrders();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const downloadFile = (orderId: number) => {
    window.open(`/api/admin/orders/${orderId}/file`, '_blank');
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Orders</h2>
          <p className="text-sm text-gray-500 mt-0.5">{total} total orders</p>
        </div>
        <button onClick={fetchOrders} className="btn-secondary text-sm">
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-auto"><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-3">
        <Filter className="w-4 h-4 text-gray-400" />
        <select
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
          className="input-field w-auto text-sm"
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-3 text-left font-medium text-gray-600 text-xs uppercase tracking-wide w-12">#</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600 text-xs uppercase tracking-wide">Customer</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600 text-xs uppercase tracking-wide">File</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600 text-xs uppercase tracking-wide">Technology</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600 text-xs uppercase tracking-wide">Material</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600 text-xs uppercase tracking-wide">Qty</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600 text-xs uppercase tracking-wide">Price</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600 text-xs uppercase tracking-wide">Status</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600 text-xs uppercase tracking-wide">Date</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600 text-xs uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-indigo-500 mx-auto" />
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center">
                    <Package className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                    <p className="text-gray-400 text-sm">No orders found</p>
                  </td>
                </tr>
              ) : orders.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50/50 align-top">
                  <td className="px-4 py-3">
                    <span className="text-gray-400 font-mono text-xs">#{order.id}</span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900 text-xs">{order.customer_name}</p>
                    <p className="text-gray-400 text-xs mt-0.5">{order.customer_email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => downloadFile(order.id)}
                      className="text-indigo-600 hover:text-indigo-800 text-xs flex items-center gap-1 group max-w-[120px]"
                      title={order.original_filename}
                    >
                      <span className="truncate">{order.original_filename || 'No file'}</span>
                      <ExternalLink className="w-3 h-3 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                    {order.volume_cm3 > 0 && (
                      <p className="text-xs text-gray-400 mt-0.5">{order.volume_cm3.toFixed(1)} cm³</p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs text-gray-700">{order.technology_name}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <div
                        className="w-3 h-3 rounded-full border border-gray-200 flex-shrink-0"
                        style={{ backgroundColor: order.color_hex }}
                      />
                      <span className="text-xs text-gray-700 truncate max-w-[80px]">{order.material_name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-gray-700 text-xs">{order.quantity}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-semibold text-gray-900 text-xs">
                      ${order.quoted_price?.toFixed(2) ?? '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {updatingId === order.id ? (
                      <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                    ) : (
                      <select
                        value={order.status}
                        onChange={e => updateStatus(order, e.target.value)}
                        className={`text-xs font-medium rounded-full px-2 py-0.5 border cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                          STATUS_STYLES[order.status] || 'bg-gray-100 text-gray-600 border-gray-200'
                        }`}
                      >
                        {STATUS_OPTIONS.map(s => (
                          <option key={s} value={s}>
                            {s.charAt(0).toUpperCase() + s.slice(1)}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs text-gray-400 whitespace-nowrap">{formatDate(order.created_at)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => downloadFile(order.id)}
                        title="Download file"
                        className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-xs text-gray-500">
              Page {page} of {totalPages} · {total} orders
            </p>
            <div className="flex gap-1.5">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
