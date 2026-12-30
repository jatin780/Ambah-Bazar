import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { createOrder, getOrders, getShopById } from "@/lib/store";
import type { Order, OrderItem, PaymentMode } from "@/lib/types";

export async function GET(req: NextRequest) {
  try {
    const shopId = req.nextUrl.searchParams.get("shopId") ?? undefined;
    const riderId = req.nextUrl.searchParams.get("riderId") ?? undefined;
    const customerPhone =
      req.nextUrl.searchParams.get("customerPhone") ?? undefined;

    const orders = await getOrders({ shopId, riderId, customerPhone });
    return NextResponse.json({ orders });
  } catch (error) {
    console.error("GET /api/orders error:", error);
    return NextResponse.json(
      { error: "Failed to load orders" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      shopId,
      customerName,
      customerPhone,
      altPhone,
      location,
      items,
      paymentMode,
    } = body as {
      shopId: string;
      customerName: string;
      customerPhone: string;
      altPhone?: string;
      location: {
        address: string;
        landmark: string;
        pincode?: string;
        lat?: number;
        lng?: number;
      };
      items: OrderItem[];
      paymentMode: PaymentMode;
    };

    if (
      !shopId ||
      !customerPhone ||
      !location?.address ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return NextResponse.json(
        { error: "Missing required order fields" },
        { status: 400 }
      );
    }

    if (paymentMode !== "COD" && paymentMode !== "WhatsApp QR") {
      return NextResponse.json(
        { error: "Payment mode must be COD or WhatsApp QR" },
        { status: 400 }
      );
    }

    const shop = await getShopById(shopId);
    if (!shop) {
      return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    }

    const subtotal = items.reduce(
      (sum, item) => sum + Number(item.price) * Number(item.quantity),
      0
    );
    const deliveryFee =
      subtotal >= shop.minOrderForFreeDelivery ? 0 : shop.deliveryFee;
    const platformFee = 5;
    const total = subtotal + deliveryFee + platformFee;

    const orderNumber = `AMB-${Math.floor(1050 + Math.random() * 8900)}`;
    const upiId = shop.upiId || process.env.NEXT_PUBLIC_UPI_ID || "ambahbazar@upi";
    const upiLink = `upi://pay?pa=${encodeURIComponent(
      upiId
    )}&pn=${encodeURIComponent(shop.name)}&am=${total}&cu=INR&tn=${encodeURIComponent(
      `Order ${orderNumber}`
    )}`;

    const now = new Date().toISOString();
    const order: Order = {
      id: `ord-${Date.now()}`,
      orderNumber,
      shopId: shop.id,
      shopName: shop.name,
      customerName: customerName?.trim() || "Ambah Customer",
      customerPhone: customerPhone.trim(),
      altPhone: altPhone?.trim() || undefined,
      location,
      items,
      subtotal,
      deliveryFee,
      platformFee,
      total,
      paymentMode,
      paymentVerified: false,
      upiLink: paymentMode === "WhatsApp QR" ? upiLink : undefined,
      status: "Pending",
      packed: false,
      createdAt: now,
      updatedAt: now,
    };

    const created = await createOrder(order);
    const qrDataUrl =
      paymentMode === "WhatsApp QR" ? await QRCode.toDataURL(upiLink) : null;

    return NextResponse.json(
      { order: created, qrDataUrl, shopPhone: shop.phone },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/orders error:", error);
    return NextResponse.json(
      { error: "Failed to place order" },
      { status: 500 }
    );
  }
}
