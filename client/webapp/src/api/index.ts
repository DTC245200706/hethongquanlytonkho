import axios from 'axios';

const INVENTORY_BASE = import.meta.env.VITE_INVENTORY_API_URL || 'http://localhost:5001';
const ORDER_BASE = import.meta.env.VITE_ORDER_API_URL || 'http://localhost:5002';

export const inventoryApi = axios.create({
  baseURL: INVENTORY_BASE,
  headers: { 'Content-Type': 'application/json' },
});

export const orderApi = axios.create({
  baseURL: ORDER_BASE,
  headers: { 'Content-Type': 'application/json' },
});

inventoryApi.interceptors.response.use(
  (res) => res,
  (err) => {
    console.error('Inventory API error:', err);
    return Promise.reject(err);
  }
);

orderApi.interceptors.response.use(
  (res) => res,
  (err) => {
    console.error('Order API error:', err);
    return Promise.reject(err);
  }
);
