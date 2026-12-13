import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, ChevronDown, ChevronRight, Package, ShoppingCart, Warehouse } from 'lucide-react';
import { Cell, Pie, PieChart, Tooltip } from 'recharts';
import Badge from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import StatCard from '../components/StatCard';
import { getInventory, getProducts } from '../api/inventory';
import { getOrders } from '../api/orders';
import type { InventoryItem } from '../types/inventory';
import type { Order, OrderStatus } from '../types/order';

const statuses: Record<OrderStatus, { label: string; color: string }> = {
  Accepted: { label: 'Đã duyệt', color: '#24bba4' },
  Pending: { label: 'Chờ duyệt', color: '#f5a344' },
  Rejected: { label: 'Từ chối', color: '#f37087' },
  Cancelled: { label: 'Đã hủy', color: '#94a4c3' },
};

const currency = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const date = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

function StockChart({ inventory }: { inventory: InventoryItem[] }) {
  const [ascending, setAscending] = useState(false);
  const rows = [...inventory]
    .sort((a, b) => (a.quantityInStock - b.quantityInStock) * (ascending ? 1 : -1))
    .slice(0, 6);
  const maximum = Math.max(1, ...rows.map(row => row.quantityInStock));

  return (
    <section className="min-w-0 rounded-2xl bg-surface p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold tracking-tight sm:text-lg">Tồn kho theo sản phẩm</h2>
        <div className="relative">
          <select
            aria-label="Sắp xếp theo tồn kho"
            className="appearance-none py-2 pl-3 pr-8 text-xs font-semibold"
            value={ascending ? 'asc' : 'desc'}
            onChange={event => setAscending(event.target.value === 'asc')}
          >
            <option value="desc">Nhiều nhất</option>
            <option value="asc">Ít nhất</option>
          </select>
          <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
        </div>
      </div>
      {!rows.length ? (
        <p className="py-20 text-center text-sm text-on-surface-variant">Chưa có dữ liệu tồn kho</p>
      ) : (
        <ol className="mt-6 space-y-4">
          {rows.map(item => (
            <li key={item.productId} title={`${item.productName} · ${item.productCode}`}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[46%_minmax(0,1fr)_auto]">
              <span className="truncate text-[13px] font-medium 2xl:text-sm">{item.productName}</span>
              <div className="col-span-2 row-start-2 h-3 rounded-full bg-surface-variant/50 p-0.5 shadow-pressed sm:col-span-1 sm:col-start-2 sm:row-start-1">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary-500 to-primary-400 shadow-[0_2px_4px_#5656cb42,inset_0_1px_1px_#ffffff80]"
                  style={{ width: `${item.quantityInStock / maximum * 100}%` }}
                />
              </div>
              <span className="min-w-10 text-right font-bold tabular-nums">{item.quantityInStock.toLocaleString('vi-VN')}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function OrderChart({ orders }: { orders: Order[] }) {
  const counts = Object.entries(statuses).map(([status, { label, color }]) => ({
    name: label, color, value: orders.filter(order => order.status === status).length,
  }));
  const segments = counts.filter(entry => entry.value > 0);

  return (
    <section className="rounded-2xl bg-surface p-5 shadow-soft sm:p-6">
      <h2 className="text-base font-bold tracking-tight sm:text-lg">Trạng thái đơn hàng</h2>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-4 sm:min-h-52 xl:gap-x-6">
        <div className="relative grid h-44 w-44 shrink-0 place-items-center rounded-full bg-surface shadow-pressed">
          {segments.length > 0 && (
            <PieChart width={176} height={176}>
              <Pie
                data={segments} dataKey="value" innerRadius={56} outerRadius={81}
                startAngle={90} endAngle={-270} paddingAngle={3} cornerRadius={5}
                stroke="none" isAnimationActive={false}
              >
                {segments.map(entry => <Cell key={entry.name} fill={entry.color} />)}
              </Pie>
              <Tooltip formatter={value => [`${value} đơn`, 'Số lượng']} />
            </PieChart>
          )}
          <div className="pointer-events-none absolute flex h-24 w-24 flex-col items-center justify-center rounded-full bg-surface shadow-control">
            <strong className="text-3xl tracking-tight">{orders.length.toLocaleString('vi-VN')}</strong>
            <span className="mt-1 text-xs text-on-surface-variant">Tổng đơn</span>
          </div>
        </div>
        <ul className="grid w-full max-w-72 grid-cols-2 gap-3 text-xs sm:min-w-28 sm:max-w-60 sm:flex-1 sm:grid-cols-1 sm:gap-4 sm:text-[13px]">
          {counts.map(entry => (
            <li key={entry.name} className="flex items-center gap-2 whitespace-nowrap text-on-surface-variant">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: entry.color }} />
              {entry.name}
              <strong className="ml-auto text-sm tabular-nums text-on-surface">{entry.value.toLocaleString('vi-VN')}</strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function RecentOrders({ orders }: { orders: Order[] }) {
  const recent = [...orders]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 5);

  return (
    <section className="rounded-2xl bg-surface px-4 py-5 shadow-soft sm:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold tracking-tight sm:text-lg">Đơn hàng gần đây</h2>
        <Link to="/orders" className="flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline">
          Xem tất cả <ArrowRight size={15} />
        </Link>
      </div>
      {!recent.length ? (
        <div className="py-7 text-center text-sm text-on-surface-variant">
          <p>Chưa có đơn hàng nào</p>
          <Link to="/orders/create" className="mt-3 inline-flex font-semibold text-primary hover:underline">Tạo đơn hàng đầu tiên</Link>
        </div>
      ) : (
        <div className="divide-y divide-outline-variant/40">
          <div className="hidden grid-cols-[1.5fr_1.4fr_1fr_1fr_7rem_1rem] gap-3 pb-3 text-xs font-semibold text-on-surface-variant min-[1150px]:grid">
            <span>Khách hàng</span><span>Mã đơn</span><span>Ngày tạo</span>
            <span>Tổng tiền</span><span>Trạng thái</span>
          </div>
          {recent.map(order => (
            <Link
              key={order.orderId}
              to={`/orders/${order.orderId}`}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-3 text-sm hover:bg-white/40 focus-visible:bg-white/40 min-[1150px]:grid-cols-[1.5fr_1.4fr_1fr_1fr_7rem_1rem]"
            >
              <span className="flex min-w-0 items-center gap-3">
                <span aria-hidden="true" className="hidden h-9 w-9 shrink-0 place-items-center rounded-full bg-primary-100 text-xs font-bold text-primary shadow-control sm:grid">
                  {order.customerName.trim().split(/\s+/).slice(-2).map(word => word[0]).join('').toUpperCase()}
                </span>
                <span className="truncate font-semibold">{order.customerName}</span>
              </span>
              <span className="col-span-2 row-start-3 break-all text-xs text-on-surface-variant min-[1150px]:col-auto min-[1150px]:row-auto">{order.orderCode}</span>
              <time className="col-start-1 row-start-2 text-xs text-on-surface-variant min-[1150px]:col-auto min-[1150px]:row-auto min-[1150px]:text-[13px]" dateTime={order.createdAt}>
                {date.format(new Date(order.createdAt))}
              </time>
              <span className="whitespace-nowrap text-right text-[13px] font-semibold tabular-nums min-[1150px]:text-left">{currency.format(order.totalAmount)}</span>
              <span className="justify-self-end min-[1150px]:justify-self-start"><Badge status={order.status} /></span>
              <ChevronRight size={16} className="hidden text-on-surface-variant min-[1150px]:block" />
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export default function Dashboard() {
  const [productCount, setProductCount] = useState(0);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    if (state !== 'loading') return;
    let active = true;
    Promise.all([getProducts(), getInventory(), getOrders()])
      .then(([products, stock, purchases]) => {
        if (!active) return;
        setProductCount(products.length);
        setInventory(stock);
        setOrders(purchases);
        setState('ready');
      })
      .catch(() => { if (active) setState('failed'); });
    return () => { active = false; };
  }, [state]);

  if (state === 'loading') return <LoadingSpinner />;
  if (state === 'failed') return (
    <div role="alert" className="rounded-2xl bg-surface p-8 text-center shadow-soft">
      <p className="mb-4">Không thể tải dữ liệu tổng quan.</p>
      <button onClick={() => setState('loading')} className="soft-button">Thử lại</button>
    </div>
  );

  const totalStock = inventory.reduce((sum, item) => sum + item.quantityInStock, 0);
  const lowStock = inventory.filter(item => item.availableQuantity < 10).length;
  const metrics = [
    { title: 'Tổng sản phẩm', value: productCount, icon: Package, to: '/products', color: 'from-primary-400 to-primary-600' },
    { title: 'Tổng tồn kho', value: totalStock, icon: Warehouse, to: '/inventory', color: 'from-sky-400 to-blue-600' },
    { title: 'Cần nhập thêm', value: lowStock, icon: AlertTriangle, to: '/inventory', color: 'from-amber-300 to-orange-500' },
    { title: 'Tổng đơn hàng', value: orders.length, icon: ShoppingCart, to: '/orders', color: 'from-teal-300 to-teal-600' },
  ];

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <div className="grid grid-cols-2 gap-4 min-[1150px]:grid-cols-4 xl:gap-6">
        {metrics.map(({ title, value, icon: Icon, to, color }) => (
          <Link key={title} to={to} className="metric-link rounded-2xl">
            <StatCard
              title={title}
              value={value.toLocaleString('vi-VN')}
              icon={<Icon size={23} />}
              color={`bg-gradient-to-br text-white shadow-control ${color}`}
            />
          </Link>
        ))}
      </div>
      <div className="grid gap-6 min-[1150px]:grid-cols-[1.4fr_minmax(360px,1fr)]">
        <StockChart inventory={inventory} />
        <OrderChart orders={orders} />
      </div>
      <RecentOrders orders={orders} />
    </div>
  );
}
