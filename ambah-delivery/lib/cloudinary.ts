import { v2 as cloudinary } from "cloudinary";

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

export async function uploadProductImage(
  dataUri: string
): Promise<{ url: string; provider: "cloudinary" | "local" }> {
  if (!isCloudinaryConfigured()) {
    return { url: dataUri, provider: "local" };
  }

  const result = await cloudinary.uploader.upload(dataUri, {
    folder: "ambah-delivery/products",
    resource_type: "image",
  });

  return { url: result.secure_url, provider: "cloudinary" };
}
