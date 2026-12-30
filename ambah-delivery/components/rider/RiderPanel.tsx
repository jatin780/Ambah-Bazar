"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Bike,
  CheckCircle2,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  Truck,
} from "lucide-react";
import type { Order, Rider } from "@/lib/types";

export function RiderPanel() {
  const [riders, setRiders] = useState<Rider[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedRiderId, setSelectedRiderId] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    try {
      const [rRes, oRes] = await Promise.all([
        fetch("/api/riders"),
        fetch(
          selectedRiderId === "all"
            ? "/api/orders"
            : `/api/orders?riderId=${selectedRiderId}`
        ),
      ]);
      const rJson = await rRes.json();
      const oJson = await oRes.json();
      setRiders(rJson.riders || []);
      const allOrders: Order[] = oJson.orders || [];
      setOrders(
        selectedRiderId === "all"
          ? allOrders.filter((o) => Boolean(o.riderId))
          : allOrders
      );
    } catch (err) {
      console.error("Failed to load rider panel", err);
    } finally {
      setLoading(false);
    }
  }, [selectedRiderId]);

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

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Bike className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-slate-900 dark:text-white text-base sm:text-lg">
              Delivery Boy (Local Rider) Panel
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pick up packed orders, update live location &amp; close delivery
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedRiderId}
            onChange={(e) => setSelectedRiderId(e.target.value)}
            className="text-xs font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
          >
            <option value="all">All Assigned Riders</option>
            {riders.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.vehicle})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={loadData}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-40 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : orders.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
          No assigned deliveries right now. Assign a rider from the Shopkeeper
          Panel first.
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
                    Collected (Close Order)
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
