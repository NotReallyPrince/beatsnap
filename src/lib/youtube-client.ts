import { Innertube, UniversalCache } from "youtubei.js"

// Cache for storing the YouTube client instance
let youtubeClientCache: {
  client: Innertube
  timestamp: number
} | null = null

const CLIENT_CACHE_DURATION = 60 * 60 * 1000 // 1 hour in milliseconds

async function createYouTubeClient(): Promise<Innertube> {
  try {
    // Simple base URL determination
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 
                   (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
    
    const poTokenUrl = `${baseUrl}/api/po-token`;
    const poTokenUsageUrl = `${baseUrl}/api/po-token/usage`;

    // Try to get po_token and visitor_data from our API
    let poToken: string | undefined;
    let visitorData: string | undefined;

    try {
      const response = await fetch(poTokenUrl)
      
      if (response.ok) {
        const tokens = await response.json()
        poToken = tokens.poToken
        visitorData = tokens.visitorData

        console.log("Using tokens:", {
          poToken: poToken ? `${poToken.substring(0, 10)}...` : "none",
          visitorData: visitorData ? `${visitorData.substring(0, 10)}...` : "none",
        })

        // Increment usage counter
        try {
          await fetch(poTokenUsageUrl, {
            method: "POST",
          })
        } catch (error) {
          // Ignore usage tracking errors
          console.warn("Failed to track usage:", error)
        }
      } else {
        console.warn("Failed to get tokens from API, creating client without tokens")
      }
    } catch (error) {
      console.warn("Error fetching tokens, creating client without tokens:", error)
    }

    // Create Innertube instance with or without tokens
    const clientConfig: any = {
      cache: new UniversalCache(false),
      generate_session_locally: true,
      fetch: fetch,
    }

    if (poToken && visitorData) {
      clientConfig.po_token = poToken
      clientConfig.visitor_data = visitorData
    }

    const youtube = await Innertube.create(clientConfig)

    return youtube
  } catch (error) {
    console.error("Error creating YouTube client:", error)

    // Fallback: create minimal client
    console.log("Creating minimal fallback YouTube client...")
    const youtube = await Innertube.create({
      cache: new UniversalCache(false),
      generate_session_locally: true,
      fetch: fetch,
    })

    return youtube
  }
}

export async function getYouTubeClient(): Promise<Innertube> {
  // Check if we have a valid cached client
  if (youtubeClientCache && Date.now() - youtubeClientCache.timestamp < CLIENT_CACHE_DURATION) {
    return youtubeClientCache.client
  }

  // Create new client
  const client = await createYouTubeClient()

  // Cache the client
  youtubeClientCache = {
    client,
    timestamp: Date.now(),
  }

  return client
}

// Function to refresh the client manually
export async function refreshYouTubeClient(): Promise<Innertube> {
  // Clear cache
  youtubeClientCache = null

  // Create new client
  return getYouTubeClient()
}
