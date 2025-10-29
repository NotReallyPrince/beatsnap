
import { NextResponse } from "next/server"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get("query")
    if (!query || query.trim().length === 0) {
      return NextResponse.json({ error: "Query is required" }, { status: 400 })
    }

    // Use YouTube's public suggestion endpoint
    let suggestions: string[] = []
    try {
      const endpoint = `https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=${encodeURIComponent(query)}`
      const response = await fetch(endpoint)
      if (response.ok) {
        const data = await response.json()
        if (Array.isArray(data) && Array.isArray(data[1])) {
          suggestions = data[1].filter((s: any) => typeof s === 'string')
        }
      }
    } catch (error) {
      console.warn("Failed to fetch suggestions:", error)
    }

    return NextResponse.json({ suggestions })
  } catch (error) {
    console.error("Suggestion error:", error)
    return NextResponse.json(
      {
        error: "An error occurred while fetching suggestions",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
