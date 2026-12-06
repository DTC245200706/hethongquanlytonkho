import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import Badge from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import { getOrder, getOrderItems } from '../api/orders';
import type { Order, OrderItem } from '../types/order';

const formatVND = (val: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);

const formatDate = (d: string) =>
  new Date(d).toLocaleString('vi-VN');

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    Promise.all([getOrder(id), getOrderItems(id)])
      .then(([o, i]) => { setOrder(o); setItems(i); })
      .catch(() => toast.error('Không thể tải chi tiết đơn hàng'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner />;
  if (!order) return <p className="text-center m3-body-medium text-on-surface-variant mt-10">Không tìm thấy đơn hàng</p>;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <button
        onClick={() => navigate('/orders')}
        className="flex items-center gap-2 m3-label-large text-primary hover:underline"
      >
        <ArrowLeft size={15} /> Quay lại
      </button>

      {order.status === 'Rejected' && (
        <div className="p-4 bg-error-container rounded-xl flex items-start gap-3 text-on-error-container">
          <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />
          <p className="text-sm font-medium">Đơn hàng bị từ chối do không đủ tồn kho</p>
        </div>
      )}

      {/* Order Info */}
      <div className="bg-surface rounded-2xl shadow-m3-1 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="m3-title-large text-on-surface">{order.orderCode}</h2>
          <Badge status={order.status} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <p className="m3-body-small text-on-surface-variant">Khách hàng</p>
            <p className="m3-body-medium text-on-surface">{order.customerName}</p>
          </div>
          <div>
            <p className="m3-body-small text-on-surface-variant">Email</p>
            <p className="m3-body-medium text-on-surface">{order.customerEmail}</p>
          </div>
          <div>
            <p className="m3-body-small text-on-surface-variant">Ngày tạo</p>
            <p className="m3-body-medium text-on-surface">{formatDate(order.createdAt)}</p>
          </div>
          <div>
            <p className="m3-body-small text-on-surface-variant">Cập nhật lần cuối</p>
            <p className="m3-body-medium text-on-surface">{formatDate(order.updatedAt)}</p>
          </div>
        </div>
      </div>

      {/* Items */}
      <div className="bg-surface rounded-2xl shadow-m3-1 overflow-hidden">
        <div className="px-6 py-4 border-b border-outline-variant/50">
          <h3 className="m3-title-medium text-on-surface">Danh sách sản phẩm</h3>
        </div>
        <table className="w-full">
          <thead className="bg-surface-variant/50">
            <tr>
              <th className="m3-label-large px-6 py-4 text-left text-on-surface-variant">Sản phẩm</th>
              <th className="m3-label-large px-4 py-4 text-right text-on-surface-variant">Đơn giá</th>
              <th className="m3-label-large px-4 py-4 text-right text-on-surface-variant">Số lượng</th>
              <th className="m3-label-large px-4 py-4 text-right text-on-surface-variant">Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.orderItemId} className="border-t border-outline-variant/30 hover:bg-surface-variant/30">
                <td className="m3-body-medium px-6 py-4 text-on-surface">{item.productName}</td>
                <td className="m3-body-medium px-4 py-4 text-right text-on-surface-variant">{formatVND(item.unitPrice)}</td>
                <td className="m3-body-medium px-4 py-4 text-right text-on-surface-variant">{item.quantity}</td>
                <td className="m3-body-medium px-4 py-4 text-right font-medium text-on-surface">{formatVND(item.subtotal)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-outline-variant/50 bg-surface-variant/50">
            <tr>
              <td colSpan={3} className="m3-title-small px-6 py-4 text-right text-on-surface-variant">Tổng cộng</td>
              <td className="m3-title-medium px-4 py-4 text-right text-primary">{formatVND(order.totalAmount)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
