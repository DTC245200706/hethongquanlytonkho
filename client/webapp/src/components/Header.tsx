import { Bell, Menu, Search } from 'lucide-react';
import { useLocation } from 'react-router-dom';

const pageTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/products': 'Quản lý Sản phẩm',
  '/inventory': 'Quản lý Tồn kho',
  '/orders': 'Quản lý Đơn hàng',
  '/orders/create': 'Tạo Đơn hàng',
};

function getTitle(pathname: string): string {
  if (pageTitles[pathname]) return pageTitles[pathname];
  if (pathname.startsWith('/orders/')) return 'Chi tiết Đơn hàng';
  return 'MultiServiceInventory';
}

interface HeaderProps {
  onMenuClick: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
  const location = useLocation();
  const title = getTitle(location.pathname);

  return (
    <header className="sticky top-0 z-10 flex h-[76px] items-center gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl md:px-7 lg:px-9">
      <button
        onClick={onMenuClick}
        aria-label="Mở menu"
        className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 md:hidden"
      >
        <Menu size={22} />
      </button>
      <h1 className="text-[20px] font-bold tracking-tight text-[#172033]">{title}</h1>
      <div className="ml-auto flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-400 sm:flex">
          <Search size={16} />
          <span className="w-32 text-xs lg:w-44">Tìm kiếm nhanh...</span>
        </div>
        <button aria-label="Thông báo" className="relative rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50">
          <Bell size={18} />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#7467f2] ring-2 ring-white" />
        </button>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef0ff] text-sm font-bold text-[#5b50d6]">AD</div>
      </div>
    </header>
  );
}
