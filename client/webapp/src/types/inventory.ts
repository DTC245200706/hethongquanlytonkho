export interface InventoryItem {
  productId: string;
  productCode: string;
  productName: string;
  quantityInStock: number;
  quantityReserved: number;
  availableQuantity: number;
  lastUpdatedAt: string;
}

export type StockTransactionKind = 'StockIn' | 'Reserve' | 'Release' | 'Deduct' | 'Adjust';

export interface StockTransaction {
  transactionId: string;
  productId: string;
  transactionType: StockTransactionKind | number;
  quantity: number;
  referenceId?: string | null;
  note?: string | null;
  createdAt: string;
}

export interface StockInRequest {
  quantity: number;
  note: string;
}

export interface AdjustStockRequest {
  newQuantity: number;
  note: string;
}
