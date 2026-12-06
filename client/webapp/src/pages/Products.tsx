import { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Package } from 'lucide-react';
import toast from 'react-hot-toast';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import { getProducts, createProduct, updateProduct, deleteProduct } from '../api/inventory';
import type { Product, CreateProductRequest } from '../types/product';

const formatVND = (val: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);

const formatDate = (d: string) =>
  new Date(d).toLocaleDateString('vi-VN');

const emptyForm = (): CreateProductRequest => ({
  productCode: '',
  productName: '',
  description: '',
  unitPrice: 0,
  initialQuantity: 0,
});

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);
  const [form, setForm] = useState<CreateProductRequest>(emptyForm());
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const data = await getProducts();
      setProducts(data);
    } catch {
      toast.error('Không thể tải danh sách sản phẩm');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = products.filter(
    (p) =>
      p.productName.toLowerCase().includes(search.toLowerCase()) ||
      p.productCode.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreate = async () => {
    if (!form.productCode || !form.productName) {
      toast.error('Vui lòng điền đầy đủ thông tin bắt buộc');
      return;
    }
    try {
      setSubmitting(true);
      await createProduct(form);
      toast.success('Thêm sản phẩm thành công!');
      setShowCreate(false);
      setForm(emptyForm());
      load();
    } catch (e: unknown) {
      toast.error('Thêm sản phẩm thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (!selected) return;
    try {
      setSubmitting(true);
      await updateProduct(selected.productId, {
        productName: form.productName,
        description: form.description,
        unitPrice: form.unitPrice,
      });
      toast.success('Cập nhật sản phẩm thành công!');
      setShowEdit(false);
      load();
    } catch {
      toast.error('Cập nhật thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    try {
      setSubmitting(true);
      await deleteProduct(selected.productId);
      toast.success('Đã xóa sản phẩm');
      setShowDelete(false);
      load();
    } catch {
      toast.error('Xóa thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (p: Product) => {
    setSelected(p);
    setForm({ productCode: p.productCode, productName: p.productName, description: p.description || '', unitPrice: p.unitPrice, initialQuantity: p.quantityInStock });
    setShowEdit(true);
  };

  const openDelete = (p: Product) => {
    setSelected(p);
    setShowDelete(true);
  };

  const columns = [
    { key: 'productCode', header: 'Mã SP' },
    { key: 'productName', header: 'Tên sản phẩm' },
    { key: 'unitPrice', header: 'Đơn giá', render: (p: Product) => formatVND(p.unitPrice) },
    { key: 'quantityInStock', header: 'Tồn kho', render: (p: Product) => p.quantityInStock.toLocaleString('vi-VN') },
    { key: 'createdAt', header: 'Ngày tạo', render: (p: Product) => formatDate(p.createdAt) },
    {
      key: 'actions',
      header: 'Hành động',
      render: (p: Product) => (
        <div className="flex gap-2">
          <button onClick={() => openEdit(p)} className="p-2 text-primary rounded-full hover:bg-primary-container transition-colors">
            <Pencil size={15} />
          </button>
          <button onClick={() => openDelete(p)} className="p-2 text-error rounded-full hover:bg-error-container transition-colors">
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="flex-1 relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Tìm theo tên hoặc mã sản phẩm..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 border border-outline-variant rounded-xl text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
        </div>
        <button
          onClick={() => { setForm(emptyForm()); setShowCreate(true); }}
          className="flex items-center gap-2 px-5 py-2.5 bg-primary text-on-surface text-sm font-medium rounded-full hover:shadow-m3-1 transition-all"
        >
          <Plus size={16} /> Thêm sản phẩm
        </button>
      </div>

      <div className="bg-surface rounded-2xl shadow-m3-1 overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : (
          <DataTable
            columns={columns}
            data={filtered}
            keyField="productId"
            emptyText="Không có sản phẩm nào"
            emptyIcon={<Package size={48} />}
          />
        )}
      </div>

      {/* Create Modal */}
      <Modal open={showCreate} title="Thêm sản phẩm mới" onClose={() => setShowCreate(false)}>
        <ProductForm form={form} setForm={setForm} isCreate />
        <div className="flex justify-end gap-3 mt-5">
          <button onClick={() => setShowCreate(false)} className="m3-label-large px-5 py-2.5 text-on-surface-variant rounded-full hover:bg-surface-variant transition-colors">Hủy</button>
          <button onClick={handleCreate} disabled={submitting} className="m3-label-large px-5 py-2.5 bg-primary text-on-surface rounded-full hover:shadow-m3-1 disabled:opacity-60 transition-all">
            {submitting ? 'Đang lưu...' : 'Thêm sản phẩm'}
          </button>
        </div>
      </Modal>

      {/* Edit Modal */}
      <Modal open={showEdit} title="Chỉnh sửa sản phẩm" onClose={() => setShowEdit(false)}>
        <ProductForm form={form} setForm={setForm} isCreate={false} />
        <div className="flex justify-end gap-3 mt-5">
          <button onClick={() => setShowEdit(false)} className="m3-label-large px-5 py-2.5 text-on-surface-variant rounded-full hover:bg-surface-variant transition-colors">Hủy</button>
          <button onClick={handleEdit} disabled={submitting} className="m3-label-large px-5 py-2.5 bg-primary text-on-surface rounded-full hover:shadow-m3-1 disabled:opacity-60 transition-all">
            {submitting ? 'Đang lưu...' : 'Lưu thay đổi'}
          </button>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal open={showDelete} title="Xác nhận xóa" onClose={() => setShowDelete(false)} size="sm">
        <p className="m3-body-medium text-on-surface-variant mb-5">
          Bạn có chắc muốn xóa sản phẩm <strong>{selected?.productName}</strong>? Hành động này không thể hoàn tác.
        </p>
        <div className="flex justify-end gap-3">
          <button onClick={() => setShowDelete(false)} className="m3-label-large px-5 py-2.5 text-on-surface-variant rounded-full hover:bg-surface-variant transition-colors">Hủy</button>
          <button onClick={handleDelete} disabled={submitting} className="m3-label-large px-5 py-2.5 bg-error text-on-error rounded-full hover:shadow-m3-1 disabled:opacity-60 transition-all">
            {submitting ? 'Đang xóa...' : 'Xóa'}
          </button>
        </div>
      </Modal>
    </div>
  );
}

function ProductForm({
  form,
  setForm,
  isCreate,
}: {
  form: CreateProductRequest;
  setForm: (f: CreateProductRequest) => void;
  isCreate: boolean;
}) {
  const field = (label: string, key: keyof CreateProductRequest, type = 'text', required = false) => (
    <div className="mb-4">
      <label className="block m3-body-medium text-on-surface mb-1.5">
        {label} {required && <span className="text-error">*</span>}
      </label>
      <input
        type={type}
        value={String(form[key] ?? '')}
        onChange={(e) =>
          setForm({ ...form, [key]: type === 'number' ? Number(e.target.value) : e.target.value })
        }
        className="w-full px-4 py-2.5 border border-outline-variant rounded-xl text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
        disabled={key === 'productCode' && !isCreate}
      />
    </div>
  );

  return (
    <>
      {field('Mã sản phẩm', 'productCode', 'text', true)}
      {field('Tên sản phẩm', 'productName', 'text', true)}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
        <textarea
          value={form.description || ''}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          rows={2}
          className="w-full px-4 py-2.5 border border-outline-variant rounded-xl text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
        />
      </div>
      {field('Đơn giá (VND)', 'unitPrice', 'number', true)}
      {isCreate && field('Số lượng ban đầu', 'initialQuantity', 'number')}
    </>
  );
}
