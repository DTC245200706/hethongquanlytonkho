import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, ArrowLeft, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import { getProducts } from '../api/inventory';
import { createOrder } from '../api/orders';
import type { Product } from '../types/product';

const formatVND = (val: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);

interface CartItem {
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  availableQuantity: number;
}

export default function CreateOrder() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [qty, setQty] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const getAvailableQuantity = (product: Product) => product.availableQuantity ?? product.quantityInStock;

  useEffect(() => {
    getProducts()
      .then(setProducts)
      .catch(() => toast.error('Không thể tải danh sách sản phẩm'))
      .finally(() => setLoading(false));
  }, []);

  const selectedProductObj = products.find((p) => p.productId === selectedProduct);

  const addToCart = () => {
    if (!selectedProductObj) { toast.error('Vui lòng chọn sản phẩm'); return; }
    const availableQuantity = getAvailableQuantity(selectedProductObj);
    if (!Number.isInteger(qty) || qty < 1) { toast.error('Số lượng phải là số nguyên từ 1 trở lên'); return; }
    const existing = cart.find((item) => item.productId === selectedProductObj.productId);
    const requestedQuantity = qty + (existing?.quantity ?? 0);
    if (requestedQuantity > availableQuantity) {
      toast.error(`Chỉ còn ${availableQuantity} sản phẩm có thể bán`);
      return;
    }
    if (existing) {
      setCart(cart.map((item) => item.productId === selectedProductObj.productId
        ? { ...item, quantity: requestedQuantity }
        : item));
    } else {
      setCart([...cart, {
        productId: selectedProductObj.productId,
        productName: selectedProductObj.productName,
        unitPrice: selectedProductObj.unitPrice,
        quantity: qty,
        availableQuantity,
      }]);
    }
    setSelectedProduct('');
    setQty(1);
  };

  const removeFromCart = (idx: number) => {
    setCart(cart.filter((_, i) => i !== idx));
  };

  const total = cart.reduce((s, c) => s + c.unitPrice * c.quantity, 0);

  const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleSubmit = async () => {
    if (!customerName.trim()) { toast.error('Vui lòng nhập tên khách hàng'); return; }
    if (!validateEmail(customerEmail)) { toast.error('Email không hợp lệ'); return; }
    if (cart.length === 0) { toast.error('Vui lòng thêm ít nhất 1 sản phẩm'); return; }
    if (cart.some((item) => !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > item.availableQuantity)) {
      toast.error('Vui lòng kiểm tra số lượng sản phẩm trong giỏ hàng');
      return;
    }

    try {
      setSubmitting(true);
      const order = await createOrder({
        customerName,
        customerEmail,
        items: cart.map((c) => ({
          productId: c.productId,
          productName: c.productName,
          unitPrice: c.unitPrice,
          quantity: c.quantity,
        })),
      });

      if (order.status === 'Accepted') {
        toast.success('Đơn hàng đã được tạo thành công!');
        navigate(`/orders/${order.orderId}`);
      } else if (order.status === 'Rejected') {
        toast.error('Đơn hàng bị từ chối: không đủ tồn kho');
        // Stay on page but navigate to show detail
        navigate(`/orders/${order.orderId}`);
      } else {
        toast.success(`Đơn hàng đã tạo với trạng thái: ${order.status}`);
        navigate(`/orders/${order.orderId}`);
      }
    } catch {
      toast.error('Tạo đơn hàng thất bại. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <button
        onClick={() => navigate('/orders')}
        className="flex items-center gap-2 m3-label-large text-primary hover:underline"
      >
        <ArrowLeft size={15} /> Quay lại danh sách đơn hàng
      </button>

      {/* Customer Info */}
      <div className="bg-surface rounded-2xl shadow-m3-1 p-6">
        <h2 className="m3-title-medium text-on-surface mb-4">Thông tin khách hàng</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block m3-body-medium text-on-surface mb-1.5">
              Tên khách hàng <span className="text-error">*</span>
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Nguyễn Văn A"
              className="w-full px-4 py-2.5 border border-outline-variant rounded-xl text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            />
          </div>
          <div>
            <label className="block m3-body-medium text-on-surface mb-1.5">
              Email <span className="text-error">*</span>
            </label>
            <input
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="example@email.com"
              className="w-full px-4 py-2.5 border border-outline-variant rounded-xl text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            />
          </div>
        </div>
      </div>

      {/* Cart */}
      <div className="bg-surface rounded-2xl shadow-m3-1 p-6">
        <h2 className="m3-title-medium text-on-surface mb-4">Giỏ hàng</h2>

        {/* Add Product */}
        <div className="flex gap-3 mb-5 flex-col sm:flex-row">
          <select
            value={selectedProduct}
            onChange={(e) => { setSelectedProduct(e.target.value); setQty(1); }}
            className="flex-1 px-4 py-2.5 border border-outline-variant rounded-xl text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          >
            <option value="">Chọn sản phẩm...</option>
            {products.map((p) => (
              <option key={p.productId} value={p.productId} disabled={getAvailableQuantity(p) < 1}>
                {p.productName} · {p.productCode} · {formatVND(p.unitPrice)} · Có thể bán: {getAvailableQuantity(p)}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            max={selectedProductObj?.quantityInStock || 9999}
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
            className="w-24 px-4 py-2.5 border border-outline-variant rounded-xl text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
          <button
            onClick={addToCart}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-on-surface text-sm font-medium rounded-full hover:shadow-m3-1 transition-all whitespace-nowrap"
          >
            <Plus size={15} /> Thêm vào đơn
          </button>
        </div>

        {/* Cart Table */}
        {cart.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-on-surface-variant">
            <ShoppingBag size={40} className="opacity-30 mb-2" />
            <p className="text-sm">Chưa có sản phẩm trong đơn hàng</p>
          </div>
        ) : (
          <>
            <table className="w-full text-sm mb-4">
              <thead>
                <tr className="border-b border-outline-variant/50 bg-surface-variant/50">
                  <th className="m3-label-large px-3 py-3 text-left text-on-surface-variant">Sản phẩm</th>
                  <th className="m3-label-large px-3 py-3 text-right text-on-surface-variant">Đơn giá</th>
                  <th className="m3-label-large px-3 py-3 text-right text-on-surface-variant">Số lượng</th>
                  <th className="m3-label-large px-3 py-3 text-right text-on-surface-variant">Thành tiền</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {cart.map((item, idx) => (
                  <tr key={item.productId} className="border-b border-outline-variant/30">
                    <td className="m3-body-medium px-3 py-3 text-on-surface">{item.productName}</td>
                    <td className="m3-body-medium px-3 py-3 text-right text-on-surface-variant">{formatVND(item.unitPrice)}</td>
                    <td className="px-3 py-2 text-right">
                      <input
                        type="number"
                        min={1}
                        max={item.availableQuantity}
                        value={item.quantity}
                        onChange={(e) => {
                          const quantity = Number(e.target.value);
                          setCart(cart.map((cartItem, cartIndex) => cartIndex === idx
                            ? { ...cartItem, quantity }
                            : cartItem));
                        }}
                        className="w-16 px-2 py-1.5 border border-outline-variant rounded-lg text-sm text-right bg-surface focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary"
                      />
                    </td>
                    <td className="m3-body-medium px-3 py-3 text-right text-on-surface">
                      {formatVND(item.unitPrice * item.quantity)}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <button onClick={() => removeFromCart(idx)} className="p-1.5 text-error rounded-full hover:bg-error-container transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-outline-variant/50">
                  <td colSpan={3} className="m3-title-small px-3 py-4 text-right text-on-surface-variant">Tổng cộng</td>
                  <td className="m3-title-medium px-3 py-4 text-right text-primary">{formatVND(total)}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </>
        )}

        <div className="flex justify-end mt-2">
          <button
            onClick={handleSubmit}
            disabled={submitting || cart.length === 0}
            className="flex items-center gap-2 px-6 py-3 bg-primary text-on-surface text-sm font-medium rounded-full hover:shadow-m3-1 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {submitting ? 'Đang xử lý...' : '🛒 Đặt hàng'}
          </button>
        </div>
      </div>
    </div>
  );
}
