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
          className="fixed inset-0 z-20 bg-slate-950/40 backdrop-blur-sm md:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed left-0 top-0 z-30 flex h-full w-[248px] flex-col
          bg-[#171a2b] transition-transform duration-300
          ${open ? 'translate-x-0' : '-translate-x-full'}
          md:static md:translate-x-0 md:flex`}
      >
        <div className="flex h-[76px] items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7467f2] text-white shadow-lg shadow-indigo-950/30">
              <Boxes size={21} strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-[15px] font-bold leading-tight text-white">Inventory</p>
              <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400">Management</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Đóng menu"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white md:hidden"
          >
            <X size={20} />
          </button>
        </div>
        <div className="mx-6 h-px bg-white/[0.07]" />
        <nav className="flex-1 space-y-1.5 px-4 py-5">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3.5 py-3 text-[14px] transition-all duration-200
                ${isActive
                  ? 'bg-[#7467f2] text-white shadow-lg shadow-indigo-950/20'
                  : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
                }`
              }
            >
              <Icon size={19} strokeWidth={1.9} />
              <span className="font-semibold">{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="p-4">
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.04] px-3.5 py-3">
            <p className="text-xs font-semibold text-slate-300">Hệ thống kho</p>
            <div className="mt-2 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,.8)]" />
              <span className="text-[11px] text-slate-500">Đang hoạt động</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
