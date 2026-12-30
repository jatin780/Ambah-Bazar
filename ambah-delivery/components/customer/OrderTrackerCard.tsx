"use client";

import {
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Truck,
} from "lucide-react";
import type { Order, OrderStatus } from "@/lib/types";

const STEPS: { status: OrderStatus; label: string; icon: typeof Clock }[] = [
  { status: "Pending", label: "Pending", icon: Clock },
  { status: "Accepted", label: "Accepted", icon: Package },
  { status: "Out for Delivery", label: "Out for Delivery", icon: Truck },
  { status: "Delivered", label: "Delivered", icon: CheckCircle2 },
];

export function OrderTrackerCard({
  order,
  qrDataUrl,
  shopPhone,
}: {
  order: Order;
  qrDataUrl?: string | null;
  shopPhone?: string;
}) {
  const currentIdx = STEPS.findIndex((s) => s.status === order.status);
  const platformFee = order.platformFee ?? 5;

  const whatsappSummary = encodeURIComponent(
    `*New Order ${order.orderNumber}* - ${order.shopName}\n` +
      `Customer: ${order.customerName} (${order.customerPhone})\n` +
      `Address: ${order.location.address} (${order.location.landmark})\n` +
      (order.location.lat && order.location.lng
        ? `GPS Pin: https://maps.google.com/?q=${order.location.lat},${order.location.lng}\n`
        : "") +
      `\n*Items:*\n` +
      order.items
        .map(
          (i) => `- ${i.name} (${i.unit}) x${i.quantity} = ₹${i.price * i.quantity}`
        )
        .join("\n") +
      `\n\nSubtotal: ₹${order.subtotal}\nDelivery: ${
        order.deliveryFee === 0 ? "FREE" : `₹${order.deliveryFee}`
      }\nPlatform Fee: ₹${platformFee}\n*Total: ₹${order.total}*\nPayment: ${
        order.paymentMode
      }` +
      (order.upiLink ? `\n\nPay via UPI: ${order.upiLink}` : "")
  );

  const targetPhone =
    shopPhone || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919876543210";

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              {order.orderNumber}
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {new Date(order.createdAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
          <h3 className="font-bold text-slate-900 dark:text-white mt-1">
            {order.shopName}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
            <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            {order.location.address}
          </p>
        </div>

        <div className="text-right">
          <div className="text-lg font-extrabold text-slate-900 dark:text-white">
            ₹{order.total}
          </div>
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {order.paymentMode}{" "}
            {order.paymentMode === "WhatsApp QR" && (
              <span
                className={
                  order.paymentVerified
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-amber-600 dark:text-amber-400"
                }
              >
                ({order.paymentVerified ? "Verified" : "Unverified"})
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 4-Step Progress Bar */}
      <div className="grid grid-cols-4 gap-1.5 pt-1">
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          const reached = idx <= currentIdx;
          const isCurrent = idx === currentIdx;
          return (
            <div key={step.status} className="flex flex-col items-center text-center">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all ${
                  reached
                    ? "bg-emerald-600 border-emerald-600 text-white shadow-sm"
                    : "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400"
                } ${isCurrent ? "ring-4 ring-emerald-100 dark:ring-emerald-900/60" : ""}`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span
                className={`text-[11px] mt-1.5 font-semibold leading-tight ${
                  reached
                    ? "text-emerald-800 dark:text-emerald-300"
                    : "text-slate-400 dark:text-slate-500"
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Rider Info */}
      {order.riderName && (
        <div className="bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-blue-900 dark:text-blue-200">
              Rider Assigned: {order.riderName}
            </div>
            <div className="text-xs text-blue-700 dark:text-blue-300">
              {order.riderLiveNote || "On the way to your Ambah location"}
            </div>
          </div>
          {order.riderPhone && (
            <a
              href={`tel:${order.riderPhone}`}
              className="inline-flex items-center gap-1 text-xs font-semibold bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 px-3 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800"
            >
              <Phone className="w-3.5 h-3.5" /> Call Rider
            </a>
          )}
        </div>
      )}

      {/* WhatsApp QR Payment Box */}
      {order.paymentMode === "WhatsApp QR" && order.status !== "Delivered" && (
        <div className="bg-emerald-50/70 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl p-3.5 flex flex-col sm:flex-row items-center gap-4">
          {qrDataUrl && (
            <img
              src={qrDataUrl}
              alt="UPI Payment QR"
              className="w-28 h-28 rounded-xl bg-white p-1.5 border border-emerald-200 shrink-0"
            />
          )}
          <div className="flex-1 space-y-2 text-center sm:text-left">
            <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
              Pay ₹{order.total} via UPI QR or Send to WhatsApp
            </div>
            <p className="text-xs text-emerald-800 dark:text-emerald-300">
              Scan the QR with PhonePe / GPay / Paytm, or tap below to send your
              order summary &amp; UPI link directly on WhatsApp.
            </p>
            <a
              href={`https://wa.me/${targetPhone}?text=${whatsappSummary}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition"
            >
              <MessageCircle className="w-4 h-4" />
              Send Order + QR Link to WhatsApp
            </a>
          </div>
        </div>
      )}

      {/* Items & Fee Summary */}
      <div className="border-t border-slate-100 dark:border-slate-800 pt-2.5 text-xs text-slate-600 dark:text-slate-300 space-y-1">
        {order.items.map((item) => (
          <div key={item.productId} className="flex justify-between">
            <span>
              {item.name} ({item.unit}) × {item.quantity}
            </span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              ₹{item.price * item.quantity}
            </span>
          </div>
        ))}
        <div className="flex justify-between text-slate-500 dark:text-slate-400 pt-1">
          <span>Delivery Fee</span>
          <span>{order.deliveryFee === 0 ? "FREE" : `₹${order.deliveryFee}`}</span>
        </div>
        <div className="flex justify-between text-slate-500 dark:text-slate-400">
          <span>Platform Fee</span>
          <span>₹{platformFee}</span>
        </div>
      </div>
    </div>
  );
}
