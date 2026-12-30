import mongoose, { Schema, Model } from "mongoose";
import type { Order, Product, Rider, Shop } from "./types";

const ShopSchema = new Schema<Shop>(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    ownerName: { type: String },
    category: { type: String, required: true },
    tagline: { type: String, required: true },
    minOrderForFreeDelivery: { type: Number, required: true },
    deliveryFee: { type: Number, required: true },
    etaMinutes: { type: String, required: true },
    area: { type: String, required: true },
    phone: { type: String, required: true },
    upiId: { type: String, required: true },
    rating: { type: Number, default: 4.5 },
    isOpen: { type: Boolean, default: true },
    accentColor: { type: String, default: "#16a34a" },
    image: { type: String, required: true },
  },
  { timestamps: true }
);

const ProductSchema = new Schema<Product>(
  {
    id: { type: String, required: true, unique: true },
    shopId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    unit: { type: String, required: true },
    price: { type: Number, required: true },
    mrp: { type: Number },
    category: { type: String, required: true },
    inStock: { type: Boolean, default: true },
    image: { type: String, required: true },
  },
  { timestamps: true }
);

const RiderSchema = new Schema<Rider>(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    area: { type: String, required: true },
    vehicle: { type: String, required: true },
    available: { type: Boolean, default: true },
    avatar: { type: String },
  },
  { timestamps: true }
);

const OrderSchema = new Schema<Order>(
  {
    id: { type: String, required: true, unique: true },
    orderNumber: { type: String, required: true },
    shopId: { type: String, required: true, index: true },
    shopName: { type: String, required: true },
    customerName: { type: String, required: true },
    customerPhone: { type: String, required: true, index: true },
    altPhone: { type: String },
    location: {
      address: { type: String, required: true },
      landmark: { type: String, required: true },
      pincode: { type: String },
      lat: { type: Number },
      lng: { type: Number },
    },
    items: [
      {
        productId: String,
        name: String,
        unit: String,
        price: Number,
        quantity: Number,
      },
    ],
    subtotal: { type: Number, required: true },
    deliveryFee: { type: Number, required: true },
    platformFee: { type: Number, default: 5 },
    total: { type: Number, required: true },
    paymentMode: { type: String, enum: ["COD", "WhatsApp QR"], required: true },
    paymentVerified: { type: Boolean, default: false },
    upiLink: { type: String },
    status: {
      type: String,
      enum: ["Pending", "Accepted", "Out for Delivery", "Delivered"],
      default: "Pending",
    },
    packed: { type: Boolean, default: false },
    riderId: { type: String },
    riderName: { type: String },
    riderPhone: { type: String },
    riderLiveNote: { type: String },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { timestamps: false }
);

export const ShopModel: Model<Shop> =
  mongoose.models.Shop || mongoose.model<Shop>("Shop", ShopSchema);

export const ProductModel: Model<Product> =
  mongoose.models.Product || mongoose.model<Product>("Product", ProductSchema);

export const RiderModel: Model<Rider> =
  mongoose.models.Rider || mongoose.model<Rider>("Rider", RiderSchema);

export const OrderModel: Model<Order> =
  mongoose.models.Order || mongoose.model<Order>("Order", OrderSchema);
