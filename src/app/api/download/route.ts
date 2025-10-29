import { NextResponse } from "next/server"

export const maxDuration = 60

const userAgentList = [
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0.3 Safari/605.1.15",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
  "Mozilla/5.0 (Linux; Android 10; SM-G960U) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.77 Mobile Safari/537.36"
]

// Get random user agent
const getRandomUserAgent = () => {
  return userAgentList[Math.floor(Math.random() * userAgentList.length)]
}


// Fetch lyrics from LRCLib API (copied from song/[id] route)
async function fetchLyrics(title: string, author: string) {
  try {
    // Clean up track name and artist name to improve lyrics search accuracy
    const cleanTrackName = (name: string): string => {
      return name
        // Remove content in parentheses (including nested ones)
        .replace(/\([^)]*\)/g, '')
        // Remove content in square brackets
        .replace(/\[[^\]]*\]/g, '')
        // Remove "feat.", "featuring", "ft." and everything after
        .replace(/\s*(feat\.?|featuring|ft\.?).*$/i, '')
        // Remove "with" and everything after
        .replace(/\s*with\s+.*$/i, '')
        // Remove "- Topic" from artist names (common YouTube auto-generated channels)
        .replace(/\s*-\s*Topic\s*$/i, '')
        // Remove extra whitespace and trim
        .replace(/\s+/g, ' ')
        .trim()
    }

    const cleanedTrackName = cleanTrackName(title)
    const cleanedArtistName = cleanTrackName(author)

    console.log(`Fetching lyrics for: "${cleanedTrackName}" by "${cleanedArtistName}"`)

    const lyricsResponse = await fetch(
      `https://lrclib.net/api/get?track_name=${encodeURIComponent(title)}&artist_name=${encodeURIComponent(cleanedArtistName)}`
    )
    
    if (!lyricsResponse.ok) {
      console.log(`LRCLib API failed: ${lyricsResponse.status}`)
      return {
        syncedLyrics: "",
        plainLyrics: "",
        hasLyrics: false,
        lyricsError: `API returned ${lyricsResponse.status}`,
        error: `Failed to fetch lyrics for ${lyricsResponse.statusText}`
      }
    }
    
    const lyricsData = await lyricsResponse.json()
    
    const syncedLyrics = lyricsData?.syncedLyrics || ""
    const plainLyrics = lyricsData?.plainLyrics || ""
    const hasLyrics = !!(syncedLyrics || plainLyrics)

    console.log(`Lyrics fetched - Synced: ${!!syncedLyrics}, Plain: ${!!plainLyrics}`)

    return {
      syncedLyrics,
      plainLyrics,
      hasLyrics,
      originalTrackQuery: cleanedTrackName,
      originalArtistQuery: cleanedArtistName,
      cleanedTrackQuery: cleanedTrackName,
      cleanedArtistQuery: cleanedArtistName
    }
  } catch (error) {
    console.error("Error fetching lyrics:", error)
    return {
      syncedLyrics: "",
      plainLyrics: "",
      hasLyrics: false,
      lyricsError: error instanceof Error ? error.message : String(error)
    }
  }
}

