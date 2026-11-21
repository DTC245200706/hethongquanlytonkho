import { orderApi } from './index';
import type { Order, OrderItem, CreateOrderRequest } from '../types/order';

export const getOrders = async (): Promise<Order[]> => {
  const res = await orderApi.get<Order[]>('/orders');
  return res.data;
};

export const getOrder = async (id: string): Promise<Order> => {
  const res = await orderApi.get<Order>(`/orders/${id}`);
  return res.data;
};

export const getOrderItems = async (id: string): Promise<OrderItem[]> => {
  const res = await orderApi.get<OrderItem[]>(`/orders/${id}/items`);
  return res.data;
};

export const createOrder = async (data: CreateOrderRequest): Promise<Order> => {
  const res = await orderApi.post<Order>('/orders', data);
  return res.data;
};
