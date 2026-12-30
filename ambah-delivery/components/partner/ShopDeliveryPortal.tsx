"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BellRing,
  Bike,
  Camera,
  CheckCircle2,
  ImagePlus,
  KeyRound,
  LayoutGrid,
  LogOut,
  MapPin,
  MessageCircle,
  Navigation,
  Package,
  PackageCheck,
  Phone,
  PlusCircle,
  RefreshCw,
  Store,
  Truck,
  UserCheck,
} from "lucide-react";
import type { Order, Product, Rider, Shop } from "@/lib/types";

const DEMO_PARTNER_PIN = "1234";

export function ShopDeliveryPortal() {
  // Separate Partner Login State
  const [partnerLoggedIn, setPartnerLoggedIn] = useState(false);
  const [partnerIdInput, setPartnerIdInput] = useState("9876543211");
  const [partnerPinInput, setPartnerPinInput] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [partnerLabel, setPartnerLabel] = useState("Ambah Shop & Delivery");
  const [partnerAvatar, setPartnerAvatar] = useState("");
  const [riderAvatars, setRiderAvatars] = useState<Record<string, string>>({});

  // Portal Data
  const [shops, setShops] = useState<Shop[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [riders, setRiders] = useState<Rider[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedShopId, setSelectedShopId] = useState<string>("all");
  const [selectedRiderId, setSelectedRiderId] = useState<string>("all");
  const [activeTab, setActiveTab] = useState<
    "orders" | "delivery" | "catalog" | "profile"
  >("orders");
  const [loading, setLoading] = useState(true);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<Record<string, string>>({});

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

  // Shopkeeper Profile Editor state
  const [editShopId, setEditShopId] = useState("shop-grocery-1");
  const [shopNameDraft, setShopNameDraft] = useState("");
  const [ownerNameDraft, setOwnerNameDraft] = useState("");
  const [shopPhoneDraft, setShopPhoneDraft] = useState("");
  const [trustLineDraft, setTrustLineDraft] = useState("");
  const [shopAddressDraft, setShopAddressDraft] = useState("");
  const [savingShopProfile, setSavingShopProfile] = useState(false);
  const [shopProfileNotice, setShopProfileNotice] = useState<string | null>(
    null
  );

  useEffect(() => {
    const saved = localStorage.getItem("ambah_partner_auth");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.authenticated) {
          setPartnerLoggedIn(true);
          setPartnerLabel(parsed.label || "Ambah Shop & Delivery");
          if (parsed.avatar) setPartnerAvatar(parsed.avatar);
        }
      } catch {
        // Ignore malformed auth
      }
    }
    const savedRiders = localStorage.getItem("ambah_rider_avatars");
    if (savedRiders) {
      try {
        setRiderAvatars(JSON.parse(savedRiders));
      } catch {
        // Ignore malformed rider avatars
      }
    }
  }, []);

  const loadData = useCallback(async () => {
    if (!partnerLoggedIn) return;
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
      console.error("Failed to load partner portal", err);
    } finally {
      setLoading(false);
    }
  }, [partnerLoggedIn, selectedShopId]);

  useEffect(() => {
    loadData();
    if (!partnerLoggedIn) return;
    const timer = setInterval(loadData, 6000);
    return () => clearInterval(timer);
  }, [loadData, partnerLoggedIn]);

  const handlePartnerLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!partnerIdInput.trim()) {
      setLoginError("Enter your Shop / Rider Phone or ID.");
      return;
    }
    if (partnerPinInput.trim() !== DEMO_PARTNER_PIN) {
      setLoginError(`Invalid PIN. Use demo PIN ${DEMO_PARTNER_PIN}.`);
      return;
    }
    const label = `Partner (${partnerIdInput.trim()})`;
    setPartnerLabel(label);
    setPartnerLoggedIn(true);
    localStorage.setItem(
      "ambah_partner_auth",
      JSON.stringify({ authenticated: true, label })
    );
  };

  const handlePartnerLogout = () => {
    setPartnerLoggedIn(false);
    setPartnerPinInput("");
    localStorage.removeItem("ambah_partner_auth");
  };

  const handlePartnerAvatarUpload = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUri: reader.result }),
      });
      const json = await res.json();
      const url = json.url || String(reader.result);
      setPartnerAvatar(url);
      localStorage.setItem(
        "ambah_partner_auth",
        JSON.stringify({ authenticated: true, label: partnerLabel, avatar: url })
      );
    };
    reader.readAsDataURL(file);
  };

  const handleRiderAvatarUpload = (
    riderId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUri: reader.result }),
      });
      const json = await res.json();
      const url = json.url || String(reader.result);
      setRiderAvatars((prev) => {
        const next = { ...prev, [riderId]: url };
        localStorage.setItem("ambah_rider_avatars", JSON.stringify(next));
        return next;
      });
    };
    reader.readAsDataURL(file);
  };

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

  useEffect(() => {
    const targetId = selectedShopId !== "all" ? selectedShopId : editShopId;
    const found = shops.find((s) => s.id === targetId);
    if (found) {
      setEditShopId(found.id);
      setShopNameDraft(found.name || "");
      setOwnerNameDraft(found.ownerName || "");
      setShopPhoneDraft(found.phone || "");
      setTrustLineDraft(found.tagline || "");
      setShopAddressDraft(found.area || "");
    }
  }, [shops, selectedShopId, editShopId]);

  const handleSaveShopProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editShopId) return;
    setSavingShopProfile(true);
    try {
      const res = await fetch(`/api/shops/${editShopId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: shopNameDraft,
          ownerName: ownerNameDraft,
          phone: shopPhoneDraft,
          tagline: trustLineDraft,
          area: shopAddressDraft,
        }),
      });
      const json = await res.json();
      if (res.ok && json.shop) {
        setShops((prev) =>
          prev.map((s) => (s.id === json.shop.id ? json.shop : s))
        );
        setShopProfileNotice("Shop profile updated!");
        setTimeout(() => setShopProfileNotice(null), 3500);
      }
    } finally {
      setSavingShopProfile(false);
    }
  };

  const shopNameById = useMemo(() => {
    const map: Record<string, string> = {};
    shops.forEach((s) => {
      map[s.id] = s.name;
    });
    return map;
  }, [shops]);

  const deliveryOrders = useMemo(() => {
    const assigned = orders.filter((o) => Boolean(o.riderId));
    if (selectedRiderId === "all") return assigned;
    return assigned.filter((o) => o.riderId === selectedRiderId);
  }, [orders, selectedRiderId]);

  const pendingCount = orders.filter((o) => o.status === "Pending").length;

  // Separate Shop & Delivery Login Screen
  if (!partnerLoggedIn) {
    return (
      <div className="max-w-md mx-auto mt-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-md space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-orange-50 dark:bg-orange-950 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-extrabold text-slate-900 dark:text-white text-lg">
              Shop &amp; Delivery Partner Login
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Separate login for Shopkeeper &amp; Delivery Boy
            </p>
          </div>
        </div>

        <form onSubmit={handlePartnerLogin} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Shop / Rider Mobile or ID
            </label>
            <input
              type="text"
              required
              value={partnerIdInput}
              onChange={(e) => setPartnerIdInput(e.target.value)}
              placeholder="e.g. 9876543211"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Partner PIN
            </label>
            <input
              type="password"
              required
              value={partnerPinInput}
              onChange={(e) => setPartnerPinInput(e.target.value)}
              placeholder="Enter 4-digit PIN"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-mono"
            />
            <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold mt-1">
              Demo Partner PIN: <span className="font-mono">1234</span>
            </p>
          </div>

          {loginError && (
            <p className="text-xs font-bold text-red-600 dark:text-red-400">
              {loginError}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:opacity-95 text-white font-bold text-sm transition shadow-sm"
          >
            Login to Shop &amp; Delivery Panel
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Unified Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3">
          <label className="relative cursor-pointer group shrink-0" title="Upload Shop / Partner Photo">
            {partnerAvatar ? (
              <img
                src={partnerAvatar}
                alt="Shop Profile"
                className="w-12 h-12 rounded-2xl object-cover border-2 border-orange-500"
              />
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-orange-50 dark:bg-orange-950 text-orange-600 dark:text-orange-400 flex items-center justify-center border border-orange-200 dark:border-orange-800">
                <Store className="w-5 h-5" />
              </div>
            )}
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-xs">
              <Camera className="w-3 h-3" />
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={handlePartnerAvatarUpload}
              className="hidden"
            />
          </label>
          <div>
            <h1 className="font-bold text-slate-900 dark:text-white text-base sm:text-lg">
              Shopkeeper &amp; Delivery Panel
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {partnerLabel} • Tap shop photo to update profile picture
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
            <PlusCircle className="w-3.5 h-3.5" /> Add Item
          </button>

          <button
            type="button"
            onClick={loadData}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handlePartnerLogout}
            className="inline-flex items-center gap-1 text-xs font-bold px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900"
            title="Logout Partner"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </div>

      {/* Unified Sub-tabs: Shop Orders | Delivery Boy | Shop Items */}
      <div className="flex flex-wrap items-center gap-2">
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
          Shop Orders ({orders.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("delivery")}
          className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
            activeTab === "delivery"
              ? "bg-slate-900 dark:bg-emerald-600 text-white shadow-sm"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
          }`}
        >
          <Bike className="w-3.5 h-3.5" />
          Delivery Boy ({deliveryOrders.length})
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

        <button
          type="button"
          onClick={() => setActiveTab("profile")}
          className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
            activeTab === "profile"
              ? "bg-slate-900 dark:bg-emerald-600 text-white shadow-sm"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
          }`}
        >
          <Store className="w-3.5 h-3.5" />
          Shop Profile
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

      {/* TAB 1: SHOPKEEPER ORDERS */}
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

      {/* TAB 2: DELIVERY BOY (RIDER) */}
      {activeTab === "delivery" && (
        <div className="space-y-3.5">
          {/* Delivery Boy Profile Photos Row */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                Delivery Boys (Tap photo to update)
              </span>
              <select
                value={selectedRiderId}
                onChange={(e) => setSelectedRiderId(e.target.value)}
                className="text-xs font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5"
              >
                <option value="all">All Assigned Riders</option>
                {riders.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.vehicle})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {riders.map((r) => {
                const avatarSrc = riderAvatars[r.id] || r.avatar;
                return (
                  <div
                    key={r.id}
                    className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700"
                  >
                    <label className="relative cursor-pointer shrink-0">
                      <img
                        src={avatarSrc}
                        alt={r.name}
                        className="w-10 h-10 rounded-full object-cover border border-blue-500"
                      />
                      <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-slate-900 text-white flex items-center justify-center">
                        <Camera className="w-2.5 h-2.5" />
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleRiderAvatarUpload(r.id, e)}
                        className="hidden"
                      />
                    </label>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {r.name}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {r.vehicle}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {deliveryOrders.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
              No assigned deliveries yet. Assign a Delivery Boy from the Shop
              Orders tab.
            </div>
          ) : (
            deliveryOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-600 text-white">
                        {order.orderNumber}
                      </span>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        Rider: {order.riderName}
                      </span>
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                          order.status === "Delivered"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-purple-100 text-purple-800"
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white mt-1.5">
                      Pickup: {order.shopName} → Drop: {order.customerName}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      {order.location.address} ({order.location.landmark})
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-lg font-extrabold text-slate-900 dark:text-white">
                      ₹{order.total}
                    </div>
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {order.paymentMode === "COD"
                        ? "Collect Cash on Delivery"
                        : order.paymentVerified
                        ? "QR Paid & Verified"
                        : "Verify UPI QR at Door"}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {order.location.lat && order.location.lng && (
                    <a
                      href={`https://maps.google.com/?q=${order.location.lat},${order.location.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 px-3 py-1.5 rounded-xl border border-blue-200 dark:border-blue-800"
                    >
                      <Navigation className="w-3.5 h-3.5" /> Open Customer GPS
                    </a>
                  )}
                  <a
                    href={`tel:${order.customerPhone}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-3 py-1.5 rounded-xl"
                  >
                    <Phone className="w-3.5 h-3.5" /> Call Customer
                  </a>
                </div>

                {order.status !== "Delivered" && (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={noteDraft[order.id] ?? order.riderLiveNote ?? ""}
                      onChange={(e) =>
                        setNoteDraft((prev) => ({
                          ...prev,
                          [order.id]: e.target.value,
                        }))
                      }
                      placeholder="Live location update (e.g. Near Sadar Bazar, 4 mins away)"
                      className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      disabled={busyOrderId === order.id}
                      onClick={() =>
                        patchOrder(order.id, {
                          riderLiveNote:
                            noteDraft[order.id] ||
                            "Reached near customer landmark in Ambah",
                        })
                      }
                      className="bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl"
                    >
                      Update Location
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  {order.status === "Accepted" && (
                    <button
                      type="button"
                      disabled={busyOrderId === order.id}
                      onClick={() =>
                        patchOrder(order.id, {
                          status: "Out for Delivery",
                          riderLiveNote: "Picked up from shop, on the way!",
                        })
                      }
                      className="inline-flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-4 py-2 rounded-xl"
                    >
                      <Truck className="w-4 h-4" /> Pick Up Order (Out for
                      Delivery)
                    </button>
                  )}

                  {order.status === "Out for Delivery" && (
                    <button
                      type="button"
                      disabled={busyOrderId === order.id}
                      onClick={() =>
                        patchOrder(order.id, {
                          status: "Delivered",
                          paymentVerified: true,
                          riderLiveNote: "Delivered & payment collected",
                        })
                      }
                      className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-xl"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Delivered &amp; Payment
                      Collected
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: VISUAL SHOP CATALOG */}
      {activeTab === "catalog" && (
        <div className="space-y-3">
          {products.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
              No items found. Click &ldquo;Add Item&rdquo; above to add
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

      {/* TAB 4: SHOPKEEPER PROFILE EDITOR */}
      {activeTab === "profile" && (
        <form
          onSubmit={handleSaveShopProfile}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm max-w-2xl space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white text-base">
                Shopkeeper Profile &amp; Trust Line
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Edit your shop name, owner name, phone number, trust line, and
                shop address. Changes appear live on the Customer app.
              </p>
            </div>
            {shopProfileNotice && (
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 px-3 py-1 rounded-full">
                {shopProfileNotice}
              </span>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Select Shop to Edit
            </label>
            <select
              value={editShopId}
              onChange={(e) => setEditShopId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-semibold"
            >
              {shops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Shop Name
              </label>
              <input
                type="text"
                required
                value={shopNameDraft}
                onChange={(e) => setShopNameDraft(e.target.value)}
                placeholder="e.g. Gupta Kirana & General Store"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Shopkeeper Name
              </label>
              <input
                type="text"
                required
                value={ownerNameDraft}
                onChange={(e) => setOwnerNameDraft(e.target.value)}
                placeholder="e.g. Ramesh Gupta"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Shop Phone / WhatsApp Number
              </label>
              <input
                type="tel"
                required
                value={shopPhoneDraft}
                onChange={(e) => setShopPhoneDraft(e.target.value)}
                placeholder="e.g. 919876543211"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Shop Address (Ambah)
              </label>
              <input
                type="text"
                required
                value={shopAddressDraft}
                onChange={(e) => setShopAddressDraft(e.target.value)}
                placeholder="e.g. Sadar Bazar, Ambah"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Trust Line / Tagline
            </label>
            <input
              type="text"
              required
              value={trustLineDraft}
              onChange={(e) => setTrustLineDraft(e.target.value)}
              placeholder="e.g. 100% Shuddh & Fresh Guarantee — Serving Ambah Since 1998"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={savingShopProfile}
              className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-sm transition"
            >
              {savingShopProfile ? "Saving..." : "Save Shop Profile"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
