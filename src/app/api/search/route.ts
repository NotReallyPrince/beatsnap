import { NextResponse } from "next/server"
import { getYouTubeClient } from "@/lib/youtube-client"

export const maxDuration = 60

interface SearchResult {
  id: string
  title: string
  artist: string
  artists?: string[]
  album?: string
  duration: string
  thumbnail: string
  url: string
  type: 'music' | 'video' | 'album' | 'playlist' | 'artist'
  year?: number
  description?: string
  videoCount?: number
  subscriberCount?: string
  isExplicit?: boolean
}

interface SearchResponse {
  songs: SearchResult[]
  videos: SearchResult[]
  albums: SearchResult[]
  playlists: SearchResult[]
  artists: SearchResult[]
  total: number
}

// Helper function to extract artist information
function extractArtists(item: any): { artist: string; artists: string[] } {
  const artists: string[] = []
  let primaryArtist = "Unknown Artist"

  if (item.artists && Array.isArray(item.artists) && item.artists.length > 0) {
    const extractedArtists = item.artists.map((a: any) => {
      const name = a.name || a.text || String(a)
      return name
    }).filter(Boolean)
    artists.push(...extractedArtists)
  } else if (item.author) { 
    const authorName = item.author.name || item.author.text || String(item.author)
    if (authorName) {
      artists.push(authorName)
    }
  } else if (item.basic_info?.author) {
    artists.push(item.basic_info.author)
  } else if (item.flex_columns && Array.isArray(item.flex_columns)) {
    // Look for artist information in flex_columns
    // Usually the second flex_column contains the artist
    for (let i = 0; i < item.flex_columns.length; i++) {
      const column = item.flex_columns[i]
      
      if (column?.title?.runs && Array.isArray(column.title.runs)) {
        const artistRuns = column.title.runs
          .filter((run: any) => {
            const hasText = run.text && typeof run.text === 'string'
            const isNotTitle = i > 0 // Skip first column as it's usually the title
            const isNotDuration = !run.text.includes(':') // Filter out duration (e.g., "4:56")
            const isNotMetadata = !run.text.includes('•') && !run.text.includes('???') && run.text.trim() !== ''
            const isNotTooShort = run.text.trim().length > 2 // Filter out very short texts
            return hasText && isNotTitle && isNotDuration && isNotMetadata && isNotTooShort
          })
          .map((run: any) => run.text.trim())
          .filter(Boolean)
        
        if (artistRuns.length > 0) {
          // Only take the first valid artist from the flex column
          artists.push(artistRuns[0])
          break // Found artists, no need to check other columns
        }
      }
    }
  } else if (item.subtitle?.runs) {
    // Extract artists from subtitle runs
    const subtitleArtists = item.subtitle.runs
      .filter((run: any) => {
        const hasText = run.text && typeof run.text === 'string'
        const notMetadata = !run.text.includes('•') && !run.text.includes('views')
        return hasText && notMetadata
      })
      .map((run: any) => run.text.trim())
      .filter(Boolean)
    artists.push(...subtitleArtists)
  }

  if (artists.length > 0) {
    primaryArtist = artists[0]
  }

  return { artist: primaryArtist, artists: [...new Set(artists)] }
}

// Helper function to process music results (songs)
function processMusicResults(results: any[]): SearchResult[] {
  if (!Array.isArray(results)) return []
  
  return results.map((item) => {
    const { artist, artists } = extractArtists(item)
    
    return {
      id: item.id || item.basic_info?.id || '',
      title: item.title?.text || item.basic_info?.title || item.title || "Unknown Title",
      artist,
      artists,
      album: item.album?.name || item.album?.text || null,
      duration: item.duration?.text || item.basic_info?.duration?.text || "0:00",
      thumbnail: item.thumbnails?.[0]?.url || item.basic_info?.thumbnail?.[0]?.url || "",
      url: `https://music.youtube.com/watch?v=${item.id || item.basic_info?.id}`,
      type: 'music' as const,
      year: item.year || item.album?.year || null,
      isExplicit: item.badges?.some((badge: any) => badge.label === 'Explicit') || false
    }
  }).filter(item => item.id)
}

