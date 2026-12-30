import fs from "fs";
import path from "path";
import { connectToMongo } from "./mongodb";
import { OrderModel, ProductModel, RiderModel, ShopModel } from "./models";
import {
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_RIDERS,
  SEED_SHOPS,
} from "./seed";
import type { Order, Product, Rider, Shop } from "./types";

interface LocalDb {
  shops: Shop[];
  products: Product[];
  riders: Rider[];
  orders: Order[];
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "ambah-db.json");

let memoryDb: LocalDb | null = null;

function readLocalDb(): LocalDb {
  if (memoryDb) return memoryDb;

  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf-8");
      const parsed = JSON.parse(raw) as LocalDb;
      memoryDb = parsed;
      return parsed;
    }
  } catch {
    // Read-only filesystem fallback (e.g. serverless)
  }

  const initial: LocalDb = {
    shops: [...SEED_SHOPS],
    products: [...SEED_PRODUCTS],
    riders: [...SEED_RIDERS],
    orders: [...SEED_ORDERS],
  };

  writeLocalDb(initial);
  return initial;
}

function writeLocalDb(db: LocalDb): void {
  memoryDb = db;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch {
    // Ignore write errors in read-only environments
  }
}

async function ensureMongoSeeded(): Promise<void> {
  const shopCount = await ShopModel.countDocuments();
  if (shopCount === 0) {
    await ShopModel.insertMany(SEED_SHOPS);
    await ProductModel.insertMany(SEED_PRODUCTS);
    await RiderModel.insertMany(SEED_RIDERS);
    await OrderModel.insertMany(SEED_ORDERS);
  }
}

export async function getShops(): Promise<Shop[]> {
  const conn = await connectToMongo();
  if (conn) {
    await ensureMongoSeeded();
    return ShopModel.find().lean<Shop[]>();
  }
  return readLocalDb().shops;
}

export async function getShopById(id: string): Promise<Shop | null> {
  const conn = await connectToMongo();
  if (conn) {
    await ensureMongoSeeded();
    return ShopModel.findOne({ id }).lean<Shop | null>();
  }
  return readLocalDb().shops.find((s) => s.id === id) ?? null;
}

export async function updateShop(
  id: string,
  patch: Partial<Shop>
): Promise<Shop | null> {
  const conn = await connectToMongo();
  if (conn) {
    await ensureMongoSeeded();
    return ShopModel.findOneAndUpdate({ id }, patch, {
      new: true,
    }).lean<Shop | null>();
  }
  const db = readLocalDb();
  const idx = db.shops.findIndex((s) => s.id === id);
  if (idx === -1) return null;
  db.shops[idx] = { ...db.shops[idx], ...patch };
  writeLocalDb(db);
  return db.shops[idx];
}

export async function getProducts(shopId?: string): Promise<Product[]> {
  const conn = await connectToMongo();
  if (conn) {
    await ensureMongoSeeded();
    const filter = shopId ? { shopId } : {};
    return ProductModel.find(filter).lean<Product[]>();
  }
  const products = readLocalDb().products;
  return shopId ? products.filter((p) => p.shopId === shopId) : products;
}

export async function createProduct(product: Product): Promise<Product> {
  const conn = await connectToMongo();
  if (conn) {
    await ensureMongoSeeded();
    const created = await ProductModel.create(product);
    return created.toObject();
  }
  const db = readLocalDb();
  db.products.unshift(product);
  writeLocalDb(db);
  return product;
}

export async function getRiders(): Promise<Rider[]> {
  const conn = await connectToMongo();
  if (conn) {
    await ensureMongoSeeded();
    return RiderModel.find().lean<Rider[]>();
  }
  return readLocalDb().riders;
}

export async function getOrders(filters?: {
  shopId?: string;
  riderId?: string;
  customerPhone?: string;
}): Promise<Order[]> {
  const conn = await connectToMongo();
  if (conn) {
    await ensureMongoSeeded();
    const query: Record<string, string> = {};
    if (filters?.shopId) query.shopId = filters.shopId;
    if (filters?.riderId) query.riderId = filters.riderId;
    if (filters?.customerPhone) query.customerPhone = filters.customerPhone;
    return OrderModel.find(query).sort({ createdAt: -1 }).lean<Order[]>();
  }

  let orders = [...readLocalDb().orders];
  if (filters?.shopId) {
    orders = orders.filter((o) => o.shopId === filters.shopId);
  }
  if (filters?.riderId) {
    orders = orders.filter((o) => o.riderId === filters.riderId);
  }
  if (filters?.customerPhone) {
    orders = orders.filter((o) => o.customerPhone === filters.customerPhone);
  }
  return orders.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function createOrder(order: Order): Promise<Order> {
  const conn = await connectToMongo();
  if (conn) {
    await ensureMongoSeeded();
    const created = await OrderModel.create(order);
    return created.toObject();
  }
  const db = readLocalDb();
  db.orders.unshift(order);
  writeLocalDb(db);
  return order;
}

export async function updateOrder(
  id: string,
  patch: Partial<Order>
): Promise<Order | null> {
  const updatedAt = new Date().toISOString();
  const conn = await connectToMongo();
  if (conn) {
    await ensureMongoSeeded();
    return OrderModel.findOneAndUpdate(
      { id },
      { ...patch, updatedAt },
      { new: true }
    ).lean<Order | null>();
  }
  const db = readLocalDb();
  const idx = db.orders.findIndex((o) => o.id === id);
  if (idx === -1) return null;
  db.orders[idx] = { ...db.orders[idx], ...patch, updatedAt };
  writeLocalDb(db);
  return db.orders[idx];
}
