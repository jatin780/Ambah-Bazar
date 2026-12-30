import { NextResponse } from "next/server";
import { getShops, getProducts } from "@/lib/store";

export async function GET() {
  try {
    const [shops, products] = await Promise.all([getShops(), getProducts()]);
    const enriched = shops.map((shop) => ({
      ...shop,
      productCount: products.filter((p) => p.shopId === shop.id).length,
    }));
    return NextResponse.json({ shops: enriched });
  } catch (error) {
    console.error("GET /api/shops error:", error);
    return NextResponse.json(
      { error: "Failed to load shops" },
      { status: 500 }
    );
  }
}
