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
  if (!order) return <p className="text-center text-gray-500 mt-10">Không tìm thấy đơn hàng</p>;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <button
        onClick={() => navigate('/orders')}
        className="flex items-center gap-2 text-sm text-indigo-600 hover:underline"
      >
        <ArrowLeft size={15} /> Quay lại
      </button>

      {order.status === 'Rejected' && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3 text-red-700">
          <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />
          <p className="text-sm font-medium">Đơn hàng bị từ chối do không đủ tồn kho</p>
        </div>
      )}

      {/* Order Info */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">{order.orderCode}</h2>
          <Badge status={order.status} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-gray-500">Khách hàng</p>
            <p className="font-medium text-gray-800">{order.customerName}</p>
          </div>
          <div>
            <p className="text-gray-500">Email</p>
            <p className="font-medium text-gray-800">{order.customerEmail}</p>
          </div>
          <div>
            <p className="text-gray-500">Ngày tạo</p>
            <p className="font-medium text-gray-800">{formatDate(order.createdAt)}</p>
          </div>
          <div>
            <p className="text-gray-500">Cập nhật lần cuối</p>
            <p className="font-medium text-gray-800">{formatDate(order.updatedAt)}</p>
          </div>
        </div>
      </div>

      {/* Items */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-700">Danh sách sản phẩm</h3>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left font-medium text-gray-600">Sản phẩm</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Đơn giá</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Số lượng</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.orderItemId} className="border-t border-gray-50 hover:bg-gray-50">
                <td className="px-6 py-3 text-gray-800">{item.productName}</td>
                <td className="px-4 py-3 text-right text-gray-600">{formatVND(item.unitPrice)}</td>
                <td className="px-4 py-3 text-right text-gray-600">{item.quantity}</td>
                <td className="px-4 py-3 text-right font-medium text-gray-800">{formatVND(item.subtotal)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-gray-100 bg-gray-50">
            <tr>
              <td colSpan={3} className="px-6 py-3 text-right font-semibold text-gray-700">Tổng cộng</td>
              <td className="px-4 py-3 text-right font-bold text-indigo-700 text-base">{formatVND(order.totalAmount)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
