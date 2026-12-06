import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Eye, Plus, ShoppingCart } from 'lucide-react';
import toast from 'react-hot-toast';
import DataTable from '../components/DataTable';
import Badge from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import { getOrders } from '../api/orders';
import type { Order, OrderStatus } from '../types/order';

const formatVND = (val: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);

const formatDate = (d: string) =>
  new Date(d).toLocaleDateString('vi-VN');

const STATUS_OPTIONS: Array<OrderStatus | 'All'> = ['All', 'Pending', 'Accepted', 'Rejected', 'Cancelled'];

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'All'>('All');

  useEffect(() => {
    getOrders()
      .then(setOrders)
      .catch(() => toast.error('Không thể tải danh sách đơn hàng'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = orders.filter((o) => {
    const matchStatus = statusFilter === 'All' || o.status === statusFilter;
    const matchSearch =
      o.orderCode.toLowerCase().includes(search.toLowerCase()) ||
      o.customerName.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const columns = [
    { key: 'orderCode', header: 'Mã đơn' },
    { key: 'customerName', header: 'Khách hàng' },
    { key: 'customerEmail', header: 'Email' },
    { key: 'totalAmount', header: 'Tổng tiền', render: (o: Order) => formatVND(o.totalAmount) },
    { key: 'status', header: 'Trạng thái', render: (o: Order) => <Badge status={o.status} /> },
    { key: 'createdAt', header: 'Ngày tạo', render: (o: Order) => formatDate(o.createdAt) },
    {
      key: 'actions', header: 'Hành động', render: (o: Order) => (
        <Link
          to={`/orders/${o.orderId}`}
          className="flex items-center gap-1.5 px-3 py-1.5 m3-label-small bg-primary-container text-on-primary-container rounded-full hover:shadow-m3-1 transition-all w-fit"
        >
          <Eye size={13} /> Chi tiết
        </Link>
      ),
    },
  ];

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="flex-1 relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Tìm theo mã đơn hoặc tên khách..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 border border-outline-variant rounded-xl text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'All')}
          className="px-4 py-2.5 border border-outline-variant rounded-xl text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s === 'All' ? 'Tất cả trạng thái' : s}</option>
          ))}
        </select>
        <Link
          to="/orders/create"
          className="flex items-center gap-2 px-5 py-2.5 bg-primary text-on-surface text-sm font-medium rounded-full hover:shadow-m3-1 transition-all whitespace-nowrap"
        >
          <Plus size={16} /> Tạo đơn hàng
        </Link>
      </div>

      <div className="bg-surface rounded-2xl shadow-m3-1 overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : (
          <DataTable
            columns={columns}
            data={filtered}
            keyField="orderId"
            emptyText="Không tìm thấy đơn hàng nào"
            emptyIcon={<ShoppingCart size={48} />}
          />
        )}
      </div>
    </div>
  );
}
