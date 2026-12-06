import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowDownToLine, Boxes, History, PackageCheck, PackageX, Search, SlidersHorizontal, Warehouse } from 'lucide-react';
import toast from 'react-hot-toast';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import Badge from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import { getInventory, getStockTransactions, stockIn, adjustStock } from '../api/inventory';
import type { InventoryItem, StockTransaction, StockTransactionKind } from '../types/inventory';

function getStockStatus(item: InventoryItem): string {
  if (item.availableQuantity === 0) return 'Hết hàng';
  if (item.availableQuantity < 10) return 'Sắp hết';
  return 'Còn hàng';
}

const transactionKinds: StockTransactionKind[] = ['StockIn', 'Reserve', 'Release', 'Deduct', 'Adjust'];
const transactionLabels: Record<StockTransactionKind, string> = {
  StockIn: 'Nhập kho',
  Reserve: 'Giữ hàng',
  Release: 'Hoàn giữ',
  Deduct: 'Xuất kho',
  Adjust: 'Điều chỉnh',
};
type TransactionDisplayKind = StockTransactionKind | 'Unknown';

function isStockTransactionKind(type: string): type is StockTransactionKind {
  return transactionKinds.some((kind) => kind === type);
}

function getTransactionKind(type: StockTransaction['transactionType']): TransactionDisplayKind {
  if (typeof type === 'number') return transactionKinds[type] ?? 'Unknown';
  return isStockTransactionKind(type) ? type : 'Unknown';
}

