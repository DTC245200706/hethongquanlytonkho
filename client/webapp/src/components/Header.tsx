import { Menu } from 'lucide-react';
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
    <header className="bg-white shadow-sm border-b border-gray-200 px-4 py-3 flex items-center gap-4 sticky top-0 z-10">
      <button
        onClick={onMenuClick}
        className="md:hidden text-gray-500 hover:text-gray-700 p-1 rounded"
      >
        <Menu size={22} />
      </button>
      <h1 className="text-lg font-semibold text-gray-800">{title}</h1>
    </header>
  );
}