// Helper function to process video results
function processVideoResults(results: any[]): SearchResult[] {
  if (!Array.isArray(results)) return []
  
  return results.map((item) => {
    const { artist, artists } = extractArtists(item)
    
    return {
      id: item.id || item.basic_info?.id || '',
      title: item.title?.text || item.basic_info?.title || item.title || "Unknown Title",
      artist,
      artists,
      duration: item.duration?.text || item.basic_info?.duration?.text || "0:00",
      thumbnail: item.thumbnails?.[0]?.url || item.basic_info?.thumbnail?.[0]?.url || "",
      url: `https://www.youtube.com/watch?v=${item.id || item.basic_info?.id}`,
      type: 'video' as const,
      description: item.description?.text || item.snippet?.text || null
    }
  }).filter(item => item.id)
}

// Helper function to process album results
function processAlbumResults(results: any[]): SearchResult[] {
  if (!Array.isArray(results)) return []
  
  return results.map((item) => {
    const { artist, artists } = extractArtists(item)
    
    return {
      id: item.id || item.basic_info?.id || '',
      title: item.title?.text || item.basic_info?.title || item.title || "Unknown Album",
      artist,
      artists,
      duration: "Album",
      thumbnail: item.thumbnails?.[0]?.url || item.basic_info?.thumbnail?.[0]?.url || "",
      url: `https://music.youtube.com/browse/${item.id || item.basic_info?.id}`,
      type: 'album' as const,
      year: item.year || null,
      description: item.subtitle?.text || null
    }
  }).filter(item => item.id)
}

// Helper function to process playlist results
function processPlaylistResults(results: any[]): SearchResult[] {
  if (!Array.isArray(results)) return []
  
  return results.map((item) => {
    const { artist, artists } = extractArtists(item)
    
    return {
      id: item.id || item.basic_info?.id || '',
      title: item.title?.text || item.basic_info?.title || item.title || "Unknown Playlist",
      artist,
      artists,
      duration: "Playlist",
      thumbnail: item.thumbnails?.[0]?.url || item.basic_info?.thumbnail?.[0]?.url || "",
      url: `https://music.youtube.com/playlist?list=${item.id || item.basic_info?.id}`,
      type: 'playlist' as const,
      videoCount: item.video_count || item.song_count || null,
      description: item.subtitle?.text || null
    }
  }).filter(item => item.id)
}

