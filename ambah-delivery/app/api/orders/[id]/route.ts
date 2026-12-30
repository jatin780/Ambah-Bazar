import { NextRequest, NextResponse } from "next/server";
import { getRiders, updateOrder } from "@/lib/store";
import type { Order } from "@/lib/types";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();

    const patch: Partial<Order> = {};
    if (body.status) patch.status = body.status;
    if (typeof body.packed === "boolean") patch.packed = body.packed;
    if (typeof body.paymentVerified === "boolean") {
      patch.paymentVerified = body.paymentVerified;
    }
    if (typeof body.riderLiveNote === "string") {
      patch.riderLiveNote = body.riderLiveNote;
    }

    if (body.riderId) {
      const riders = await getRiders();
      const rider = riders.find((r) => r.id === body.riderId);
      if (rider) {
        patch.riderId = rider.id;
        patch.riderName = rider.name;
        patch.riderPhone = rider.phone;
      }
    }

    const updated = await updateOrder(id, patch);
    if (!updated) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({ order: updated });
  } catch (error) {
    console.error("PATCH /api/orders/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update order" },
      { status: 500 }
    );
  }
}
