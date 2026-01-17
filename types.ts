
export interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  description: string;
  image: string;
  stock: number;
  sku?: string;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface Order {
  id: string;
  items: CartItem[];
  total: number;
  date: string;
  timestamp: number;
  customerName: string;
  paymentMethod: 'dinheiro' | 'cartao' | 'pix';
}

export interface User {
  username: string;
  email: string;
  role: 'admin' | 'vendedor' | 'cliente';
}

export interface AppDataExport {
  products: Product[];
  orders: Order[];
  categories: string[];
  salesGoal: number;
  version: string;
  exportDate: number;
}

export type View = 'dashboard' | 'register' | 'cart' | 'pos';