// Helper function to process artist results
function processArtistResults(results: any[]): SearchResult[] {
  if (!Array.isArray(results)) return []
  
  return results.map((item) => {
    return {
      id: item.id || item.basic_info?.id || '',
      title: item.title?.text || item.basic_info?.title || item.title || "Unknown Artist",
      artist: item.title?.text || item.basic_info?.title || item.title || "Unknown Artist",
      artists: [item.title?.text || item.basic_info?.title || item.title || "Unknown Artist"],
      duration: "Artist",
      thumbnail: item.thumbnails?.[0]?.url || item.basic_info?.thumbnail?.[0]?.url || "",
      url: `https://music.youtube.com/channel/${item.id || item.basic_info?.id}`,
      type: 'artist' as const,
      subscriberCount: item.subscribers?.text || null,
      description: item.subtitle?.text || null
    }
  }).filter(item => item.id)
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get("query")
    const searchType = searchParams.get("type") || 'all' // 'all', 'music', 'video', 'album', 'playlist', 'artist'
    
    if (!query) {
      return NextResponse.json({ error: "Query is required" }, { status: 400 })
    }

    const youtube = await getYouTubeClient()
    
    let songs: SearchResult[] = []
    let videos: SearchResult[] = []
    let albums: SearchResult[] = []
    let playlists: SearchResult[] = []
    let artists: SearchResult[] = []

    // Search YouTube Music if requested
    if (youtube.music && (searchType === 'all' || searchType === 'music' || searchType === 'album' || searchType === 'playlist' || searchType === 'artist' || searchType === 'video')) {
      try {
        console.log("Searching YouTube Music...")
        
        // Search for songs
        if (searchType === 'all' || searchType === 'music') {
          try {
            const musicSearch = await youtube.music.search(query, { type: "song" })
            if (musicSearch.songs && musicSearch.songs.contents) {
              songs = processMusicResults(musicSearch.songs.contents)
            }
            console.log(`Found ${songs.length} songs`)
          } catch (error) {
            console.warn("Failed to search songs:", error)
          }
        }

        // Search for albums
        if (searchType === 'all' || searchType === 'album') {
          try {
            const albumSearch = await youtube.music.search(query, { type: "album" })
            if (albumSearch.albums && albumSearch.albums.contents) {
              albums = processAlbumResults(albumSearch.albums.contents)
            }
            console.log(`Found ${albums.length} albums`)
          } catch (error) {
            console.warn("Failed to search albums:", error)
          }
        }

        // Search for playlists
        if (searchType === 'all' || searchType === 'playlist') {
          try {
            const playlistSearch = await youtube.music.search(query, { type: "playlist" })
            if (playlistSearch.playlists && playlistSearch.playlists.contents) {
              playlists = processPlaylistResults(playlistSearch.playlists.contents)
            }
            console.log(`Found ${playlists.length} playlists`)
          } catch (error) {
            console.warn("Failed to search playlists:", error)
          }
        }

        // Search for artists
        if (searchType === 'all' || searchType === 'artist') {
          try {
            const artistSearch = await youtube.music.search(query, { type: "artist" })
            if (artistSearch.artists && artistSearch.artists.contents) {
              artists = processArtistResults(artistSearch.artists.contents)
            }
            console.log(`Found ${artists.length} artists`)
          } catch (error) {
            console.warn("Failed to search artists:", error)
          }
        }

        // Search for videos in YouTube Music
        if (searchType === 'all' || searchType === 'video') {
          try {
            const videoSearch = await youtube.music.search(query, { type: "video" })
            if (videoSearch.videos && videoSearch.videos.contents) {
              const musicVideos = processVideoResults(videoSearch.videos.contents)
              videos.push(...musicVideos)
            }
            console.log(`Found ${videos.length} music videos`)
          } catch (error) {
            console.warn("Failed to search music videos:", error)
          }
        }

      } catch (error) {
        console.error("YouTube Music search failed:", error)
      }
    }

    // Search regular YouTube videos if requested
    if (searchType === 'all' || searchType === 'video') {
      try {
        console.log("Searching YouTube videos...")
        const videoSearch = await youtube.search(query, { type: "video" })
        
        let videoResults: any[] = []
        if (Array.isArray(videoSearch.videos)) {
          videoResults = videoSearch.videos
        } else if (Array.isArray((videoSearch as any).contents)) {
          for (const shelf of (videoSearch as any).contents) {
            if (shelf.contents && Array.isArray(shelf.contents)) {
              videoResults.push(...shelf.contents)
            }
          }
        }

        const regularVideos = processVideoResults(videoResults)
        videos.push(...regularVideos)
        console.log(`Found ${regularVideos.length} regular videos`)
      } catch (error) {
        console.error("YouTube video search failed:", error)
      }
    }

    // Remove duplicates from videos array
    const uniqueVideos = videos.filter((video, index, self) => 
      index === self.findIndex(v => v.id === video.id)
    )

    const response: SearchResponse = {
      songs: songs.slice(0, 20),
      videos: uniqueVideos.slice(0, 20),
      albums: albums.slice(0, 10),
      playlists: playlists.slice(0, 10),
      artists: artists.slice(0, 10),
      total: songs.length + uniqueVideos.length + albums.length + playlists.length + artists.length
    }

    // If specific type requested, return only that type's results
    if (searchType !== 'all') {
      switch (searchType) {
        case 'music':
          return NextResponse.json(response.songs)
        case 'video':
          return NextResponse.json(response.videos)
        case 'album':
          return NextResponse.json(response.albums)
        case 'playlist':
          return NextResponse.json(response.playlists)
        case 'artist':
          return NextResponse.json(response.artists)
      }
    }

    if (response.total === 0) {
      return NextResponse.json({ error: "No results found" }, { status: 404 })
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error("Search error:", error)
    return NextResponse.json(
      {
        error: "An error occurred while searching",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}

