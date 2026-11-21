import { useEffect, useState } from 'react';
import { AlertTriangle, Warehouse, ArrowDownToLine, SlidersHorizontal } from 'lucide-react';
import toast from 'react-hot-toast';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import Badge from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import { getInventory, stockIn, adjustStock } from '../api/inventory';
import type { InventoryItem } from '../types/inventory';

function getStockStatus(item: InventoryItem): string {
  if (item.availableQuantity === 0) return 'Hết hàng';
  if (item.availableQuantity < 10) return 'Sắp hết';
  return 'Còn hàng';
}

export default function Inventory() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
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

  const outOfStock = inventory.filter((i) => i.availableQuantity === 0);

  const handleStockIn = async () => {
    if (!selected || qty <= 0) { toast.error('Số lượng phải > 0'); return; }
    try {
      setSubmitting(true);
      await stockIn(selected.productId, { quantity: qty, note });
      toast.success(`Nhập hàng thành công: +${qty}`);
      setShowStockIn(false);
      load();
    } catch {
      toast.error('Nhập hàng thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdjust = async () => {
    if (!selected || newQty < 0) { toast.error('Số lượng không hợp lệ'); return; }
    try {
      setSubmitting(true);
      await adjustStock(selected.productId, { newQuantity: newQty, note });
      toast.success('Điều chỉnh tồn kho thành công');
      setShowAdjust(false);
      load();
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
    {
      key: 'actions', header: 'Hành động', render: (i: InventoryItem) => (
        <div className="flex gap-2">
          <button onClick={() => openStockIn(i)} className="flex items-center gap-1 px-2.5 py-1.5 text-xs bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100">
            <ArrowDownToLine size={13} /> Nhập hàng
          </button>
          <button onClick={() => openAdjust(i)} className="flex items-center gap-1 px-2.5 py-1.5 text-xs bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200">
            <SlidersHorizontal size={13} /> Điều chỉnh
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      {outOfStock.length > 0 && (
        <div className="mb-5 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3 text-red-700">
          <AlertTriangle size={18} className="mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-semibold text-sm">Cảnh báo hết hàng</p>
            <p className="text-xs mt-0.5">
              {outOfStock.length} sản phẩm đã hết hàng:{' '}
              {outOfStock.map((i) => i.productName).join(', ')}
            </p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        {loading ? (
          <LoadingSpinner />
        ) : (
          <DataTable
            columns={columns}
            data={inventory}
            keyField="productId"
            emptyText="Chưa có dữ liệu tồn kho"
            emptyIcon={<Warehouse size={48} />}
          />
        )}
      </div>

      {/* Stock In Modal */}
      <Modal open={showStockIn} title={`Nhập hàng: ${selected?.productName}`} onClose={() => setShowStockIn(false)} size="sm">
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Số lượng nhập <span className="text-red-500">*</span></label>
          <input type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
        </div>
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Ghi chú</label>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={() => setShowStockIn(false)} className="px-4 py-2 text-sm border rounded-lg hover:bg-gray-50">Hủy</button>
          <button onClick={handleStockIn} disabled={submitting} className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-60">
            {submitting ? 'Đang lưu...' : 'Xác nhận nhập'}
          </button>
        </div>
      </Modal>

      {/* Adjust Modal */}
      <Modal open={showAdjust} title={`Điều chỉnh tồn kho: ${selected?.productName}`} onClose={() => setShowAdjust(false)} size="sm">
        <p className="text-xs text-gray-500 mb-3">Tồn kho hiện tại: <strong>{selected?.quantityInStock}</strong></p>
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Số lượng mới <span className="text-red-500">*</span></label>
          <input type="number" min={0} value={newQty} onChange={(e) => setNewQty(Number(e.target.value))}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
        </div>
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Ghi chú</label>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={() => setShowAdjust(false)} className="px-4 py-2 text-sm border rounded-lg hover:bg-gray-50">Hủy</button>
          <button onClick={handleAdjust} disabled={submitting} className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-60">
            {submitting ? 'Đang lưu...' : 'Xác nhận điều chỉnh'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
