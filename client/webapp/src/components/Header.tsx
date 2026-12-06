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
    <header className="sticky top-0 z-10 flex h-[72px] items-center gap-4 bg-surface px-4 shadow-[0_1px_3px_rgba(0,0,0,0.12)] md:px-6 lg:px-8">
      <button
        onClick={onMenuClick}
        aria-label="Mở menu"
        className="rounded-full p-2 text-on-surface-variant hover:bg-surface-variant md:hidden"
      >
        <Menu size={22} />
      </button>
      <h1 className="m3-title-large text-on-surface">{title}</h1>
      <div className="ml-auto flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-full bg-surface-variant px-4 py-2 text-on-surface-variant sm:flex">
          <Search size={18} />
          <span className="m3-body-small w-32 lg:w-44">Tìm kiếm nhanh...</span>
        </div>
        <button aria-label="Thông báo" className="relative rounded-full p-2.5 text-on-surface-variant hover:bg-surface-variant">
          <Bell size={20} />
          <span className="absolute right-2.5 top-2 h-2 w-2 rounded-full bg-primary ring-2 ring-surface" />
        </button>
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-container text-sm font-medium text-on-primary-container">AD</div>
      </div>
    </header>
  );
}
