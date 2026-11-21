export interface InventoryItem {
  productId: string;
  productCode: string;
  productName: string;
  quantityInStock: number;
  quantityReserved: number;
  availableQuantity: number;
  lastUpdatedAt: string;
}

export interface StockInRequest {
  quantity: number;
  note: string;
}

export interface AdjustStockRequest {
  newQuantity: number;
  note: string;
}
