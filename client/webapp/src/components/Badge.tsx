import type { OrderStatus } from '../types/order';

interface BadgeProps {
  status: OrderStatus | string;
}

const statusConfig: Record<string, { label: string; className: string }> = {
  Accepted: { label: 'Đã duyệt', className: 'bg-green-100 text-green-800' },
  Rejected: { label: 'Từ chối', className: 'bg-red-100 text-red-800' },
  Pending: { label: 'Chờ duyệt', className: 'bg-yellow-100 text-yellow-800' },
  Cancelled: { label: 'Đã hủy', className: 'bg-gray-100 text-gray-700' },
  'Còn hàng': { label: 'Còn hàng', className: 'bg-green-100 text-green-800' },
  'Sắp hết': { label: 'Sắp hết', className: 'bg-yellow-100 text-yellow-800' },
  'Hết hàng': { label: 'Hết hàng', className: 'bg-red-100 text-red-800' },
};

export default function Badge({ status }: BadgeProps) {
  const config = statusConfig[status] || { label: status, className: 'bg-gray-100 text-gray-700' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.className}`}>
      {config.label}
    </span>
  );
}
