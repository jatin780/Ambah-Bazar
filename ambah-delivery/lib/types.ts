export type ShopCategory = "Grocery" | "Vegetables" | "Dairy" | "Essentials";

export type OrderStatus =
  | "Pending"
  | "Accepted"
  | "Out for Delivery"
  | "Delivered";

export type PaymentMode = "COD" | "WhatsApp QR";

export interface Shop {
  id: string;
  name: string;
  ownerName?: string;
  category: ShopCategory;
  tagline: string;
  minOrderForFreeDelivery: number;
  deliveryFee: number;
  etaMinutes: string;
  area: string;
  phone: string;
  upiId: string;
  rating: number;
  isOpen: boolean;
  accentColor: string;
  image: string;
}

export interface Product {
  id: string;
  shopId: string;
  name: string;
  unit: string;
  price: number;
  mrp?: number;
  category: string;
  inStock: boolean;
  image: string;
}

export interface Rider {
  id: string;
  name: string;
  phone: string;
  area: string;
  vehicle: string;
  available: boolean;
  avatar?: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  unit: string;
  price: number;
  quantity: number;
}

export interface CustomerLocation {
  address: string;
  landmark: string;
  pincode?: string;
  lat?: number;
  lng?: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  shopId: string;
  shopName: string;
  customerName: string;
  customerPhone: string;
  altPhone?: string;
  location: CustomerLocation;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  platformFee: number;
  total: number;
  paymentMode: PaymentMode;
  paymentVerified: boolean;
  upiLink?: string;
  status: OrderStatus;
  packed: boolean;
  riderId?: string;
  riderName?: string;
  riderPhone?: string;
  riderLiveNote?: string;
  createdAt: string;
  updatedAt: string;
}
