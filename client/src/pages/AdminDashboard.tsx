import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Printer,
  Layers,
  Package,
  DollarSign,
  ShoppingCart,
  LayoutDashboard,
  ChevronRight,
  TrendingUp,
  Clock,
  Users,
  Loader2,
} from 'lucide-react';
import TechnologiesTab from '../components/admin/TechnologiesTab';
import MaterialsTab from '../components/admin/MaterialsTab';
import PricingTab from '../components/admin/PricingTab';
import OrdersTab from '../components/admin/OrdersTab';

type TabId = 'overview' | 'technologies' | 'materials' | 'pricing' | 'orders';

interface Technology {
  id: number;
  name: string;
  description: string;
  lead_time_days: number;
  enabled: number;
  materials: any[];
}

interface StatsData {
  totalOrders: number;
  pendingOrders: number;
  totalRevenue: number;
  recentOrders: any[];
}

const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'technologies', label: 'Technologies', icon: <Layers className="w-4 h-4" /> },
  { id: 'materials', label: 'Materials', icon: <Package className="w-4 h-4" /> },
  { id: 'pricing', label: 'Pricing', icon: <DollarSign className="w-4 h-4" /> },
  { id: 'orders', label: 'Orders', icon: <ShoppingCart className="w-4 h-4" /> },
];

export default function AdminDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<TabId>(
    (searchParams.get('tab') as TabId) || 'overview'
  );
  const [technologies, setTechnologies] = useState<Technology[]>([]);
  const [loadingTechs, setLoadingTechs] = useState(true);
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  const fetchTechnologies = async () => {
    setLoadingTechs(true);
    try {
      const res = await fetch('/api/admin/technologies');
      const data = await res.json();
      setTechnologies(Array.isArray(data) ? data : []);
    } catch {
      console.error('Failed to load technologies');
    } finally {
      setLoadingTechs(false);
    }
  };

  const fetchStats = async () => {
    setLoadingStats(true);
    try {
      const res = await fetch('/api/admin/orders?limit=5');
      const data = await res.json();
      const orders = data.orders || [];

      setStats({
        totalOrders: data.total || 0,
        pendingOrders: orders.filter((o: any) => o.status === 'pending').length,
        totalRevenue: orders.reduce((sum: number, o: any) => sum + (o.quoted_price || 0), 0),
        recentOrders: orders.slice(0, 5),
      });
    } catch {
      setStats(null);
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    fetchTechnologies();
    fetchStats();
  }, []);

  const handleTabChange = (tab: TabId) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const handleRefresh = () => {
    fetchTechnologies();
    fetchStats();
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="w-60 bg-gray-900 text-gray-300 flex flex-col fixed left-0 top-0 bottom-0 z-20">
        {/* Logo */}
        <div className="px-5 py-5 border-b border-gray-800">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-indigo-500 rounded-lg flex items-center justify-center">
              <Printer className="w-3.5 h-3.5 text-white" />
            </div>
            <div>
              <p className="font-bold text-white text-sm">Print3D Studio</p>
              <p className="text-xs text-gray-500">Admin Panel</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-2 mb-2">
            Management
          </p>
          <ul className="space-y-0.5">
            {tabs.map((tab) => (
              <li key={tab.id}>
                <button
                  onClick={() => handleTabChange(tab.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {/* Bottom */}
        <div className="px-4 py-4 border-t border-gray-800">
          <Link
            to="/"
            className="flex items-center gap-2 text-xs text-gray-500 hover:text-gray-300 transition-colors"
          >
            <ChevronRight className="w-3 h-3 rotate-180" />
            Back to Customer Portal
          </Link>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 ml-60 min-h-screen">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-200 px-8 py-4 flex items-center justify-between sticky top-0 z-10">
          <div>
            <h1 className="font-semibold text-gray-900">
              {tabs.find(t => t.id === activeTab)?.label}
            </h1>
            <p className="text-xs text-gray-400 mt-0.5">
              Print3D Studio Management Console
            </p>
          </div>
          <div className="text-xs text-gray-400">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </header>

        <div className="px-8 py-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Stats grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                  label="Total Orders"
                  value={loadingStats ? null : String(stats?.totalOrders ?? 0)}
                  icon={<ShoppingCart className="w-5 h-5 text-indigo-500" />}
                  color="indigo"
                />
                <StatCard
                  label="Pending Review"
                  value={loadingStats ? null : String(stats?.pendingOrders ?? 0)}
                  icon={<Clock className="w-5 h-5 text-yellow-500" />}
                  color="yellow"
                />
                <StatCard
                  label="Technologies"
                  value={loadingTechs ? null : String(technologies.length)}
                  icon={<Layers className="w-5 h-5 text-green-500" />}
                  color="green"
                />
                <StatCard
                  label="Active Materials"
                  value={loadingTechs ? null : String(technologies.reduce((sum, t) => sum + t.materials.filter((m: any) => m.enabled).length, 0))}
                  icon={<Package className="w-5 h-5 text-purple-500" />}
                  color="purple"
                />
              </div>

              {/* Quick links */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {tabs.filter(t => t.id !== 'overview').map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => handleTabChange(tab.id)}
                    className="card p-4 text-left hover:shadow-md transition-shadow group"
                  >
                    <div className="text-indigo-500 mb-2 group-hover:scale-110 transition-transform">
                      {tab.icon}
                    </div>
                    <p className="text-sm font-medium text-gray-700">{tab.label}</p>
                    <p className="text-xs text-gray-400 mt-0.5">Manage →</p>
                  </button>
                ))}
              </div>

              {/* Technologies summary */}
              {!loadingTechs && (
                <div className="card p-5">
                  <h3 className="font-semibold text-gray-800 mb-4 text-sm">Technologies Overview</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {technologies.map((tech) => (
                      <div key={tech.id} className="bg-gray-50 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-semibold text-gray-800 text-sm">{tech.name}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                            tech.enabled ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                          }`}>
                            {tech.enabled ? 'Active' : 'Disabled'}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 line-clamp-2">{tech.description}</p>
                        <div className="mt-3 flex items-center gap-3 text-xs text-gray-500">
                          <span>{tech.materials.length} materials</span>
                          <span>·</span>
                          <span>{tech.lead_time_days}d lead</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'technologies' && !loadingTechs && (
            <TechnologiesTab technologies={technologies} onRefresh={handleRefresh} />
          )}

          {activeTab === 'materials' && (
            <MaterialsTab technologies={technologies.map(t => ({ id: t.id, name: t.name }))} onRefresh={handleRefresh} />
          )}

          {activeTab === 'pricing' && (
            <PricingTab onRefresh={handleRefresh} />
          )}

          {activeTab === 'orders' && (
            <OrdersTab />
          )}

          {(activeTab === 'technologies' && loadingTechs) && (
            <div className="flex justify-center py-16">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: string | null;
  icon: React.ReactNode;
  color: string;
}) {
  const colorMap: Record<string, string> = {
    indigo: 'bg-indigo-50',
    yellow: 'bg-yellow-50',
    green: 'bg-green-50',
    purple: 'bg-purple-50',
  };

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${colorMap[color] || 'bg-gray-50'}`}>
          {icon}
        </div>
      </div>
      {value === null ? (
        <div className="h-7 bg-gray-100 animate-pulse rounded w-12" />
      ) : (
        <p className="text-2xl font-bold text-gray-900">{value}</p>
      )}
    </div>
  );
}
