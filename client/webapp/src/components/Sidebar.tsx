import { NavLink } from 'react-router-dom';
import { Boxes, LayoutDashboard, Package, Warehouse, ShoppingCart, X } from 'lucide-react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/products', icon: Package, label: 'Sản phẩm' },
  { to: '/inventory', icon: Warehouse, label: 'Tồn kho' },
  { to: '/orders', icon: ShoppingCart, label: 'Đơn hàng' },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-20 bg-[#1c1b1f]/40 md:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed left-0 top-0 z-30 flex h-full w-[256px] flex-col
          bg-surface transition-shadow duration-300
          ${open ? 'translate-x-0 shadow-[0_4px_20px_rgba(0,0,0,0.2)]' : '-translate-x-full shadow-none'}
          md:static md:translate-x-0 md:shadow-[inset_-1px_0_0_var(--md-sys-color-outline-variant)]
          `}
      >
        <div className="flex h-[76px] items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-container text-primary shadow-sm">
              <Boxes size={22} strokeWidth={2} />
            </div>
            <div>
              <p className="m3-title-small text-on-surface">Quản lý Kho</p>
              <p className="m3-body-small text-on-surface-variant mt-0.5">Hệ thống tồn kho</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Đóng menu"
            className="rounded-full p-1.5 text-on-surface-variant hover:bg-surface-variant md:hidden"
          >
            <X size={20} />
          </button>
        </div>
        <div className="mx-5 h-px bg-outline-variant" />
        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `group flex items-center gap-4 rounded-full px-4 py-3 text-sm font-medium transition-all duration-200
                ${isActive
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:bg-surface-variant'
                }`
              }
            >
              <Icon size={20} strokeWidth={1.8} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="p-4">
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.04] px-3.5 py-3">
            <p className="m3-label-small text-on-surface-variant">Trạng thái hệ thống</p>
            <div className="mt-2 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#4caf50]" />
              <span className="m3-body-small text-on-surface-variant">Đang hoạt động</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
