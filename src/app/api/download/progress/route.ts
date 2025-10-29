import { NextResponse } from "next/server";

// User agent list for better compatibility
const userAgentList = [
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0.3 Safari/605.1.15",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
  "Mozilla/5.0 (Linux; Android 10; SM-G960U) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.77 Mobile Safari/537.36",
];

// Get random user agent
const getRandomUserAgent = () => {
  return userAgentList[Math.floor(Math.random() * userAgentList.length)];
};

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const processingId = searchParams.get("id");

    if (!processingId) {
      return NextResponse.json(
        {
          error: "Missing required parameter: id is required",
        },
        { status: 400 }
      );
    }

    const randomUserAgent = getRandomUserAgent();

    // Check progress with OceanSaver directly
    const progressResponse = await fetch(
      `https://p.savenow.to/ajax/progress.php?id=${processingId}`,
      {
        headers: {
          "User-Agent": randomUserAgent,
          Accept: "application/json, text/plain, */*",
          "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
          Referer: "https://ddownr.com/",
          Origin: "https://ddownr.com",
          Connection: "keep-alive",
          "Cache-Control": "max-age=0",
        },
      }
    );

    if (!progressResponse.ok) {
      throw new Error(
        `HTTP error! status: ${progressResponse.status} - ${progressResponse.statusText}`
      );
    }

    let progressData;
    try {
      progressData = await progressResponse.json();
    } catch (parseError) {
      const text = await progressResponse.text();
      throw new Error(
        `JSON parse error: ${
          parseError instanceof Error ? parseError.message : String(parseError)
        }. Response: ${text.substring(0, 200)}`
      );
    }

    // Check if download is finished
    if (progressData.text === "Finished" && progressData.download_url) {
      return NextResponse.json({
        success: true,
        status: "completed",
        download_url: progressData.download_url,
        progress: 100,
        message: "Download completed successfully",
      });
    }

    // Return current progress status
    return NextResponse.json({
      success: true,
      status: "processing",
      progress: progressData.progress || 50, // Default to 50% if no progress info
      message: progressData.text || "Processing...",
      download_url: null,
    });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error("Progress check API error:", errorMsg);

    return NextResponse.json(
      {
        success: false,
        status: "error",
        error: "Failed to check progress",
        details: errorMsg,
      },
      { status: 500 }
    );
  }
}
