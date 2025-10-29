import { NextResponse } from "next/server"

export const maxDuration = 60

// Fetch lyrics from LRCLib API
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

// OceanSaver API integration (imported from download route)
async function getOceanSaverDownload(videoUrl: string, includeLyrics: boolean = false) {
  try {
    console.log(`Initiating OceanSaver download for: ${videoUrl}`)
    
    // Extract video ID from URL
    const videoId = videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be') 
      ? videoUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/)?.[1]
      : videoUrl

    if (!videoId) {
      throw new Error('Invalid YouTube URL or video ID')
    }

    // Step 1: Initiate download with OceanSaver
    const initialResponse = await fetch(
      `https://p.oceansaver.in/ajax/download.php?format=m4a&url=https://www.youtube.com/watch?v=${videoId}`
    )
    
    if (!initialResponse.ok) {
      throw new Error(`HTTP error! status: ${initialResponse.status} - ${initialResponse.statusText}`)
    }
    
    let initialData
    try {
      initialData = await initialResponse.json()
    } catch (parseError) {
      const text = await initialResponse.text()
      throw new Error(`JSON parse error: ${parseError instanceof Error ? parseError.message : String(parseError)}. Response: ${text.substring(0, 200)}`)
    }
    
    if (!initialData.success || !initialData.id) {
      throw new Error(`Failed to initiate download process. Response: ${JSON.stringify(initialData)}`)
    }
    
    const downloadId = initialData.id
    const songInfo = initialData.info || {}
    
    // Step 2: Poll for progress until download is ready
    let attempts = 0
    const maxAttempts = 20 // Reduced for faster response
    
    while (attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 1000))
      attempts++
      
      try {
        const progressResponse = await fetch(
          `https://p.oceansaver.in/ajax/progress.php?id=${downloadId}`
        )
        
        if (!progressResponse.ok) {
          console.log(`Progress check failed! status: ${progressResponse.status}`)
          continue
        }
        
        let progressData
        try {
          progressData = await progressResponse.json()
        } catch (parseError) {
          console.log(`Progress JSON parse error:`, parseError)
          continue
        }
        
        if (progressData.text === "Finished" && progressData.download_url) {
          return {
            success: true,
            download_url: progressData.download_url,
            song_info: {
              title: songInfo.title || "Unknown Title",
              image: songInfo.image || "",
              video_id: videoId,
              format: "m4a"
            },
            source: "oceansaver",
            processing_id: downloadId
          }
        }
        
        if (progressData.success === 0 || progressData.text === "Error") {
          throw new Error(`Download process failed. Status: ${JSON.stringify(progressData)}`)
        }
        
      } catch (progressError) {
        console.log(`Progress check error:`, progressError)
      }
    }
    
    throw new Error(`Timeout waiting for download after ${maxAttempts} seconds`)
    
  } catch (error) {
    console.error(`OceanSaver API failed:`, error)
    throw error
  }
}

interface Song {
  id: string
  name: string
  artist: string
  artists: {
    primary: Array<{
      id: string
      name: string
      role: string
      image: Array<{ quality: string; url: string }>
    }>
  }
  image: Array<{ quality: string; url: string }>
  downloadUrl: Array<{ quality: string; url: string }>
  album: { name: string }
  duration?: string
  year?: number
  isExplicit?: boolean
  url?: string
  type?: 'music' | 'video'
  viewCount?: string
  publishedTime?: string
}

// Helper function to get video data from editorchoice API
async function getVideoDataFromEditorChoice(videoId: string) {
  try {
    console.log(`Fetching video data from editorchoice API for ID: ${videoId}`)
    
    const response = await fetch(`https://editorchoice.apps.dj/ytmtrack?videoid=${videoId}`, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    })
    
    if (!response.ok) {
      throw new Error(`EditorChoice API failed: ${response.status}`)
    }
    
    const data = await response.json()
    console.log(`EditorChoice API response:`, data)
    
    if (!data.results?.result?.[0]) {
      throw new Error('No video data found in EditorChoice API response')
    }
    
    return data.results.result[0]
  } catch (error) {
    console.error(`EditorChoice API error:`, error)
    throw error
  }
}

