"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  LocateFixed,
  Lock,
  MapPin,
  Minus,
  Plus,
  QrCode,
  Search,
  ShoppingCart,
  Star,
  Store,
  Truck,
  User,
  Wallet,
} from "lucide-react";
import type { Order, PaymentMode, Product, Shop } from "@/lib/types";
import { OrderTrackerCard } from "./OrderTrackerCard";

const AMBAH_LANDMARKS = [
  "Sadar Bazar, Ambah",
  "Porsa Road, Ambah",
  "Gandhi Nagar, Ambah",
  "Station Road, Ambah",
  "Mandi Gate, Ambah",
  "Morena Road, Ambah",
];

const PLATFORM_FEE = 5;

interface CartEntry {
  product: Product;
  quantity: number;
}

export function CustomerApp() {
  // Profile & OTP state
  const [customerPhone, setCustomerPhone] = useState("");
  const [altPhone, setAltPhone] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerAvatar, setCustomerAvatar] = useState("");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [otpSent, setOtpSent] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);

  // Location / GPS state
  const [landmark, setLandmark] = useState(AMBAH_LANDMARKS[0]);
  const [address, setAddress] = useState("Ward 4, Near Main Market, Ambah");
  const [pincode, setPincode] = useState("476111");
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(
    { lat: 26.7078, lng: 78.2289 }
  );
  const [gpsStatus, setGpsStatus] = useState<string>("Ambah GPS Ready");

  // Data state
  const [shops, setShops] = useState<(Shop & { productCount?: number })[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  // Navigation & UI state
  const [activeTab, setActiveTab] = useState<
    "shops" | "cart" | "orders" | "profile"
  >("shops");
  const [selectedShop, setSelectedShop] = useState<Shop | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");

  // Shop-wise Cart state
  const [cartShopId, setCartShopId] = useState<string | null>(null);
  const [cart, setCart] = useState<Record<string, CartEntry>>({});

  // Checkout state
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("COD");
  const [placingOrder, setPlacingOrder] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [latestQrMap, setLatestQrMap] = useState<
    Record<string, { qrDataUrl: string | null; shopPhone: string }>
  >({});

  const fetchInitialData = useCallback(async () => {
    try {
      const [shopsRes, prodRes, ordRes] = await Promise.all([
        fetch("/api/shops"),
        fetch("/api/products"),
        fetch("/api/orders"),
      ]);
      const shopsJson = await shopsRes.json();
      const prodJson = await prodRes.json();
      const ordJson = await ordRes.json();
      setShops(shopsJson.shops || []);
      setProducts(prodJson.products || []);
      setOrders(ordJson.orders || []);
    } catch (err) {
      console.error("Failed to load Ambah Bazar data", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInitialData();
    const savedProfile = localStorage.getItem("ambah_profile");
    if (savedProfile) {
      try {
        const p = JSON.parse(savedProfile);
        if (p.customerName) setCustomerName(p.customerName);
        if (p.customerAvatar) setCustomerAvatar(p.customerAvatar);
        if (p.customerPhone) {
          setCustomerPhone(p.customerPhone);
          setIsLoggedIn(true);
        }
        if (p.altPhone) setAltPhone(p.altPhone);
        if (p.address) setAddress(p.address);
        if (p.landmark) setLandmark(p.landmark);
        if (p.pincode) setPincode(p.pincode);
      } catch {
        // Ignore malformed profile
      }
    } else {
      const savedPhone = localStorage.getItem("ambah_phone");
      const savedName = localStorage.getItem("ambah_name");
      if (savedPhone) {
        setCustomerPhone(savedPhone);
        setCustomerName(savedName || "Ambah Customer");
        setIsLoggedIn(true);
      }
    }
  }, [fetchInitialData]);

  useEffect(() => {
    if (activeTab !== "orders") return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch("/api/orders");
        const json = await res.json();
        if (json.orders) setOrders(json.orders);
      } catch {
        // Ignore transient poll errors
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [activeTab]);

  const persistProfile = (name: string, phone: string, avatar = customerAvatar) => {
    localStorage.setItem(
      "ambah_profile",
      JSON.stringify({
        customerName: name,
        customerPhone: phone,
        customerAvatar: avatar,
        altPhone,
        address,
        landmark,
        pincode,
      })
    );
    localStorage.setItem("ambah_phone", phone);
    localStorage.setItem("ambah_name", name);
  };

  const handleCustomerAvatarChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ dataUri: reader.result }),
        });
        const json = await res.json();
        const url = json.url || String(reader.result);
        setCustomerAvatar(url);
        persistProfile(customerName || "Ambah Customer", customerPhone, url);
      } finally {
        setUploadingAvatar(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = customerPhone.replace(/\D/g, "");
    const finalName = customerName.trim() || "Ambah Customer";
    if (cleanPhone.length >= 10) {
      setIsLoggedIn(true);
    }
    persistProfile(finalName, customerPhone);
    setProfileSavedMsg("Profile, address & contact details saved!");
    setTimeout(() => setProfileSavedMsg(null), 3000);
  };

  const handleCaptureGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus("GPS unavailable — using Ambah pin");
      return;
    }
    setGpsStatus("Detecting GPS...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setGpsStatus("Live GPS Captured");
      },
      () => {
        setGpsCoords({ lat: 26.7078, lng: 78.2289 });
        setGpsStatus("Permission denied — Ambah center pin set");
      },
      { timeout: 6000 }
    );
  };

  const handleSendOtp = () => {
    const clean = customerPhone.replace(/\D/g, "");
    if (clean.length < 10) return;
    const generated = String(Math.floor(1000 + Math.random() * 9000));
    setOtpSent(generated);
    setOtpInput(generated);
  };

  const handleVerifyOtp = () => {
    if (!otpSent || otpInput.trim() !== otpSent) return;
    const finalName = customerName.trim() || "Ambah Customer";
    setIsLoggedIn(true);
    setShowAuthModal(false);
    persistProfile(finalName, customerPhone);
  };

  const cartItems = useMemo(() => Object.values(cart), [cart]);
  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );
  const cartSubtotal = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0
      ),
    [cartItems]
  );
  const cartShop = useMemo(
    () => shops.find((s) => s.id === cartShopId) || null,
    [shops, cartShopId]
  );

  const deliveryFee = cartShop
    ? cartSubtotal >= cartShop.minOrderForFreeDelivery
      ? 0
      : cartShop.deliveryFee
    : 0;
  const cartTotal = cartSubtotal + deliveryFee + PLATFORM_FEE;

  const updateCart = (product: Product, delta: number) => {
    if (cartShopId && cartShopId !== product.shopId && delta > 0) {
      const ok = window.confirm(
        "Your cart has items from another Ambah shop. Clear previous cart and start a new shop order?"
      );
      if (!ok) return;
      setCart({ [product.id]: { product, quantity: 1 } });
      setCartShopId(product.shopId);
      return;
    }

    setCart((prev) => {
      const existing = prev[product.id];
      const nextQty = (existing?.quantity || 0) + delta;
      const next = { ...prev };
      if (nextQty <= 0) {
        delete next[product.id];
      } else {
        next[product.id] = { product, quantity: nextQty };
      }
      if (Object.keys(next).length === 0) {
        setCartShopId(null);
      } else if (!cartShopId) {
        setCartShopId(product.shopId);
      }
      return next;
    });
  };

  const handlePlaceOrder = async () => {
    setCheckoutError(null);
    if (!isLoggedIn) {
      setShowAuthModal(true);
      return;
    }
    if (!cartShop || cartItems.length === 0) return;
    if (!address.trim()) {
      setCheckoutError("Please enter your Ambah delivery address.");
      return;
    }

    setPlacingOrder(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopId: cartShop.id,
          customerName: customerName || "Ambah Customer",
          customerPhone,
          altPhone,
          location: {
            address,
            landmark,
            pincode,
            lat: gpsCoords?.lat,
            lng: gpsCoords?.lng,
          },
          items: cartItems.map((c) => ({
            productId: c.product.id,
            name: c.product.name,
            unit: c.product.unit,
            price: c.product.price,
            quantity: c.quantity,
          })),
          paymentMode,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setCheckoutError(json.error || "Order failed");
        return;
      }

      if (json.order) {
        setOrders((prev) => [json.order, ...prev]);
        if (json.qrDataUrl || json.shopPhone) {
          setLatestQrMap((prev) => ({
            ...prev,
            [json.order.id]: {
              qrDataUrl: json.qrDataUrl,
              shopPhone: json.shopPhone,
            },
          }));
        }
      }
      setCart({});
      setCartShopId(null);
      setActiveTab("orders");
    } catch {
      setCheckoutError("Network error while placing order");
    } finally {
      setPlacingOrder(false);
    }
  };

  const filteredShops = useMemo(() => {
    return shops.filter((s) => {
      const matchesCat =
        categoryFilter === "All" || s.category === categoryFilter;
      const matchesSearch =
        !searchQuery ||
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCat && matchesSearch;
    });
  }, [shops, categoryFilter, searchQuery]);

  const shopProducts = useMemo(() => {
    if (!selectedShop) return [];
    return products.filter(
      (p) =>
        p.shopId === selectedShop.id &&
        (!searchQuery ||
          p.name.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [products, selectedShop, searchQuery]);

  return (
    <div className="space-y-4">
      {/* Top Location & Auth Strip */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                Delivering in Ambah
              </span>
              <span className="text-[11px] bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 px-2.5 py-0.5 rounded-full font-semibold">
                {gpsStatus}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-1.5">
              <select
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 rounded-xl px-2.5 py-1.5 border border-slate-200 dark:border-slate-700"
              >
                {AMBAH_LANDMARKS.map((lm) => (
                  <option key={lm} value={lm}>
                    {lm}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleCaptureGps}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900 bg-emerald-50 dark:bg-emerald-950 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 transition"
              >
                <LocateFixed className="w-3.5 h-3.5" /> Capture GPS
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isLoggedIn ? (
            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className="text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-3 py-1.5 rounded-xl font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 transition"
            >
              {customerAvatar ? (
                <img
                  src={customerAvatar}
                  alt="Profile"
                  className="w-6 h-6 rounded-full object-cover border border-emerald-500"
                />
              ) : (
                <User className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              )}
              <span>
                {customerName || "Customer"} • {customerPhone}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="inline-flex items-center gap-1.5 bg-slate-900 dark:bg-emerald-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:opacity-90 transition shadow-sm"
            >
              <Lock className="w-3.5 h-3.5" /> Login with OTP
            </button>
          )}
        </div>
      </div>

      {/* Compact Phone-App Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-md mx-auto grid grid-cols-4 h-16 px-2">
          <button
            type="button"
            onClick={() => setActiveTab("shops")}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition ${
              activeTab === "shops"
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            <Store className="w-5 h-5" />
            <span>Shops</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("cart")}
            className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition ${
              activeTab === "cart"
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            <div className="relative">
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-2 bg-emerald-600 text-white text-[10px] font-extrabold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </div>
            <span>Cart</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition ${
              activeTab === "orders"
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            <div className="relative">
              <Truck className="w-5 h-5" />
              {orders.length > 0 && (
                <span className="absolute -top-1.5 -right-2 bg-orange-500 text-white text-[10px] font-extrabold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
                  {orders.length}
                </span>
              )}
            </div>
            <span>Orders</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition ${
              activeTab === "profile"
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            <User className="w-5 h-5" />
            <span>Profile</span>
          </button>
        </div>
      </nav>

      {/* TAB 1: SHOPS & PRODUCTS */}
      {activeTab === "shops" && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                selectedShop
                  ? `Search products in ${selectedShop.name}...`
                  : "Search Ambah shops (Kirana, Sabzi, Dairy)..."
              }
              className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-xs"
            />
          </div>

          {!selectedShop ? (
            <>
              <div className="flex flex-wrap gap-2">
                {["All", "Grocery", "Vegetables", "Dairy", "Essentials"].map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                        categoryFilter === cat
                          ? "bg-slate-900 dark:bg-emerald-600 text-white border-slate-900 dark:border-emerald-600"
                          : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                    >
                      {cat}
                    </button>
                  )
                )}
              </div>

              {loading ? (
                <div className="grid grid-cols-1 gap-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="h-48 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse"
                    />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {filteredShops.map((shop) => (
                    <button
                      key={shop.id}
                      type="button"
                      onClick={() => {
                        setSelectedShop(shop);
                        setSearchQuery("");
                      }}
                      className="text-left bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-md hover:border-emerald-400 dark:hover:border-emerald-600 transition group"
                    >
                      <div className="h-36 w-full overflow-hidden relative">
                        <img
                          src={shop.image}
                          alt={shop.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                        <span className="absolute top-3 right-3 bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm">
                          {shop.etaMinutes}
                        </span>
                        <span className="absolute top-3 left-3 bg-slate-900/80 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full">
                          {shop.category}
                        </span>
                      </div>
                      <div className="p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h2 className="font-bold text-slate-900 dark:text-white text-base">
                              {shop.name}
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {shop.tagline}
                            </p>
                            {shop.ownerName && (
                              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                                Owner: {shop.ownerName}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-lg text-xs font-bold shrink-0">
                            <Star className="w-3.5 h-3.5 fill-emerald-600 dark:fill-emerald-400" />
                            {shop.rating}
                          </div>
                        </div>

                        <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                          <span className="text-slate-500 dark:text-slate-400">
                            {shop.area}
                          </span>
                          <span className="font-bold text-emerald-700 dark:text-emerald-400">
                            Free delivery ≥ ₹{shop.minOrderForFreeDelivery}
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedShop(null);
                      setSearchQuery("");
                    }}
                    className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div>
                    <h2 className="font-bold text-slate-900 dark:text-white text-base sm:text-lg flex items-center gap-2">
                      <Store className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      {selectedShop.name}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {selectedShop.area} • Min ₹
                      {selectedShop.minOrderForFreeDelivery} for FREE delivery
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-3 py-1 rounded-full">
                  {selectedShop.etaMinutes}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {shopProducts.map((product) => {
                  const qty = cart[product.id]?.quantity || 0;
                  return (
                    <div
                      key={product.id}
                      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col justify-between gap-3 shadow-sm"
                    >
                      <div className="flex gap-3">
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-20 h-20 rounded-xl object-cover shrink-0 border border-slate-100 dark:border-slate-800"
                        />
                        <div className="flex-1 min-w-0">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {product.category}
                          </span>
                          <h3 className="font-bold text-sm text-slate-900 dark:text-white leading-snug">
                            {product.name}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {product.unit}
                          </p>
                          <div className="flex items-center gap-2 mt-1.5">
                            <span className="font-extrabold text-slate-900 dark:text-white">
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

                      <div className="flex justify-end">
                        {qty === 0 ? (
                          <button
                            type="button"
                            onClick={() => updateCart(product, 1)}
                            className="w-full py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-300 font-bold text-xs border border-emerald-200 dark:border-emerald-800 transition"
                          >
                            + Add to Cart
                          </button>
                        ) : (
                          <div className="flex items-center justify-between w-full bg-emerald-600 text-white rounded-xl px-2 py-1.5">
                            <button
                              type="button"
                              onClick={() => updateCart(product, -1)}
                              className="p-1 hover:bg-emerald-700 rounded-lg"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-bold text-xs">{qty}</span>
                            <button
                              type="button"
                              onClick={() => updateCart(product, 1)}
                              className="p-1 hover:bg-emerald-700 rounded-lg"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CART & CHECKOUT */}
      {activeTab === "cart" && (
        <div className="space-y-4">
          {!cartShop || cartItems.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
              <ShoppingCart className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
              <h3 className="font-bold text-slate-800 dark:text-white">
                Your cart is empty
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Select a local Ambah shop to add groceries, fresh vegetables, or
                dairy items.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("shops")}
                className="bg-emerald-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl"
              >
                Browse Ambah Shops
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-4">
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-bold text-slate-900 dark:text-white">
                        {cartShop.name}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Shop-wise Cart • Min ₹{cartShop.minOrderForFreeDelivery}{" "}
                        for Free Delivery
                      </p>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                      {cartShop.category}
                    </span>
                  </div>

                  {/* Minimum Order Progress Bar */}
                  <div className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-xl p-3 space-y-1.5">
                    {cartSubtotal >= cartShop.minOrderForFreeDelivery ? (
                      <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        Free Delivery Unlocked! (Order ≥ ₹
                        {cartShop.minOrderForFreeDelivery})
                      </div>
                    ) : (
                      <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                        Add ₹{cartShop.minOrderForFreeDelivery - cartSubtotal}{" "}
                        more for FREE delivery (or ₹{cartShop.deliveryFee}{" "}
                        delivery fee applies)
                      </div>
                    )}
                    <div className="w-full h-2 bg-emerald-100 dark:bg-emerald-900 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 transition-all"
                        style={{
                          width: `${Math.min(
                            100,
                            (cartSubtotal / cartShop.minOrderForFreeDelivery) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {cartItems.map(({ product, quantity }) => (
                      <div
                        key={product.id}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="font-semibold text-sm text-slate-900 dark:text-white">
                            {product.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {product.unit} • ₹{product.price} each
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 rounded-lg px-2 py-1">
                            <button
                              type="button"
                              onClick={() => updateCart(product, -1)}
                              className="p-0.5 hover:text-emerald-700"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-xs font-bold w-4 text-center">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCart(product, 1)}
                              className="p-0.5 hover:text-emerald-700"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="font-bold text-sm w-14 text-right">
                            ₹{product.price * quantity}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Checkout Box */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-4 h-fit">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 dark:text-white">
                    Checkout
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("profile")}
                    className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
                  >
                    Edit Profile
                  </button>
                </div>

                {/* Address & GPS */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Delivery Address (Ambah)
                  </label>
                  <textarea
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House no., Gali, Mohalla..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>
                      GPS:{" "}
                      {gpsCoords
                        ? `${gpsCoords.lat}, ${gpsCoords.lng}`
                        : "Not set"}
                    </span>
                    <button
                      type="button"
                      onClick={handleCaptureGps}
                      className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline"
                    >
                      Refresh GPS
                    </button>
                  </div>
                </div>

                {/* Two Payment Options Only */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Payment Method (2 Options Only)
                  </label>
                  <button
                    type="button"
                    onClick={() => setPaymentMode("COD")}
                    className={`w-full p-3 rounded-xl border text-left flex items-center gap-3 transition ${
                      paymentMode === "COD"
                        ? "border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/60"
                        : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                  >
                    <Wallet className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        Option A: Cash on Delivery (COD)
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Pay cash to local rider on delivery
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMode("WhatsApp QR")}
                    className={`w-full p-3 rounded-xl border text-left flex items-center gap-3 transition ${
                      paymentMode === "WhatsApp QR"
                        ? "border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/60"
                        : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                  >
                    <QrCode className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        Option B: Pay via WhatsApp QR
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Generates UPI QR + WhatsApp order link
                      </div>
                    </div>
                  </button>
                </div>

                {/* Bill Summary with ₹5 Platform Fee */}
                <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Items Subtotal</span>
                    <span>₹{cartSubtotal}</span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Delivery Fee</span>
                    <span
                      className={
                        deliveryFee === 0
                          ? "text-emerald-700 dark:text-emerald-400 font-bold"
                          : ""
                      }
                    >
                      {deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Platform Fee</span>
                    <span className="font-semibold">₹{PLATFORM_FEE}</span>
                  </div>
                  <div className="flex justify-between text-sm font-extrabold text-slate-900 dark:text-white pt-1.5 border-t border-slate-100 dark:border-slate-800">
                    <span>Total Payable</span>
                    <span>₹{cartTotal}</span>
                  </div>
                </div>

                {checkoutError && (
                  <p className="text-xs text-red-600 dark:text-red-400 font-semibold">
                    {checkoutError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={placingOrder}
                  onClick={handlePlaceOrder}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-sm shadow-sm transition"
                >
                  {placingOrder
                    ? "Placing Order..."
                    : isLoggedIn
                    ? `Place Order • ₹${cartTotal}`
                    : "Verify OTP & Place Order"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LIVE ORDER TRACKING */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-slate-900 dark:text-white text-base">
              Live Order Tracking (Auto-refreshing)
            </h2>
            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 px-2.5 py-1 rounded-full">
              Pending → Accepted → Out for Delivery → Delivered
            </span>
          </div>

          {orders.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
              No orders placed yet.
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <OrderTrackerCard
                  key={order.id}
                  order={order}
                  qrDataUrl={latestQrMap[order.id]?.qrDataUrl}
                  shopPhone={latestQrMap[order.id]?.shopPhone}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: CUSTOMER PROFILE (ADDRESS & CONTACT DETAILS) */}
      {activeTab === "profile" && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm max-w-2xl space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white text-base">
                Customer Profile &amp; Saved Address
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Save your Ambah delivery address and contact details for faster
                checkout.
              </p>
            </div>
            {profileSavedMsg && (
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 px-3 py-1 rounded-full">
                {profileSavedMsg}
              </span>
            )}
          </div>

          <div className="flex items-center gap-4 pb-2 border-b border-slate-100 dark:border-slate-800">
            <div className="relative">
              {customerAvatar ? (
                <img
                  src={customerAvatar}
                  alt="Customer Profile"
                  className="w-16 h-16 rounded-full object-cover border-2 border-emerald-500"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-extrabold text-xl border-2 border-emerald-200 dark:border-emerald-800">
                  {(customerName || "C").charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="space-y-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Customer Profile Photo
              </div>
              <label className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 hover:bg-emerald-100 dark:hover:bg-emerald-900 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 cursor-pointer">
                <Camera className="w-3.5 h-3.5" />
                {uploadingAvatar ? "Uploading..." : "Upload Photo"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCustomerAvatarChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Rohit Sharma"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Primary Mobile Number
              </label>
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Alternate / WhatsApp Contact
              </label>
              <input
                type="tel"
                value={altPhone}
                onChange={(e) => setAltPhone(e.target.value)}
                placeholder="Optional WhatsApp number"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Ambah Area / Landmark
              </label>
              <select
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              >
                {AMBAH_LANDMARKS.map((lm) => (
                  <option key={lm} value={lm}>
                    {lm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Full House / Street / Mohalla Address
              </label>
              <textarea
                rows={2}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House No., Ward, Near Temple/School..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Pincode
              </label>
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="476111"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={handleCaptureGps}
                className="mt-2 w-full inline-flex items-center justify-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800"
              >
                <LocateFixed className="w-3.5 h-3.5" /> Update GPS Pin
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              GPS:{" "}
              {gpsCoords ? `${gpsCoords.lat}, ${gpsCoords.lng}` : "Not captured"}
            </span>
            <button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-sm transition"
            >
              Save Profile Details
            </button>
          </div>
        </form>
      )}

      {/* Sticky Bottom Cart Bar (above bottom nav) */}
      {activeTab === "shops" && cartCount > 0 && (
        <div className="fixed bottom-18 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-md z-30">
          <button
            type="button"
            onClick={() => setActiveTab("cart")}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl px-4 py-3 shadow-lg flex items-center justify-between"
          >
            <div className="text-left">
              <div className="text-xs font-bold">
                {cartCount} item{cartCount > 1 ? "s" : ""} • ₹{cartSubtotal} (+₹5
                fee)
              </div>
              <div className="text-[11px] text-emerald-100">
                {cartShop?.name}
              </div>
            </div>
            <span className="text-xs font-extrabold bg-white text-emerald-700 px-3 py-1.5 rounded-xl">
              View Cart &amp; Checkout →
            </span>
          </button>
        </div>
      )}

      {/* OTP Login Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white">
                Customer OTP Verification
              </h3>
              <button
                type="button"
                onClick={() => setShowAuthModal(false)}
                className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              >
                Close
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Your Name
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Rohit Sharma"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Mobile Number (10 digits)
                </label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>

              {!otpSent ? (
                <button
                  type="button"
                  onClick={handleSendOtp}
                  className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-bold"
                >
                  Send Demo OTP
                </button>
              ) : (
                <div className="space-y-2.5">
                  <div className="text-xs bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800">
                    Demo OTP sent: <strong className="font-mono">{otpSent}</strong>
                  </div>
                  <input
                    type="text"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    placeholder="Enter 4-digit OTP"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                  >
                    Verify &amp; Continue
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
