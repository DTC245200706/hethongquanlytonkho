import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Warehouse, AlertTriangle, ShoppingCart, CheckCircle, XCircle, Layers } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import StatCard from '../components/StatCard';
import Badge from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import { getProducts } from '../api/inventory';
import { getInventory } from '../api/inventory';
import { getOrders } from '../api/orders';
import type { Product } from '../types/product';
import type { InventoryItem } from '../types/inventory';
import type { Order } from '../types/order';

const PIE_COLORS = {
  Pending: '#f59e0b',
  Accepted: '#10b981',
  Rejected: '#ef4444',
  Cancelled: '#6b7280',
};

const formatVND = (val: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);

const formatDate = (d: string) =>
  new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

export default function Dashboard() {
  const [products, setProducts] = useState<Product[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [p, inv, o] = await Promise.all([getProducts(), getInventory(), getOrders()]);
        setProducts(p);
        setInventory(inv);
        setOrders(o);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  if (loading) return <LoadingSpinner />;

  const totalStock = inventory.reduce((s, i) => s + i.quantityInStock, 0);
  const lowStock = inventory.filter((i) => i.availableQuantity < 10).length;
  const accepted = orders.filter((o) => o.status === 'Accepted').length;
  const rejected = orders.filter((o) => o.status === 'Rejected').length;

  const statusCounts = ['Pending', 'Accepted', 'Rejected', 'Cancelled'].map((s) => ({
    name: s,
    value: orders.filter((o) => o.status === s).length,
  })).filter((s) => s.value > 0);

  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard title="Tổng sản phẩm" value={products.length} icon={<Package size={20} />} color="bg-primary-container text-primary" />
        <StatCard title="Tổng tồn kho" value={totalStock.toLocaleString('vi-VN')} icon={<Warehouse size={20} />} color="bg-[#e0f2fe] text-[#0369a1]" />
        <StatCard title="Sắp hết hàng" value={lowStock} icon={<AlertTriangle size={20} />} color="bg-[#fff3e0] text-[#e65100]" />
        <StatCard title="Tổng đơn hàng" value={orders.length} icon={<ShoppingCart size={20} />} color="bg-tertiary-container text-on-tertiary-container" />
        <StatCard title="Đơn Accepted" value={accepted} icon={<CheckCircle size={20} />} color="bg-[#e8f5e9] text-[#2e7d32]" />
        <StatCard title="Đơn Rejected" value={rejected} icon={<XCircle size={20} />} color="bg-[#fce4ec] text-[#c62828]" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie Chart Card */}
        <div className="bg-surface rounded-2xl shadow-m3-1 p-6">
          <h2 className="m3-title-medium text-on-surface mb-4">Phân bố trạng thái đơn hàng</h2>
          {statusCounts.length === 0 ? (
            <p className="text-on-surface-variant text-sm text-center py-10">Chưa có đơn hàng</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={statusCounts}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={3}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {statusCounts.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={PIE_COLORS[entry.name as keyof typeof PIE_COLORS] || '#8b5cf6'}
                    />
                  ))}
                </Pie>
                <Tooltip formatter={(val: number) => [`${val} đơn`, 'Số lượng']} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Recent Orders */}
        <div className="bg-surface rounded-2xl shadow-m3-1 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="m3-title-medium text-on-surface">Đơn hàng mới nhất</h2>
            <Link to="/orders" className="m3-label-large text-primary hover:underline">Xem tất cả →</Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="text-on-surface-variant text-sm text-center py-10">Chưa có đơn hàng</p>
          ) : (
            <div className="space-y-3">
              {recentOrders.map((order) => (
                <Link
                  key={order.orderId}
                  to={`/orders/${order.orderId}`}
                  className="flex items-center justify-between p-3 rounded-xl bg-surface-variant/50 hover:bg-primary-container/30 transition-colors"
                >
                  <div>
                    <p className="m3-body-medium text-on-surface">{order.orderCode}</p>
                    <p className="m3-body-small text-on-surface-variant">{order.customerName} · {formatDate(order.createdAt)}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge status={order.status} />
                    <span className="m3-body-small text-on-surface-variant">{formatVND(order.totalAmount)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
