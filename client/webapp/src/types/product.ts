export interface Product {
  productId: string;
  productCode: string;
  productName: string;
  description?: string;
  unitPrice: number;
  quantityInStock: number;
  quantityReserved?: number;
  availableQuantity?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductRequest {
  productCode: string;
  productName: string;
  description?: string;
  unitPrice: number;
  initialQuantity: number;
}

export interface UpdateProductRequest {
  productName: string;
  description?: string;
  unitPrice: number;
}