// OceanSaver API integration - Initiate download only
async function initiateOceanSaverDownload(videoUrl: string, format: string = 'm4a', title?: string, artist?: string) {
  try {
    console.log(`Initiating OceanSaver download for: ${videoUrl} in format: ${format}`)
    
    // Extract video ID from URL
    const videoId = videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be') 
      ? videoUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/)?.[1]
      : videoUrl

    if (!videoId) {
      throw new Error('Invalid YouTube URL or video ID')
    }

    const randomUserAgent = getRandomUserAgent()
    
    // Initiate download with OceanSaver with improved headers and API endpoint
    const initialResponse = await fetch(
      `https://p.savenow.to/ajax/download.php?copyright=0&format=${format}&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&api=dfcb6d76f2f6a9894gjkege8a4ab232222`,
      {
        headers: {
          'User-Agent': randomUserAgent,
          'Accept': 'application/json, text/plain, */*',
          'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
          'Referer': 'https://ddownr.com/',
          'Origin': 'https://ddownr.com',
          'Connection': 'keep-alive',
          'Cache-Control': 'max-age=0'
        }
      }
    )
    
    let initialData
    try {
      initialData = await initialResponse.json()
    } catch (parseError) {
      const text = await initialResponse.text()
      throw new Error(`JSON parse error: ${parseError instanceof Error ? parseError.message : String(parseError)}. Response: ${text.substring(0, 200)}`)
    }
    
    console.log(`OceanSaver initial response:`, initialData)
    
    if (!initialData.success) {
      // Throw an error with the OceanSaver message so it gets handled properly
      throw new Error(initialData.message || 'Failed to initiate download process')
    }
    
    if (!initialData.id) {
      throw new Error(`Failed to initiate download process. Response: ${JSON.stringify(initialData)}`)
    }
    
    const downloadId = initialData.id
    const songInfo = initialData.info || {}
    
    console.log(`OceanSaver download ID: ${downloadId}`)
    console.log(`Song info:`, songInfo)

    // Fetch lyrics if title and artist are provided
    let lyricsData: any = {
      hasLyrics: false,
      plainLyrics: null,
      syncedLyrics: null
    }

    if (title && artist) {
      try {
        console.log(`Fetching lyrics for: "${title}" by "${artist}"`)
        lyricsData = await fetchLyrics(title, artist)
      } catch (lyricsError) {
        console.warn("Failed to fetch lyrics:", lyricsError)
        lyricsData = {
          syncedLyrics: null,
          plainLyrics: null,
          hasLyrics: false,
          lyricsError: lyricsError instanceof Error ? lyricsError.message : String(lyricsError)
        }
      }
    }
    
    return {
      success: true,
      processing_id: downloadId,
      song_info: {
        title: songInfo.title || title || "Unknown Title",
        image: songInfo.image || "",
        video_id: videoId,
        format: format
      },
      source: "oceansaver",
      lyrics: lyricsData
    }
    
  } catch (error) {
    console.error(`OceanSaver API failed:`, error)
    throw error
  }
}

export async function GET(request: Request) {
  const startTime = Date.now()
  
  try {
    const { searchParams } = new URL(request.url)
    const videoUrl = searchParams.get("url") || searchParams.get("video_url")
    const videoId = searchParams.get("id") || searchParams.get("video_id")
    const format = searchParams.get("format") || "m4a"
    const title = searchParams.get("title")
    const artist = searchParams.get("artist")
    
    if (!videoUrl && !videoId) {
      return NextResponse.json({ 
        error: "Missing required parameter: url or video_id is required" 
      }, { status: 400 })
    }
    
    const urlToProcess = videoUrl || `https://www.youtube.com/watch?v=${videoId}`
    
    console.log(`Initiating OceanSaver download for: ${urlToProcess} with format: ${format}`)
    if (title && artist) {
      console.log(`Song info provided - Title: "${title}", Artist: "${artist}"`)
    }
    
    const result = await initiateOceanSaverDownload(urlToProcess, format, title || undefined, artist || undefined)
    const totalTime = Date.now() - startTime
    
    return NextResponse.json({
      ...result,
      processingTime: totalTime
    })

  } catch (error) {
    const totalTime = Date.now() - startTime
    const errorMsg = error instanceof Error ? error.message : String(error)
    console.error("Download initiation API error:", errorMsg)
    
    // Check if this is an OceanSaver specific error (format not available, etc.)
    if (errorMsg.includes('format is currently not available') || 
        errorMsg.includes('This format is currently not available') ||
        errorMsg.includes('Failed to initiate download process')) {
      return NextResponse.json({
        success: false,
        message: errorMsg,
        source: "oceansaver",
        processingTime: totalTime
      }, { status: 400 })
    }
    
    return NextResponse.json({
      error: "Download initiation failed",
      details: errorMsg,
      processingTime: totalTime
    }, { status: 500 })
  }
}

