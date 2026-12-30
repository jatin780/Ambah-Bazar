import { NextRequest, NextResponse } from "next/server";
import { uploadProductImage } from "@/lib/cloudinary";

export async function POST(req: NextRequest) {
  try {
    const { dataUri } = (await req.json()) as { dataUri?: string };
    if (!dataUri) {
      return NextResponse.json(
        { error: "dataUri is required" },
        { status: 400 }
      );
    }

    const result = await uploadProductImage(dataUri);
    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload image" },
      { status: 500 }
    );
  }
}
