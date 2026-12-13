import { useEffect, useRef, useState } from 'react';
import { Bell, CalendarDays, ChevronRight, Menu, Search, X } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getInventory } from '../api/inventory';
import type { InventoryItem } from '../types/inventory';

const pageTitles: Record<string, string> = {
  '/': 'Tổng quan',
  '/products': 'Sản phẩm',
  '/inventory': 'Tồn kho',
  '/orders': 'Đơn hàng',
  '/orders/create': 'Tạo đơn hàng',
};

function QuickSearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const results = Object.entries(pageTitles).filter(([, title]) =>
    title.toLocaleLowerCase('vi').includes(query.trim().toLocaleLowerCase('vi'))
  );

  return (
    <>
      <form onSubmit={event => {
        event.preventDefault();
        if (results.length) navigate(results[0][0]);
      }}>
        <input
          type="search"
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder="Nhập tên trang..."
          aria-label="Tìm trang"
          className="mb-3 w-full rounded-xl bg-surface px-4 py-3 shadow-pressed"
        />
      </form>
      {results.map(([to, title]) => (
        <Link key={to} to={to} className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-medium hover:bg-primary-100 hover:text-primary">
          {title} <ChevronRight size={16} />
        </Link>
      ))}
      {!results.length && <p role="status" className="py-2 text-sm">Không tìm thấy trang phù hợp.</p>}
    </>
  );
}

function StockAlerts() {
  const [items, setItems] = useState<InventoryItem[]>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getInventory()
      .then(stock => setItems(stock.filter(item => item.availableQuantity < 10)
        .sort((a, b) => a.availableQuantity - b.availableQuantity)))
      .catch(() => setFailed(true));
  }, []);

  return (
    <div className="text-sm">
      {failed ? <p role="alert">Không thể tải thông tin tồn kho.</p>
        : !items ? <p role="status">Đang kiểm tra tồn kho...</p>
        : items.length === 0 ? <p>Không có sản phẩm nào dưới 10 đơn vị có thể bán.</p>
        : items.map(item => (
          <div key={item.productId} className="flex items-center justify-between gap-3 border-b border-outline-variant/40 py-3">
            <span>{item.productName}</span>
            <strong className="whitespace-nowrap text-error">{item.availableQuantity ? `Còn ${item.availableQuantity}` : 'Hết hàng'}</strong>
          </div>
        ))}
      <Link to="/inventory" className="mt-5 inline-flex items-center gap-1 font-semibold text-primary">
        Xem tồn kho <ChevronRight size={16} />
      </Link>
    </div>
  );
}

function today() {
  return new Date().toLocaleDateString('vi-VN', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
  });
}

export default function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const location = useLocation();
  const title = pageTitles[location.pathname] ?? 'Chi tiết đơn hàng';
  const [panel, setPanel] = useState<'search' | 'alerts' | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [date, setDate] = useState(today);

  useEffect(() => {
    const timer = window.setInterval(() => setDate(today()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPanel('search');
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  useEffect(() => { dialog.current?.close(); }, [location.key]);
  useEffect(() => {
    const modal = dialog.current;
    if (!panel) return;
    modal?.showModal();
    modal?.querySelector('input')?.focus();
  }, [panel]);

  return (
    <header className="z-10 flex shrink-0 items-center gap-3 px-4 pt-5 md:px-6 md:pt-8 lg:px-8">
      <button onClick={onMenuClick} aria-label="Mở menu" className="soft-icon md:!hidden">
        <Menu size={21} />
      </button>
      <div className="mr-auto">
        <h1 className="text-lg font-bold leading-tight tracking-tight min-[360px]:text-xl sm:text-[28px]">{title}</h1>
        <p className="mt-1 hidden items-center gap-2 text-[13px] text-on-surface-variant sm:flex">
          <CalendarDays size={15} /> {date}
        </p>
      </div>
      <button
        onClick={() => setPanel('search')}
        aria-label="Tìm trang"
        aria-keyshortcuts="Control+k Meta+k"
        className="flex h-11 w-11 items-center justify-center gap-3 rounded-full bg-surface text-sm text-on-surface-variant shadow-control hover:text-primary active:shadow-pressed lg:mr-2 lg:w-64 lg:justify-start lg:rounded-2xl lg:px-4 lg:shadow-pressed"
      >
        <Search size={19} />
        <span className="hidden lg:inline">Tìm trang...</span>
        <kbd className="ml-auto hidden rounded-lg bg-surface px-2 py-1 font-sans text-xs font-medium shadow-control lg:inline">Ctrl K</kbd>
      </button>
      <button aria-label="Thông báo tồn kho" onClick={() => setPanel('alerts')} className="soft-icon">
        <Bell size={20} />
      </button>
      <div aria-label="Quản trị viên" className="ml-2 hidden h-12 w-12 place-items-center rounded-full bg-surface shadow-control sm:grid">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-primary-100 to-primary-200 text-sm font-bold text-primary-800">AD</span>
      </div>

      <dialog
        ref={dialog}
        aria-labelledby="panel-title"
        onClose={() => setPanel(null)}
        onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
        className="mx-auto mt-[12vh] max-h-[76dvh] w-[90vw] max-w-md rounded-3xl bg-surface text-on-surface shadow-floating backdrop:bg-slate-900/30"
      >
        <div className="p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 id="panel-title" className="text-lg font-bold">{panel === 'search' ? 'Tìm trang' : 'Cảnh báo tồn kho'}</h2>
            <button aria-label="Đóng" className="soft-icon" onClick={() => dialog.current?.close()}><X size={18} /></button>
          </div>
          {panel === 'search' && <QuickSearch />}
          {panel === 'alerts' && <StockAlerts />}
        </div>
      </dialog>
    </header>
  );
}
