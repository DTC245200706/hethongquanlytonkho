import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { LayoutDashboard, Package, Plus, RefreshCw, ShoppingCart, Warehouse, X } from 'lucide-react';
import { inventoryApi, orderApi } from '../api';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Tổng quan' },
  { to: '/products', icon: Package, label: 'Sản phẩm' },
  { to: '/inventory', icon: Warehouse, label: 'Tồn kho' },
  { to: '/orders', icon: ShoppingCart, label: 'Đơn hàng' },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

function Parcels() {
  return (
    <svg viewBox="0 0 200 136" aria-hidden="true" className="mx-auto mb-3 w-44 max-w-full">
      <defs>
        <linearGradient id="parcel-top" x2="1" y2="1">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="#e3eaff" />
        </linearGradient>
        <linearGradient id="parcel-face" x2="0.3" y2="1">
          <stop stopColor="#e7edff" />
          <stop offset="1" stopColor="#b8c6eb" />
        </linearGradient>
        <linearGradient id="parcel-side" x2="0.5" y2="1">
          <stop stopColor="#afbeeb" />
          <stop offset="1" stopColor="#8599d2" />
        </linearGradient>
        <filter id="parcel-blur" x="-50%" y="-100%" width="200%" height="300%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <g id="parcel" strokeLinejoin="round" strokeWidth="2">
          <path d="M0 18 36 0l36 18-36 18Z" fill="url(#parcel-top)" stroke="url(#parcel-top)" />
          <path d="M0 18v40l36 18V36Z" fill="url(#parcel-face)" stroke="url(#parcel-face)" />
          <path d="M72 18v40L36 76V36Z" fill="url(#parcel-side)" stroke="url(#parcel-side)" />
          <path d="m13 11 11-5 36 18-11 5Z" fill="#8c91fa" />
          <path d="m49 29 11-5v15l-5-1-6 6Z" fill="#5555c7" />
          <g transform="translate(6 41) skewY(26)">
            <rect width="18" height="11" rx="1.5" fill="#f9fbff" />
            <path d="M3 4h12M3 7h7" stroke="#91a1d2" strokeWidth="1.5" />
          </g>
        </g>
      </defs>
      <ellipse cx="104" cy="107" rx="71" ry="13" fill="#8292c4" opacity=".35" filter="url(#parcel-blur)" />
      <use href="#parcel" transform="translate(91 46) scale(.92)" />
      <use href="#parcel" transform="translate(31 46)" />
      <use href="#parcel" transform="translate(58 5) scale(.88)" />
      <use href="#parcel" transform="translate(102 80) scale(.63)" />
      <path d="M31 19v14m-7-7h14M165 40v10m-5-5h10" stroke="#939fee" strokeWidth="3" strokeLinecap="round" />
      <circle cx="143" cy="20" r="4" fill="#bac3fc" />
      <circle cx="178" cy="81" r="3" fill="#939fee" />
    </svg>
  );
}

function useServiceStatus() {
  const [status, setStatus] = useState<'checking' | 'online' | 'offline'>('checking');

  useEffect(() => {
    if (status !== 'checking') return;
    let active = true;
    Promise.all([inventoryApi, orderApi].map(api =>
      api.get('/health', { timeout: 5000 })
    )).then(responses => {
      if (active) setStatus(responses.every(res => res.data.status === 'Healthy') ? 'online' : 'offline');
    }).catch(() => {
      if (active) setStatus('offline');
    });
    return () => { active = false; };
  }, [status]);

  return { status, refresh: () => setStatus('checking') };
}

function ServiceStatus({ status, refresh }: ReturnType<typeof useServiceStatus>) {
  const labels = { checking: 'Đang kiểm tra', online: 'Đang hoạt động', offline: 'Mất kết nối' };
  const dots = { checking: 'bg-amber-400', online: 'bg-emerald-500', offline: 'bg-error' };

  return (
    <div className="mt-7 flex items-center justify-between gap-1 border-t border-outline-variant/50 px-1 pt-5">
      <div className="text-xs text-on-surface-variant">
        <p>Trạng thái hệ thống</p>
        <p role="status" className="mt-1.5 flex items-center gap-2 font-semibold text-on-surface">
          <span className={`h-2 w-2 rounded-full ${dots[status]}`} />
          {labels[status]}
        </p>
      </div>
      <button
        aria-label="Kiểm tra kết nối"
        disabled={status === 'checking'}
        onClick={refresh}
        className="rounded-xl p-2 text-on-surface-variant hover:text-primary active:shadow-pressed"
      >
        <RefreshCw size={16} className={status === 'checking' ? 'animate-spin' : ''} />
      </button>
    </div>
  );
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const drawer = useRef<HTMLDialogElement>(null);
  const service = useServiceStatus();

  useEffect(() => {
    if (!open) {
      drawer.current?.close();
      return;
    }
    drawer.current?.showModal();
    const desktop = window.matchMedia('(min-width: 768px)');
    desktop.addEventListener('change', onClose);
    return () => desktop.removeEventListener('change', onClose);
  }, [open, onClose]);

  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <Link to="/" onClick={onClose} className="flex items-center gap-3 font-bold tracking-tight">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-primary-400 via-primary-500 to-primary-700 text-white shadow-accent">
            <Package size={26} strokeWidth={2} />
          </span>
          <span className="text-lg lg:text-xl">Quản lý kho</span>
        </Link>
        <button onClick={onClose} aria-label="Đóng menu" className="rounded-xl p-2 text-on-surface-variant md:hidden">
          <X size={20} />
        </button>
      </div>
      <nav aria-label="Menu chính" className="mb-8 mt-10 space-y-3">
        <p className="mb-4 pl-4 text-[11px] font-bold uppercase tracking-[0.15em] text-on-surface-variant">Menu chính</p>
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-2xl px-4 py-3.5 text-sm font-semibold transition-colors lg:gap-4
              ${isActive
                ? 'bg-primary-100/50 text-primary shadow-pressed'
                : 'text-on-surface-variant hover:bg-white/30 hover:text-primary active:shadow-pressed'
              }`
            }
          >
            <Icon size={20} strokeWidth={1.9} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto">
        <div className="hidden [@media(min-height:720px)]:block"><Parcels /></div>
        <Link to="/orders/create" onClick={onClose} className="soft-button w-full">
          <Plus size={18} /> Tạo đơn hàng
        </Link>
        <ServiceStatus {...service} />
      </div>
    </>
  );

  return (
    <>
      <aside className="my-5 ml-5 hidden w-52 shrink-0 flex-col overflow-y-auto rounded-[28px] bg-surface px-4 py-6 shadow-soft md:flex lg:w-60 lg:px-5">
        {!open && content}
      </aside>
      <dialog
        ref={drawer}
        aria-label="Điều hướng"
        onCancel={onClose}
        onClick={event => { if (event.target === event.currentTarget) onClose(); }}
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-[90vw] rounded-r-[28px] bg-surface text-on-surface shadow-floating backdrop:bg-slate-900/30"
      >
        {open && <div className="flex min-h-full flex-col p-5">{content}</div>}
      </dialog>
    </>
  );
}
