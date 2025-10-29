import { NextResponse } from "next/server";

// Set maximum duration for Vercel serverless functions
export const maxDuration = 30;

// Canvas-based image cropping for Edge runtime compatibility
async function cropImageToSquare(
  imageBuffer: ArrayBuffer,
  targetSize: number = 1000
): Promise<Buffer> {
  try {
    // Dynamic import of canvas to ensure Edge runtime compatibility
    const { createCanvas, loadImage } = await import("canvas");

    // Load image from buffer
    const img = await loadImage(Buffer.from(imageBuffer));
    const originalWidth = img.width;
    const originalHeight = img.height;

    console.log(`Original dimensions: ${originalWidth}x${originalHeight}`);

    // Calculate crop dimensions for center square crop
    const cropSize = Math.min(originalWidth, originalHeight);
    const cropX = (originalWidth - cropSize) / 2;
    const cropY = (originalHeight - cropSize) / 2;

    console.log(`Crop size: ${cropSize}, Position: (${cropX}, ${cropY})`);

    // Create canvas with target size
    const canvas = createCanvas(targetSize, targetSize);
    const ctx = canvas.getContext("2d");

    // Draw cropped and resized image
    ctx.drawImage(
      img,
      cropX,
      cropY,
      cropSize,
      cropSize, // Source rectangle
      0,
      0,
      targetSize,
      targetSize // Destination rectangle
    );

    // Convert to JPEG buffer
    return canvas.toBuffer("image/jpeg", { quality: 0.9 });
  } catch (error) {
    console.error("Crop error:", error);
    throw new Error(`Failed to crop image: ${error instanceof Error ? error.message : String(error)}`);
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  let imageUrl = searchParams.get("url");
  const size = parseInt(searchParams.get("size") || "2000");
  // Validate inputs
  if (!imageUrl) {
    return NextResponse.json({ error: "Missing url parameter" }, { status: 400 });
  }
  if (isNaN(size) || size < 50 || size > 2000) {
    return NextResponse.json({ error: "Size must be between 50 and 2000 pixels" }, { status: 400 });
  }
  // Decode URL if it's URL-encoded
  try {
    const decodedUrl = decodeURIComponent(imageUrl);
    if (decodedUrl !== imageUrl) {
      imageUrl = decodedUrl;
      console.log(`Decoded URL: ${imageUrl}`);
    }
  } catch (decodeError) {
    console.warn(`Failed to decode URL, using original: ${imageUrl}`);
  }

  // Clean YouTube image URLs by removing query parameters
  if ((imageUrl.includes('ytimg.com') || imageUrl.includes('yt.com')) && imageUrl.includes('?')) {
    imageUrl = imageUrl.split('?')[0];
    console.log(`Cleaned YouTube URL: ${imageUrl}`);
  }
  
  // Check for double-encoded URLs (especially from YouTube)
  try {
    if (imageUrl.includes('%')) {
      const doubleDecodedUrl = decodeURIComponent(imageUrl);
      if (doubleDecodedUrl !== imageUrl) {
        imageUrl = doubleDecodedUrl;
        console.log(`Double-decoded URL: ${imageUrl}`);
        
        // Clean again after double decoding
        if ((imageUrl.includes('ytimg.com') || imageUrl.includes('yt.com')) && imageUrl.includes('?')) {
          imageUrl = imageUrl.split('?')[0];
          console.log(`Cleaned double-decoded YouTube URL: ${imageUrl}`);
        }
      }
    }
  } catch (decodeError) {
    console.warn(`Failed to double-decode URL, using previous: ${imageUrl}`);
  }

  try {
    console.log(`Fetching image: ${imageUrl}, Target size: ${size}x${size}`);

    // Fetch image with YouTube-compatible headers
    const response = await fetch(imageUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
        Accept: "image/*",
        Referer: "https://www.youtube.com/",
      },
    });

    if (!response.ok) {
      throw new Error(`Fetch failed: ${response.status} ${response.statusText}`);
    }

    const contentType = response.headers.get("Content-Type");
    if (!contentType?.startsWith("image/")) {
      throw new Error(`Invalid content type: ${contentType}`);
    }

    const imageBuffer = await response.arrayBuffer();
    console.log(`Fetched image size: ${imageBuffer.byteLength} bytes`);

    // Crop image to square
    const croppedBuffer = await cropImageToSquare(imageBuffer, size);
    console.log(`Cropped image size: ${croppedBuffer.length} bytes`);

    return new NextResponse(croppedBuffer, {
      status: 200,
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Length": croppedBuffer.length.toString(),
        "Cache-Control": "public, max-age=86400, s-maxage=31536000",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET",
        "Access-Control-Allow-Headers": "Content-Type",
        "X-Cropped": "true",
        "X-Final-Size": `${size}x${size}`,
      },
    });
  } catch (error) {
    console.error("Processing error:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      {
        error: "Failed to process image",
        details: errorMessage,
        url: imageUrl,
        timestamp: new Date().toISOString(),
      },
      {
        status: 500,
        headers: { "Access-Control-Allow-Origin": "*" },
      }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
    },
  });
}