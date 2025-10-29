import { NextResponse } from "next/server"

export const maxDuration = 60

// Cache for storing tokens to avoid frequent requests
let tokenCache: {
  poToken: string
  visitorData: string
  timestamp: number
} | null = null

const CACHE_DURATION = 30 * 60 * 1000 // 30 minutes in milliseconds

/**
 * Helper function to create a basic Innertube instance for visitor data
 * This avoids circular dependency with the main youtube-client
 */
async function createBasicYouTubeClient() {
  const { Innertube } = await import("youtubei.js")
  const { JSDOM } = await import("jsdom")
  
  // Set up DOM environment for youtubei.js
  const dom = new JSDOM()
  const originalWindow = global.window
  const originalDocument = global.document

  try {
    // Temporarily assign DOM globals
    Object.assign(global, {
      window: dom.window,
      document: dom.window.document,
    })

    return await Innertube.create({ 
      retrieve_player: false,
      generate_session_locally: true,
      fetch: fetch,
    })
  } finally {
    // Restore original globals
    if (originalWindow) {
      global.window = originalWindow
    } else {
      delete (global as any).window
    }

    if (originalDocument) {
      global.document = originalDocument
    } else {
      delete (global as any).document
    }
  }
}

/**
 * Generates po_token and visitor_data using bgutils-js and YouTube's challenge system
 * Falls back to basic visitor data extraction if token generation fails
 */
async function generatePoToken() {
  try {
    // Dynamic imports for Node.js modules that need to be loaded at runtime
    const { BG } = await import("bgutils-js")
    const { JSDOM } = await import("jsdom")

    const requestKey = "O43z0dpjhgX20SCx4KAo"

    // Set up the simulated DOM
    const dom = new JSDOM()

    // Assign DOM globals (be careful with this in Next.js)
    const originalWindow = global.window
    const originalDocument = global.document

    try {
      // Temporarily assign DOM globals
      Object.assign(global, {
        window: dom.window,
        document: dom.window.document,
      })

      // Create a new Innertube instance to obtain fresh visitorData
      const innertube = await createBasicYouTubeClient()
      const visitorData = innertube.session.context.client.visitorData

      if (!visitorData) {
        throw new Error("Could not get visitor data")
      }

      // Build the BG configuration
      const bgConfig = {
        fetch: (input: RequestInfo | URL, init?: RequestInit) => fetch(input, init),
        globalObj: global,
        identifier: visitorData,
        requestKey,
      }

      // Create the BG challenge
      const bgChallenge = await BG.Challenge.create(bgConfig)
      if (!bgChallenge) {
        throw new Error("Could not get challenge")
      }

      // Execute the interpreter code
      const interpreterJavascript = bgChallenge.interpreterJavascript.privateDoNotAccessOrElseSafeScriptWrappedValue

      if (interpreterJavascript) {
        new Function(interpreterJavascript)()
      } else {
        throw new Error("Could not load VM")
      }

      // Generate the poToken
      const poTokenResult = await BG.PoToken.generate({
        program: bgChallenge.program,
        globalName: bgChallenge.globalName,
        bgConfig,
      })

      return {
        visitorData,
        poToken: poTokenResult.poToken,
        timestamp: Date.now(),
      }
    } finally {
      // Restore original globals
      if (originalWindow) {
        global.window = originalWindow
      } else {
        delete (global as any).window
      }

      if (originalDocument) {
        global.document = originalDocument
      } else {
        delete (global as any).document
      }
    }
  } catch (error) {
    console.error("Error generating po_token:", error)

    // Enhanced fallback: try to get visitor data from a basic client
    try {
      const basicClient = await createBasicYouTubeClient()
      const fallbackVisitorData = basicClient.session.context.client.visitorData

      return {
        poToken: generateFallbackPoToken(),
        visitorData: fallbackVisitorData || generateFallbackVisitorData(),
        timestamp: Date.now(),
      }
    } catch (fallbackError) {
      console.error("Fallback visitor data generation failed:", fallbackError)
      
      // Final fallback to random generation
      return {
        poToken: generateFallbackPoToken(),
        visitorData: generateFallbackVisitorData(),
        timestamp: Date.now(),
      }
    }
  }
}

function generateFallbackPoToken(): string {
  // Generate a fallback po_token
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
  let result = ""
  for (let i = 0; i < 164; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

function generateFallbackVisitorData(): string {
  // Generate a fallback visitor data string
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
  let result = "Cgt"
  for (let i = 0; i < 19; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

export async function GET(request: Request) {
  try {
    // Check if we have valid cached tokens
    if (tokenCache && Date.now() - tokenCache.timestamp < CACHE_DURATION) {
      return NextResponse.json({
        poToken: tokenCache.poToken,
        visitorData: tokenCache.visitorData,
        cached: true,
      })
    }

    // Generate new tokens
    const tokens = await generatePoToken()

    // Cache the tokens
    tokenCache = tokens

    return NextResponse.json({
      poToken: tokens.poToken,
      visitorData: tokens.visitorData,
      cached: false,
    })
  } catch (error) {
    console.error("Po-token API error:", error)
    return NextResponse.json(
      {
        error: "Failed to generate po_token and visitor_data",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}

// Optional: Add a POST method to manually refresh tokens
export async function POST(request: Request) {
  try {
    // Force regenerate tokens
    const tokens = await generatePoToken()

    // Update cache
    tokenCache = tokens

    return NextResponse.json({
      poToken: tokens.poToken,
      visitorData: tokens.visitorData,
      refreshed: true,
    })
  } catch (error) {
    console.error("Po-token refresh error:", error)
    return NextResponse.json(
      {
        error: "Failed to refresh po_token and visitor_data",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