// Helper function to determine if content is music or video
function determineContentType(title: string, channelName: string): 'music' | 'video' {
  const musicKeywords = [
    'official music video', 'official video', 'lyric video', 'lyrics',
    'audio', 'song', 'album', 'single', 'track', 'remix', 'cover',
    'music', 'soundtrack', 'ost', 'theme song'
  ]
  
  const musicChannelKeywords = [
    'music', 'records', 'entertainment', 'vevo', 'official',
    'label', 'sounds', 'audio'
  ]
  
  const titleLower = title.toLowerCase()
  const channelLower = channelName.toLowerCase()
  
  // Check if title contains music-related keywords
  const hasMusicTitle = musicKeywords.some(keyword => titleLower.includes(keyword))
  
  // Check if channel name suggests music content
  const hasMusicChannel = musicChannelKeywords.some(keyword => channelLower.includes(keyword))
  
  // Additional heuristics
  const hasArtistSeparator = title.includes(' - ') || title.includes(' | ')
  const hasParenthesesWithMusicTerms = /\((official|music|video|audio|lyric|lyrics)\)/i.test(title)
  
  if (hasMusicTitle || hasMusicChannel || hasArtistSeparator || hasParenthesesWithMusicTerms) {
    return 'music'
  }
  
  return 'video'
}

