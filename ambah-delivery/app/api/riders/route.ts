import { NextResponse } from "next/server";
import { getRiders } from "@/lib/store";

export async function GET() {
  try {
    const riders = await getRiders();
    return NextResponse.json({ riders });
  } catch (error) {
    console.error("GET /api/riders error:", error);
    return NextResponse.json(
      { error: "Failed to load riders" },
      { status: 500 }
    );
  }
}
