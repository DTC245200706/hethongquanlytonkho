import type { OrderStatus } from '../types/order';

interface BadgeProps {
  status: OrderStatus | string;
}

const statusConfig: Record<string, { label: string; className: string }> = {
  Accepted: { label: 'Đã duyệt', className: 'bg-[#e8f5e9] text-[#2e7d32]' },
  Rejected: { label: 'Từ chối', className: 'bg-[#fce4ec] text-[#c62828]' },
  Pending: { label: 'Chờ duyệt', className: 'bg-[#fff3e0] text-[#e65100]' },
  Cancelled: { label: 'Đã hủy', className: 'bg-surface-variant text-on-surface-variant' },
  'Còn hàng': { label: 'Còn hàng', className: 'bg-[#e8f5e9] text-[#2e7d32]' },
  'Sắp hết': { label: 'Sắp hết', className: 'bg-[#fff3e0] text-[#e65100]' },
  'Hết hàng': { label: 'Hết hàng', className: 'bg-[#fce4ec] text-[#c62828]' },
};

export default function Badge({ status }: BadgeProps) {
  const config = statusConfig[status] || { label: status, className: 'bg-surface-variant text-on-surface-variant' };
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full m3-label-small ${config.className}`}>
      {config.label}
    </span>
  );
}
