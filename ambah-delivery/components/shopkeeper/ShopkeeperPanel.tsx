"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BellRing,
  CheckCircle2,
  ImagePlus,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Package,
  PackageCheck,
  PlusCircle,
  RefreshCw,
  Store,
  UserCheck,
} from "lucide-react";
import type { Order, Product, Rider, Shop } from "@/lib/types";

export function ShopkeeperPanel() {
  const [shops, setShops] = useState<Shop[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [riders, setRiders] = useState<Rider[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedShopId, setSelectedShopId] = useState<string>("all");
  const [activeTab, setActiveTab] = useState<"orders" | "catalog">("orders");
  const [loading, setLoading] = useState(true);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  // Add Product form state
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [prodShopId, setProdShopId] = useState("shop-grocery-1");
  const [prodName, setProdName] = useState("");
  const [prodUnit, setProdUnit] = useState("1 kg");
  const [prodPrice, setProdPrice] = useState("");
  const [prodMrp, setProdMrp] = useState("");
  const [prodCategory, setProdCategory] = useState("Daily Needs");
  const [prodImage, setProdImage] = useState("");
  const [uploadingImg, setUploadingImg] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productNotice, setProductNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [sRes, pRes, rRes, oRes] = await Promise.all([
        fetch("/api/shops"),
        fetch(
          selectedShopId === "all"
            ? "/api/products"
            : `/api/products?shopId=${selectedShopId}`
        ),
        fetch("/api/riders"),
        fetch(
          selectedShopId === "all"
            ? "/api/orders"
            : `/api/orders?shopId=${selectedShopId}`
        ),
      ]);
      const sJson = await sRes.json();
      const pJson = await pRes.json();
      const rJson = await rRes.json();
      const oJson = await oRes.json();
      setShops(sJson.shops || []);
      setProducts(pJson.products || []);
      setRiders(rJson.riders || []);
      setOrders(oJson.orders || []);
    } catch (err) {
      console.error("Failed to load shopkeeper panel", err);
    } finally {
      setLoading(false);
    }
  }, [selectedShopId]);

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 6000);
    return () => clearInterval(timer);
  }, [loadData]);

  const patchOrder = async (orderId: string, body: Record<string, unknown>) => {
    setBusyOrderId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (json.order) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? json.order : o))
        );
      }
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ dataUri: reader.result }),
        });
        const json = await res.json();
        if (json.url) setProdImage(json.url);
      } finally {
        setUploadingImg(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim() || !prodPrice) return;
    setSavingProduct(true);
    try {
      const targetShop =
        selectedShopId !== "all" ? selectedShopId : prodShopId;
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopId: targetShop,
          name: prodName,
          unit: prodUnit,
          price: Number(prodPrice),
          mrp: prodMrp ? Number(prodMrp) : undefined,
          category: prodCategory,
          image: prodImage || undefined,
        }),
      });
      const json = await res.json();
      if (res.ok && json.product) {
        setProducts((prev) => [json.product, ...prev]);
        setProdName("");
        setProdPrice("");
        setProdMrp("");
        setProdImage("");
        setProductNotice("Item added to your shop catalog!");
        setActiveTab("catalog");
        setTimeout(() => setProductNotice(null), 3500);
      }
    } finally {
      setSavingProduct(false);
    }
  };

  const shopNameById = useMemo(() => {
    const map: Record<string, string> = {};
    shops.forEach((s) => {
      map[s.id] = s.name;
    });
    return map;
  }, [shops]);

  const pendingCount = orders.filter((o) => o.status === "Pending").length;

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-950 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-slate-900 dark:text-white text-base sm:text-lg">
              Shopkeeper Dashboard
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage orders, assign Ambah riders &amp; add visual shop items
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedShopId}
            onChange={(e) => setSelectedShopId(e.target.value)}
            className="text-xs font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
          >
            <option value="all">All Ambah Shops</option>
            {shops.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowAddProduct((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl transition shadow-xs"
          >
            <PlusCircle className="w-3.5 h-3.5" /> Add New Item
          </button>

          <button
            type="button"
            onClick={loadData}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sub-tabs: Orders vs Visual Shop Catalog */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("orders")}
          className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
            activeTab === "orders"
              ? "bg-slate-900 dark:bg-emerald-600 text-white shadow-sm"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          Orders ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("catalog")}
          className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
            activeTab === "catalog"
              ? "bg-slate-900 dark:bg-emerald-600 text-white shadow-sm"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          Shop Items ({products.length})
        </button>
      </div>

      {/* New Order Alert Banner */}
      {pendingCount > 0 && activeTab === "orders" && (
        <div className="bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 rounded-2xl p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-200">
            <BellRing className="w-5 h-5 text-amber-600 dark:text-amber-400 animate-bounce shrink-0" />
            <div className="text-xs sm:text-sm font-bold">
              {pendingCount} New Order{pendingCount > 1 ? "s" : ""} Waiting for
              Acceptance!
            </div>
          </div>
          <span className="text-[11px] font-bold bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200 px-2.5 py-1 rounded-full">
            App + WhatsApp Alert
          </span>
        </div>
      )}

      {/* Add Product Drawer */}
      {showAddProduct && (
        <form
          onSubmit={handleCreateProduct}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200 dark:border-emerald-800 p-4 space-y-3.5 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-sm text-slate-900 dark:text-white">
                Add New Item to Shop Catalog
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Upload a photo (Cloudinary) or save directly to generate a clean
                product card.
              </p>
            </div>
            {productNotice && (
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 px-3 py-1 rounded-full">
                {productNotice}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {selectedShopId === "all" && (
              <select
                value={prodShopId}
                onChange={(e) => setProdShopId(e.target.value)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
              >
                {shops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              required
              placeholder="Item Name (e.g. Fresh Bhindi)"
              value={prodName}
              onChange={(e) => setProdName(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Unit (e.g. 500 g, 1 kg, 1 L)"
              value={prodUnit}
              onChange={(e) => setProdUnit(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
            />
            <input
              type="number"
              required
              placeholder="Selling Price (₹)"
              value={prodPrice}
              onChange={(e) => setProdPrice(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
            />
            <input
              type="number"
              placeholder="MRP (₹ optional)"
              value={prodMrp}
              onChange={(e) => setProdMrp(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Category (e.g. Daily Veg, Dairy)"
              value={prodCategory}
              onChange={(e) => setProdCategory(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
              <ImagePlus className="w-4 h-4 text-emerald-600" />
              {uploadingImg ? "Uploading..." : "Upload Item Photo"}
              <input
                type="file"
                accept="image/*"
                onChange={handleImageFile}
                className="hidden"
              />
            </label>

            {prodImage && (
              <img
                src={prodImage}
                alt="Preview"
                className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
              />
            )}

            <button
              type="submit"
              disabled={savingProduct}
              className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold px-5 py-2 rounded-xl transition"
            >
              {savingProduct ? "Saving..." : "Save Item to Shop"}
            </button>
          </div>
        </form>
      )}

      {/* TAB 1: ORDERS */}
      {activeTab === "orders" && (
        <>
          {loading ? (
            <div className="h-40 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ) : orders.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
              No orders found for this selection.
            </div>
          ) : (
            <div className="space-y-3.5">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-900 dark:bg-slate-700 text-white">
                          {order.orderNumber}
                        </span>
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                            order.status === "Pending"
                              ? "bg-amber-100 text-amber-800"
                              : order.status === "Accepted"
                              ? "bg-blue-100 text-blue-800"
                              : order.status === "Out for Delivery"
                              ? "bg-purple-100 text-purple-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {order.status}
                        </span>
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          {order.shopName}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white mt-1.5">
                        {order.customerName} • {order.customerPhone}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        {order.location.address} ({order.location.landmark})
                        {order.location.lat && order.location.lng && (
                          <a
                            href={`https://maps.google.com/?q=${order.location.lat},${order.location.lng}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-700 dark:text-emerald-400 font-semibold underline ml-1"
                          >
                            GPS Pin
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-lg font-extrabold text-slate-900 dark:text-white">
                        ₹{order.total}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Incl. ₹{order.platformFee ?? 5} platform fee
                      </div>
                      <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                        {order.paymentMode}
                      </div>
                      {order.paymentMode === "WhatsApp QR" && (
                        <button
                          type="button"
                          disabled={busyOrderId === order.id}
                          onClick={() =>
                            patchOrder(order.id, {
                              paymentVerified: !order.paymentVerified,
                            })
                          }
                          className={`mt-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                            order.paymentVerified
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          {order.paymentVerified
                            ? "QR Payment Verified ✓"
                            : "Verify QR Payment"}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Items */}
                  <div className="bg-slate-50 dark:bg-slate-800/70 rounded-xl p-3 text-xs space-y-1">
                    {order.items.map((item) => (
                      <div key={item.productId} className="flex justify-between">
                        <span className="text-slate-700 dark:text-slate-300">
                          {item.name} ({item.unit}) × {item.quantity}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          ₹{item.price * item.quantity}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {order.status === "Pending" && (
                        <button
                          type="button"
                          disabled={busyOrderId === order.id}
                          onClick={() =>
                            patchOrder(order.id, { status: "Accepted" })
                          }
                          className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl"
                        >
                          <CheckCircle2 className="w-4 h-4" /> Accept Order
                        </button>
                      )}

                      {order.status !== "Pending" &&
                        order.status !== "Delivered" && (
                          <button
                            type="button"
                            disabled={busyOrderId === order.id}
                            onClick={() =>
                              patchOrder(order.id, { packed: !order.packed })
                            }
                            className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl border ${
                              order.packed
                                ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                            }`}
                          >
                            <PackageCheck className="w-4 h-4" />
                            {order.packed ? "Items Packed ✓" : "Mark Packed"}
                          </button>
                        )}

                      {order.status !== "Delivered" && (
                        <div className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 rounded-xl px-2.5 py-1.5">
                          <UserCheck className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                          <select
                            value={order.riderId || ""}
                            disabled={busyOrderId === order.id}
                            onChange={(e) =>
                              patchOrder(order.id, { riderId: e.target.value })
                            }
                            className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none"
                          >
                            <option value="">Assign Delivery Boy...</option>
                            {riders.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.name} ({r.area})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    <a
                      href={`https://wa.me/${order.customerPhone}?text=${encodeURIComponent(
                        `Namaste ${order.customerName}, your order ${order.orderNumber} from ${order.shopName} is currently: ${order.status}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Customer
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* TAB 2: VISUAL SHOP CATALOG */}
      {activeTab === "catalog" && (
        <div className="space-y-3">
          {products.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
              No items found. Click &ldquo;Add New Item&rdquo; above to add
              products.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 flex gap-3 shadow-sm"
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-20 h-20 rounded-xl object-cover shrink-0 border border-slate-100 dark:border-slate-800"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 truncate">
                        {product.category}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                        In Stock
                      </span>
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white leading-snug mt-0.5">
                      {product.name}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {product.unit} • {shopNameById[product.shopId] || "Shop"}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                        ₹{product.price}
                      </span>
                      {product.mrp && (
                        <span className="text-xs text-slate-400 line-through">
                          ₹{product.mrp}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
