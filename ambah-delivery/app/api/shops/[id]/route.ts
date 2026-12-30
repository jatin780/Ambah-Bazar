import { NextRequest, NextResponse } from "next/server";
import { updateShop } from "@/lib/store";
import type { Shop } from "@/lib/types";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();

    const patch: Partial<Shop> = {};
    if (typeof body.name === "string" && body.name.trim()) {
      patch.name = body.name.trim();
    }
    if (typeof body.ownerName === "string") {
      patch.ownerName = body.ownerName.trim();
    }
    if (typeof body.phone === "string" && body.phone.trim()) {
      patch.phone = body.phone.trim();
    }
    if (typeof body.tagline === "string" && body.tagline.trim()) {
      patch.tagline = body.tagline.trim();
    }
    if (typeof body.area === "string" && body.area.trim()) {
      patch.area = body.area.trim();
    }
    if (typeof body.image === "string" && body.image.trim()) {
      patch.image = body.image.trim();
    }

    const updated = await updateShop(id, patch);
    if (!updated) {
      return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    }

    return NextResponse.json({ shop: updated });
  } catch (error) {
    console.error("PATCH /api/shops/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update shop profile" },
      { status: 500 }
    );
  }
}
