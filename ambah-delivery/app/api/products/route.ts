import { NextRequest, NextResponse } from "next/server";
import { createProduct, getProducts } from "@/lib/store";
import type { Product } from "@/lib/types";

export async function GET(req: NextRequest) {
  try {
    const shopId = req.nextUrl.searchParams.get("shopId") ?? undefined;
    const products = await getProducts(shopId);
    return NextResponse.json({ products });
  } catch (error) {
    console.error("GET /api/products error:", error);
    return NextResponse.json(
      { error: "Failed to load products" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { shopId, name, unit, price, mrp, category, image } = body;

    if (!shopId || !name || !unit || !price) {
      return NextResponse.json(
        { error: "shopId, name, unit, and price are required" },
        { status: 400 }
      );
    }

    const fallbackSvg = `data:image/svg+xml;utf8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="220" viewBox="0 0 320 220"><rect width="320" height="220" rx="24" fill="#16a34a"/><text x="24" y="120" fill="#ffffff" font-family="system-ui,sans-serif" font-size="22" font-weight="700">${String(name).slice(0, 18)}</text></svg>`
    )}`;

    const product: Product = {
      id: `prod-${Date.now()}`,
      shopId,
      name: String(name),
      unit: String(unit),
      price: Number(price),
      mrp: mrp ? Number(mrp) : undefined,
      category: category ? String(category) : "General",
      inStock: true,
      image: image || fallbackSvg,
    };

    const created = await createProduct(product);
    return NextResponse.json({ product: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/products error:", error);
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 }
    );
  }
}
