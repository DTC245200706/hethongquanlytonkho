import { inventoryApi } from './index';
import type { Product, CreateProductRequest, UpdateProductRequest } from '../types/product';
import type { InventoryItem, StockInRequest, AdjustStockRequest, StockTransaction } from '../types/inventory';

// Products
export const getProducts = async (): Promise<Product[]> => {
  const res = await inventoryApi.get<Product[]>('/products');
  return res.data;
};

export const getProduct = async (id: string): Promise<Product> => {
  const res = await inventoryApi.get<Product>(`/products/${id}`);
  return res.data;
};

export const createProduct = async (data: CreateProductRequest): Promise<Product> => {
  const res = await inventoryApi.post<Product>('/products', data);
  return res.data;
};

export const updateProduct = async (id: string, data: UpdateProductRequest): Promise<Product> => {
  const res = await inventoryApi.put<Product>(`/products/${id}`, data);
  return res.data;
};

export const deleteProduct = async (id: string): Promise<void> => {
  await inventoryApi.delete(`/products/${id}`);
};

// Inventory
export const getInventory = async (): Promise<InventoryItem[]> => {
  const res = await inventoryApi.get<InventoryItem[]>('/inventory');
  return res.data;
};

export const getStockTransactions = async (): Promise<StockTransaction[]> => {
  const res = await inventoryApi.get<StockTransaction[]>('/api/transactions');
  return res.data;
};

export const getInventoryByProduct = async (productId: string): Promise<InventoryItem> => {
  const res = await inventoryApi.get<InventoryItem>(`/inventory/${productId}`);
  return res.data;
};

export const stockIn = async (productId: string, data: StockInRequest): Promise<void> => {
  await inventoryApi.post(`/inventory/${productId}/stock-in`, data);
};

export const adjustStock = async (productId: string, data: AdjustStockRequest): Promise<void> => {
  await inventoryApi.put(`/inventory/${productId}/adjust`, data);
};