// Helper function to process thumbnail URL for music content (crop to square)
function processThumbnailUrl(url: string, contentType: 'music' | 'video'): string {
  if (contentType === 'video') {
    return url // Leave video thumbnails as-is
  }
  
  // For music content, we'll add a query parameter to indicate it should be cropped
  // The actual cropping will be handled by the proxy-image API
  return url
}

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const startTime = Date.now()
  
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const includeDownload = searchParams.get("download") === "true"
    
    if (!id) {
      return NextResponse.json({ error: "Song ID is required" }, { status: 400 })
    }

    console.log(`[${new Date().toISOString()}] Fetching song details for ID: ${id}`)

    // Get data from EditorChoice API
    let songData: Song | null = null
    let contentType: 'music' | 'video' = 'video'
    
    try {
      const editorChoiceData = await getVideoDataFromEditorChoice(id)
      
      // Determine content type
      contentType = determineContentType(editorChoiceData.title, editorChoiceData.channel.name)
      
      // Extract artist from title or channel
      let artist = "Unknown Artist"
      let artistName = editorChoiceData.channel.name
      
      // Try to extract artist from title (format: "Artist - Song" or "Artist | Song")
      const titleParts = editorChoiceData.title.split(/[-|]/)
      if (titleParts.length >= 2) {
        artist = titleParts[0].trim()
        // Remove common suffixes from artist name
        artist = artist.replace(/\s*-\s*Topic$/i, '').trim()
      } else {
        artist = artistName.replace(/\s*-\s*Topic$/i, '').trim()
      }
      
      // Process thumbnails
      const processedThumbnails = editorChoiceData.thumbnails?.map((thumb: any) => ({
        quality: thumb.width > 500 ? "high" : thumb.width > 300 ? "medium" : "low",
        url: processThumbnailUrl(thumb.url, contentType)
      })) || [{ quality: "medium", url: "/placeholder.jpg" }]
      console.log(`Processed thumbnails:`, processedThumbnails)
      
      songData = {
        id: editorChoiceData.id,
        name: editorChoiceData.title,
        artist,
        artists: {
          primary: [{
            id: editorChoiceData.channel.id,
            name: artist,
            role: "primary",
            image: editorChoiceData.channel.thumbnails || [{ quality: "medium", url: "" }]
          }]
        },
        image: processedThumbnails,
        downloadUrl: [
          { quality: "high", url: `https://music.youtube.com/watch?v=${id}` },
          { quality: "medium", url: `https://music.youtube.com/watch?v=${id}` },
          { quality: "low", url: `https://music.youtube.com/watch?v=${id}` }
        ],
        album: {
          name: contentType === 'music' ? (titleParts.length >= 2 ? titleParts.slice(1).join(' ').trim() : editorChoiceData.title) : "Unknown Album"
        },
        duration: editorChoiceData.duration || "0:00",
        year: new Date().getFullYear(),
        isExplicit: false,
        url: editorChoiceData.link,
        type: contentType,
        viewCount: editorChoiceData.viewCount?.text,
        publishedTime: editorChoiceData.publishedTime
      }
      
      console.log(`Successfully fetched data from EditorChoice API (${contentType} content)`)
      
    } catch (editorChoiceError) {
      console.warn("EditorChoice API failed, using basic fallback data:", editorChoiceError)
      
      // Fallback with basic data structure
      songData = {
        id,
        name: "Unknown Title",
        artist: "Unknown Artist",
        artists: {
          primary: [{
            id: "",
            name: "Unknown Artist",
            role: "primary",
            image: [{ quality: "medium", url: "/placeholder.jpg" }]
          }]
        },
        image: [{ quality: "medium", url: "/placeholder.jpg" }],
        downloadUrl: [
          { quality: "high", url: `https://music.youtube.com/watch?v=${id}` },
          { quality: "medium", url: `https://music.youtube.com/watch?v=${id}` },
          { quality: "low", url: `https://music.youtube.com/watch?v=${id}` }
        ],
        album: { name: "Unknown Album" },
        duration: "0:00",
        year: new Date().getFullYear(),
        isExplicit: false,
        url: `https://music.youtube.com/watch?v=${id}`,
        type: 'video' as 'music' | 'video'
      }
    }

    let result: any = songData
    
    // Fetch lyrics for the song
    let lyricsData = null
    if (songData) {
      try {
        console.log(`Fetching lyrics for: "${songData.name}" by "${songData.artist}"`)
        lyricsData = await fetchLyrics(songData.name, songData.artist)
      } catch (lyricsError) {
        console.warn("Failed to fetch lyrics:", lyricsError)
        lyricsData = {
          syncedLyrics: "",
          plainLyrics: "",
          hasLyrics: false,
          lyricsError: lyricsError instanceof Error ? lyricsError.message : String(lyricsError)
        }
      }
    }
    
    // If download is requested, add download functionality
    if (includeDownload && songData) {
      try {
        console.log(`Including download data for ${id}`)
        
        // Add download functionality from the original download route
        const downloadResult = await getOceanSaverDownload(`https://www.youtube.com/watch?v=${id}`, false) // Don't include lyrics here since we fetch them separately
        
        result = {
          ...songData,
          lyrics: lyricsData,
          download: downloadResult,
          downloadAvailable: true
        }
        
        console.log(`Download data added successfully`)
        
      } catch (downloadError) {
        console.warn("Download failed, returning song data without download:", downloadError)
        result = {
          ...songData,
          lyrics: lyricsData,
          download: null,
          downloadAvailable: false,
          downloadError: downloadError instanceof Error ? downloadError.message : String(downloadError)
        }
      }
    } else {
      // Include lyrics in the result even if download is not requested
      result = {
        ...songData,
        lyrics: lyricsData
      }
    }

    const processingTime = Date.now() - startTime
    console.log(`Successfully processed song ${id} in ${processingTime}ms`)

    return NextResponse.json({
      ...result,
      processingTime,
      source: songData === null ? 'fallback' : 'api'
    })
    
  } catch (error) {
    const processingTime = Date.now() - startTime
    // Access id safely
    const id = params?.id || "unknown"
    console.error(`Search by ID error for ${id} (${processingTime}ms):`, error)
    return NextResponse.json(
      {
        error: "An error occurred while fetching song details",
        details: error instanceof Error ? error.message : String(error),
        id,
        processingTime
      },
      { status: 500 },
    )
  }
}

