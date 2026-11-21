export type OrderStatus = 'Pending' | 'Accepted' | 'Rejected' | 'Cancelled';

export interface Order {
  orderId: string;
  orderCode: string;
  customerName: string;
  customerEmail: string;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  items?: OrderItem[];
}

export interface OrderItem {
  orderItemId: string;
  orderId: string;
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface CreateOrderRequest {
  customerName: string;
  customerEmail: string;
  items: { productId: string; productName: string; unitPrice: number; quantity: number }[];
}