function formatDate(value: string): string {
  return new Date(value).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function Inventory() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'inventory' | 'history'>('inventory');
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [transactionFilter, setTransactionFilter] = useState<'all' | StockTransactionKind>('all');
  const [selected, setSelected] = useState<InventoryItem | null>(null);
  const [showStockIn, setShowStockIn] = useState(false);
  const [showAdjust, setShowAdjust] = useState(false);
  const [qty, setQty] = useState(0);
  const [newQty, setNewQty] = useState(0);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      setInventory(await getInventory());
    } catch {
      toast.error('Không thể tải dữ liệu tồn kho');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (activeTab !== 'history') return;

    const loadHistory = async () => {
      try {
        setHistoryLoading(true);
        setTransactions(await getStockTransactions());
      } catch {
        toast.error('Không thể tải lịch sử biến động kho');
      } finally {
        setHistoryLoading(false);
      }
    };

    loadHistory();
  }, [activeTab]);

  const outOfStock = inventory.filter((i) => i.availableQuantity === 0);
  const lowStock = inventory.filter((i) => i.availableQuantity > 0 && i.availableQuantity < 10);
  const totalQuantity = inventory.reduce((sum, item) => sum + item.quantityInStock, 0);

  const filteredInventory = useMemo(() => inventory.filter((item) => {
    const normalizedSearch = search.trim().toLocaleLowerCase('vi');
    const matchesSearch = !normalizedSearch ||
      item.productName.toLocaleLowerCase('vi').includes(normalizedSearch) ||
      item.productCode.toLocaleLowerCase('vi').includes(normalizedSearch);
    const matchesFilter = stockFilter === 'all' ||
      (stockFilter === 'low' && item.availableQuantity > 0 && item.availableQuantity < 10) ||
      (stockFilter === 'out' && item.availableQuantity === 0);
    return matchesSearch && matchesFilter;
  }), [inventory, search, stockFilter]);

  const inventoryByProductId = useMemo(
    () => new Map(inventory.map((item) => [item.productId, item])),
    [inventory],
  );

  const filteredTransactions = useMemo(() => transactions.filter((transaction) => {
    const kind = getTransactionKind(transaction.transactionType);
    const product = inventoryByProductId.get(transaction.productId);
    const normalizedSearch = search.trim().toLocaleLowerCase('vi');
    const searchableText = `${product?.productName ?? ''} ${product?.productCode ?? ''} ${transaction.note ?? ''}`.toLocaleLowerCase('vi');
    return (!normalizedSearch || searchableText.includes(normalizedSearch)) &&
      (transactionFilter === 'all' || kind === transactionFilter);
  }), [transactions, inventoryByProductId, search, transactionFilter]);

  const handleStockIn = async () => {
    if (!selected || !Number.isInteger(qty) || qty <= 0) { toast.error('Số lượng phải là số nguyên lớn hơn 0'); return; }
    try {
      setSubmitting(true);
      await stockIn(selected.productId, { quantity: qty, note });
      toast.success(`Nhập hàng thành công: +${qty}`);
      setShowStockIn(false);
      await load();
    } catch {
      toast.error('Nhập hàng thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdjust = async () => {
    if (!selected || !Number.isInteger(newQty) || newQty < 0) { toast.error('Số lượng phải là số nguyên không âm'); return; }
    try {
      setSubmitting(true);
      await adjustStock(selected.productId, { newQuantity: newQty, note });
      toast.success('Điều chỉnh tồn kho thành công');
      setShowAdjust(false);
      await load();
    } catch {
      toast.error('Điều chỉnh thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const openStockIn = (item: InventoryItem) => { setSelected(item); setQty(1); setNote(''); setShowStockIn(true); };
  const openAdjust = (item: InventoryItem) => { setSelected(item); setNewQty(item.quantityInStock); setNote(''); setShowAdjust(true); };

  const columns = [
    { key: 'productCode', header: 'Mã SP' },
    { key: 'productName', header: 'Tên sản phẩm' },
    { key: 'quantityInStock', header: 'Tồn kho', render: (i: InventoryItem) => i.quantityInStock.toLocaleString('vi-VN') },
    { key: 'quantityReserved', header: 'Đang giữ', render: (i: InventoryItem) => i.quantityReserved.toLocaleString('vi-VN') },
    { key: 'availableQuantity', header: 'Có thể bán', render: (i: InventoryItem) => i.availableQuantity.toLocaleString('vi-VN') },
    { key: 'status', header: 'Trạng thái', render: (i: InventoryItem) => <Badge status={getStockStatus(i)} /> },
    { key: 'lastUpdatedAt', header: 'Cập nhật', render: (i: InventoryItem) => formatDate(i.lastUpdatedAt) },
    {
      key: 'actions', header: 'Hành động', render: (i: InventoryItem) => (
        <div className="flex gap-2">
          <button onClick={() => openStockIn(i)} className="flex items-center gap-1 px-3 py-1.5 m3-label-small bg-primary-container text-on-primary-container rounded-full hover:shadow-m3-1 transition-all">
            <ArrowDownToLine size={13} /> Nhập hàng
          </button>
          <button onClick={() => openAdjust(i)} className="flex items-center gap-1 px-3 py-1.5 m3-label-small bg-surface-variant text-on-surface-variant rounded-full hover:shadow-m3-1 transition-all">
            <SlidersHorizontal size={13} /> Điều chỉnh
          </button>
        </div>
      ),
    },
  ];

  const transactionColumns = [
    {
      key: 'createdAt',
      header: 'Thời gian',
      render: (transaction: StockTransaction) => <span className="whitespace-nowrap text-on-surface-variant">{formatDate(transaction.createdAt)}</span>,
    },
    {
      key: 'product',
      header: 'Sản phẩm',
      render: (transaction: StockTransaction) => {
        const product = inventoryByProductId.get(transaction.productId);
        return (
          <div>
            <p className="m3-body-medium text-on-surface">{product?.productName ?? 'Sản phẩm không còn tồn tại'}</p>
            {product && <p className="m3-body-small text-on-surface-variant mt-0.5">{product.productCode}</p>}
          </div>
        );
      },
    },
    {
      key: 'transactionType',
      header: 'Loại giao dịch',
      render: (transaction: StockTransaction) => {
        const kind = getTransactionKind(transaction.transactionType);
        const label = kind === 'Unknown' ? 'Khác' : transactionLabels[kind];
        return <span className="rounded-full bg-surface-variant px-3 py-1 m3-label-small text-on-surface-variant">{label}</span>;
      },
    },
    {
      key: 'quantity',
      header: 'Số lượng',
      render: (transaction: StockTransaction) => {
        const kind = getTransactionKind(transaction.transactionType);
        const quantity = kind === 'Adjust' ? transaction.quantity : Math.abs(transaction.quantity);
        const sign = kind === 'StockIn' || kind === 'Release' || (kind === 'Adjust' && transaction.quantity > 0)
          ? '+'
          : kind === 'Reserve' || kind === 'Deduct' || (kind === 'Adjust' && transaction.quantity < 0) ? '−' : '';
        const color = sign === '+' ? 'text-[#2e7d32]' : sign === '−' ? 'text-[#c62828]' : 'text-on-surface-variant';
        return <span className={`font-bold tabular-nums ${color}`}>{sign}{quantity.toLocaleString('vi-VN')}</span>;
      },
    },
    {
      key: 'note',
      header: 'Ghi chú',
      render: (transaction: StockTransaction) => <span className="text-on-surface-variant">{transaction.note || '—'}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="m3-label-medium text-on-surface-variant">Tổng quan vận hành</p>
          <h2 className="m3-headline-small text-on-surface mt-1">Quản lý tồn kho</h2>
          <p className="m3-body-medium text-on-surface-variant mt-1">Theo dõi số lượng, tình trạng hàng và lịch sử nhập xuất.</p>
        </div>
        <div className="inline-flex w-fit rounded-full bg-surface-variant p-1">
          <button
            onClick={() => setActiveTab('inventory')}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all ${activeTab === 'inventory' ? 'bg-surface text-on-surface shadow-m3-1' : 'text-on-surface-variant hover:bg-surface-variant'}`}
          >
            <Warehouse size={16} /> Tồn kho
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all ${activeTab === 'history' ? 'bg-surface text-on-surface shadow-m3-1' : 'text-on-surface-variant hover:bg-surface-variant'}`}
          >
            <History size={16} /> Lịch sử
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <SummaryCard icon={<Boxes size={19} />} label="Sản phẩm trong kho" value={inventory.length} color="text-primary bg-primary-container" onClick={() => { setStockFilter('all'); setActiveTab('inventory'); }} />
        <SummaryCard icon={<PackageCheck size={19} />} label="Tổng số lượng" value={totalQuantity.toLocaleString('vi-VN')} color="text-[#0369a1] bg-[#e0f2fe]" onClick={() => { setStockFilter('all'); setActiveTab('inventory'); }} />
        <SummaryCard icon={<AlertTriangle size={19} />} label="Sắp hết hàng" value={lowStock.length} color="text-[#e65100] bg-[#fff3e0]" onClick={() => { setStockFilter('low'); setActiveTab('inventory'); }} />
        <SummaryCard icon={<PackageX size={19} />} label="Đã hết hàng" value={outOfStock.length} color="text-error bg-error-container" onClick={() => { setStockFilter('out'); setActiveTab('inventory'); }} />
      </div>

      {outOfStock.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl bg-error-container p-4 text-on-error-container">
          <AlertTriangle size={18} className="mt-0.5 flex-shrink-0" />
          <div>
            <p className="m3-label-large text-on-error-container">Cảnh báo hết hàng</p>
            <p className="m3-body-small text-on-error-container mt-0.5">
              {outOfStock.length} sản phẩm đã hết hàng:{' '}
              {outOfStock.map((i) => i.productName).join(', ')}
            </p>
          </div>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl bg-surface shadow-m3-1">
        <div className="flex flex-col gap-3 border-b border-outline-variant/50 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h3 className="m3-title-medium text-on-surface">{activeTab === 'inventory' ? 'Danh sách mặt hàng' : 'Lịch sử giao dịch kho'}</h3>
            <p className="m3-body-small text-on-surface-variant mt-1">{activeTab === 'inventory' ? `${filteredInventory.length} / ${inventory.length} mặt hàng` : 'Tối đa 100 giao dịch gần nhất'}</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative min-w-0 sm:w-64">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
              <input
                type="search"
                placeholder={activeTab === 'inventory' ? 'Tìm mã hoặc tên sản phẩm...' : 'Tìm sản phẩm hoặc ghi chú...'}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-full rounded-xl border border-outline-variant bg-surface-variant py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/30"
              />
            </div>
            {activeTab === 'inventory' ? (
              <select
                aria-label="Lọc trạng thái tồn kho"
                value={stockFilter}
                onChange={(event) => setStockFilter(event.target.value as 'all' | 'low' | 'out')}
                className="rounded-xl border border-outline-variant bg-surface px-4 py-2.5 text-sm text-on-surface-variant outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="low">Sắp hết hàng</option>
                <option value="out">Đã hết hàng</option>
              </select>
            ) : (
              <select
                aria-label="Lọc loại giao dịch"
                value={transactionFilter}
                onChange={(event) => setTransactionFilter(event.target.value as 'all' | StockTransactionKind)}
                className="rounded-xl border border-outline-variant bg-surface px-4 py-2.5 text-sm text-on-surface-variant outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">Tất cả giao dịch</option>
                {transactionKinds.map((kind) => <option key={kind} value={kind}>{transactionLabels[kind]}</option>)}
              </select>
            )}
          </div>
        </div>
        {activeTab === 'inventory' ? (
          loading ? <LoadingSpinner /> : (
            <DataTable
              columns={columns}
              data={filteredInventory}
              keyField="productId"
              emptyText="Không tìm thấy mặt hàng phù hợp"
              emptyIcon={<Warehouse size={48} />}
            />
          )
        ) : (
          historyLoading ? <LoadingSpinner /> : (
            <DataTable
              columns={transactionColumns}
              data={filteredTransactions}
              keyField="transactionId"
              emptyText="Chưa có giao dịch phù hợp"
              emptyIcon={<History size={48} />}
            />
          )
        )}
      </section>

      {/* Stock In Modal */}
      <Modal open={showStockIn} title={`Nhập hàng: ${selected?.productName}`} onClose={() => setShowStockIn(false)} size="sm">
        <div className="mb-4">
          <label className="block m3-body-medium text-on-surface mb-1.5">Số lượng nhập <span className="text-error">*</span></label>
          <input type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))}
            className="w-full px-4 py-2.5 border border-outline-variant rounded-xl text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
        </div>
        <div className="mb-4">
          <label className="block m3-body-medium text-on-surface mb-1.5">Ghi chú</label>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2}
            className="w-full px-4 py-2.5 border border-outline-variant rounded-xl text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={() => setShowStockIn(false)} className="m3-label-large px-5 py-2.5 text-on-surface-variant rounded-full hover:bg-surface-variant transition-colors">Hủy</button>
          <button onClick={handleStockIn} disabled={submitting} className="m3-label-large px-5 py-2.5 bg-primary text-on-surface rounded-full hover:shadow-m3-1 disabled:opacity-60 transition-all">
            {submitting ? 'Đang lưu...' : 'Xác nhận nhập'}
          </button>
        </div>
      </Modal>

      {/* Adjust Modal */}
      <Modal open={showAdjust} title={`Điều chỉnh tồn kho: ${selected?.productName}`} onClose={() => setShowAdjust(false)} size="sm">
        <p className="m3-body-small text-on-surface-variant mb-3">Tồn kho hiện tại: <strong className="text-on-surface">{selected?.quantityInStock}</strong></p>
        <div className="mb-4">
          <label className="block m3-body-medium text-on-surface mb-1.5">Số lượng mới <span className="text-error">*</span></label>
          <input type="number" min={0} value={newQty} onChange={(e) => setNewQty(Number(e.target.value))}
            className="w-full px-4 py-2.5 border border-outline-variant rounded-xl text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
        </div>
        <div className="mb-4">
          <label className="block m3-body-medium text-on-surface mb-1.5">Ghi chú</label>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2}
            className="w-full px-4 py-2.5 border border-outline-variant rounded-xl text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={() => setShowAdjust(false)} className="m3-label-large px-5 py-2.5 text-on-surface-variant rounded-full hover:bg-surface-variant transition-colors">Hủy</button>
          <button onClick={handleAdjust} disabled={submitting} className="m3-label-large px-5 py-2.5 bg-primary text-on-surface rounded-full hover:shadow-m3-1 disabled:opacity-60 transition-all">
            {submitting ? 'Đang lưu...' : 'Xác nhận điều chỉnh'}
          </button>
        </div>
      </Modal>
    </div>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  color,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-w-0 items-center gap-3 rounded-2xl bg-surface p-4 text-left shadow-m3-1 transition-all hover:shadow-m3-2"
    >
      <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full ${color}`}>{icon}</span>
      <span className="min-w-0">
        <span className="block truncate m3-label-medium text-on-surface-variant">{label}</span>
        <span className="mt-1 block m3-title-large text-on-surface">{value}</span>
      </span>
    </button>
  );
}
