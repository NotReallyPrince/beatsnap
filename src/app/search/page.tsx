"use client"

import { useState, useEffect, useRef, Suspense, useCallback } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Search, Music, Video, Album, List, User, Clock, Play, Heart, MoreHorizontal, X, History, Trash2 } from "lucide-react"
import Link from "next/link"
import SongDetailsSheet from "@/components/SongDetailsSheet"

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

interface RecentSearch {
  id: string
  query: string
  timestamp: number
}

// Custom hook for debouncing
function useDebounceHook(value: string, delay: number) {
  const [debouncedValue, setDebouncedValue] = useState(value)

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(handler)
    }
  }, [value, delay])

  return debouncedValue
}

// Skeleton Loader Component
function SkeletonLoader() {
  // Prevent SSR errors: only render skeletons on client
  if (typeof window === "undefined") return null;
  return (
    <div className="container mx-auto px-4 py-6 space-y-8">
      {/* Top Result Skeleton */}
      <div className="mb-6">
        <div className="h-6 w-32 bg-muted animate-pulse rounded-md mb-2" />
        <div className="flex items-center gap-3 p-4 rounded-xl bg-card/30 border border-border/40 animate-pulse">
          <div className="hidden md:flex w-6 h-6 bg-muted rounded-full" />
          <div className="w-14 h-14 md:w-12 md:h-12 bg-muted rounded-lg" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-3/4 bg-muted rounded" />
            <div className="h-3 w-1/2 bg-muted rounded" />
            <div className="h-3 w-2/3 bg-muted rounded hidden md:block" />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-4 w-12 bg-muted rounded" />
            <div className="hidden md:flex gap-1">
              <div className="w-8 h-8 bg-muted rounded-full" />
              <div className="w-8 h-8 bg-muted rounded-full" />
            </div>
          </div>
        </div>
      </div>

      {/* Songs Skeleton */}
      <div className="space-y-4">
        <div className="h-8 w-32 bg-muted animate-pulse rounded-md" />
        <div className="space-y-2">
          {[...Array(4)].map((_, index) => (
            <div
              key={index}
              className="flex items-center gap-3 p-4 rounded-xl bg-card/30 border border-border/40 animate-pulse"
            >
              <div className="hidden md:flex w-6 h-6 bg-muted rounded-full" />
              <div className="w-14 h-14 md:w-12 md:h-12 bg-muted rounded-lg" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 bg-muted rounded" />
                <div className="h-3 w-1/2 bg-muted rounded" />
                <div className="h-3 w-2/3 bg-muted rounded hidden md:block" />
              </div>
              <div className="flex items-center gap-3">
                <div className="h-4 w-12 bg-muted rounded" />
                <div className="hidden md:flex gap-1">
                  <div className="w-8 h-8 bg-muted rounded-full" />
                  <div className="w-8 h-8 bg-muted rounded-full" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Videos Skeleton */}
      <div className="space-y-4">
        <div className="h-8 w-32 bg-muted animate-pulse rounded-md" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4">
          {[...Array(8)].map((_, index) => (
            <div key={index} className="animate-pulse">
              <Card className="border border-border/40 rounded-xl">
                <CardContent className="p-3 md:p-4">
                  <div className="aspect-video mb-3 md:mb-4 bg-muted rounded-lg" />
                  <div className="space-y-2">
                    <div className="h-4 w-3/4 bg-muted rounded" />
                    <div className="h-3 w-1/2 bg-muted rounded" />
                    <div className="flex items-center justify-between">
                      <div className="h-3 w-12 bg-muted rounded" />
                      <div className="h-3 w-16 bg-muted rounded" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function SearchPage() {
  // Animation state for transitions
  const [transitioning, setTransitioning] = useState(false)

  // Helper to handle filter change with transition
  const handleFilterChange = (filter: string) => {
    setTransitioning(true)
    setTimeout(() => {
      setActiveFilter(filter)
      setTransitioning(false)
    }, 250)
  }
  const router = useRouter()
  const searchParams = useSearchParams()
  
  const [query, setQuery] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [searchResults, setSearchResults] = useState<SearchResponse | null>(null)
  const [activeFilter, setActiveFilter] = useState("all")
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>([])
  const [showRecents, setShowRecents] = useState(false)
  const [isInitialized, setIsInitialized] = useState(false)
  const [isClient, setIsClient] = useState(false)
  const [hasLoadedFromStorage, setHasLoadedFromStorage] = useState(false)
  // Suggestions state
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [isSuggestionsLoading, setIsSuggestionsLoading] = useState(false)
  // Debounced query for suggestions
  const debouncedQuery = useDebounceHook(query, 700)
  // Debounced suggestions fetch only
  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }
    if (!isSearchFocused) {
      setShowSuggestions(false)
      return
    }
    setIsSuggestionsLoading(true)
    fetch(`/api/search/suggestions?query=${encodeURIComponent(debouncedQuery)}`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data.suggestions)) {
          setSuggestions(data.suggestions)
          setShowSuggestions(true)
        } else {
          setSuggestions([])
          setShowSuggestions(false)
        }
      })
      .catch(() => {
        setSuggestions([])
        setShowSuggestions(false)
      })
      .finally(() => setIsSuggestionsLoading(false))
  }, [isSearchFocused, debouncedQuery])
  
  // Track if we're intentionally clearing searches to prevent localStorage overwrites
  const isIntentionalClearRef = useRef(false)

  // Initialize client-side rendering flag
  useEffect(() => {
    setIsClient(true)
  }, [])

  // Load recent searches from localStorage once on client
  useEffect(() => {
    if (!isClient || hasLoadedFromStorage) return

    try {
      const savedSearches = localStorage.getItem('recent-searches')
      console.log('Loading recent searches:', savedSearches) // Debug log
      
      if (savedSearches) {
        const parsed = JSON.parse(savedSearches)
        console.log('Parsed recent searches:', parsed) // Debug log
        setRecentSearches(parsed)
      }
      setHasLoadedFromStorage(true)
    } catch (error) {
      console.error('Error loading recent searches:', error)
      setHasLoadedFromStorage(true)
    }
  }, [isClient, hasLoadedFromStorage])

  // Add search to recent searches
  const addToRecentSearches = useCallback((searchQuery: string) => {
    if (!searchQuery.trim()) return
    
    const newSearch: RecentSearch = {
      id: Date.now().toString(),
      query: searchQuery.trim(),
      timestamp: Date.now()
    }
    
    setRecentSearches(prev => {
      const filtered = prev.filter(search => search.query.toLowerCase() !== searchQuery.toLowerCase())
      return [newSearch, ...filtered].slice(0, 10) // Keep only 10 recent searches
    })
  }, [])

  // Handle search function
  const handleSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setSearchResults(null)
      return
    }
    
    setIsLoading(true)
    setError("")
    setShowRecents(false)
    setShowSuggestions(false)
    
    try {
      const response = await fetch(`/api/search?query=${encodeURIComponent(searchQuery)}`)
      const data = await response.json()
      if (response.ok) {
        setSearchResults(data)
        addToRecentSearches(searchQuery) // Add to recent searches
      } else {
        setError(data.error || "Failed to fetch search results")
      }
    } catch (err) {
      setError("An error occurred while searching")
    } finally {
      setIsLoading(false)
    }
  }, [addToRecentSearches])

  // Initialize query from URL parameters and trigger search
  useEffect(() => {
    if (!isClient) return

    const urlQuery = searchParams.get('q')
    if (urlQuery && !isInitialized) {
      setQuery(urlQuery)
      setIsInitialized(true)
      // Trigger search automatically when coming from URL
      handleSearch(urlQuery)
    } else if (!urlQuery && !isInitialized) {
      setIsInitialized(true)
    }
  }, [searchParams, isInitialized, isClient, handleSearch])

  // Watch for URL query parameter changes after initialization
  useEffect(() => {
    if (!isClient || !isInitialized) return

    const urlQuery = searchParams.get('q')
    if (urlQuery && urlQuery !== query) {
      setQuery(urlQuery)
      handleSearch(urlQuery)
    } else if (!urlQuery && query) {
      // URL query was cleared, clear local state
      setQuery("")
      setSearchResults(null)
    }
  }, [searchParams, isClient, isInitialized])

  // Save to localStorage whenever recent data changes (only after initial load)
  useEffect(() => {
    if (!isClient || !hasLoadedFromStorage) return

    // Don't save empty array unless it's intentional clearing
    if (recentSearches.length === 0 && !isIntentionalClearRef.current) return

    try {
      console.log('Saving recent searches:', recentSearches) // Debug log
      localStorage.setItem('recent-searches', JSON.stringify(recentSearches))
      // Reset the intentional clear flag after saving
      isIntentionalClearRef.current = false
    } catch (error) {
      console.error('Error saving recent searches:', error)
    }
  }, [recentSearches, isClient, hasLoadedFromStorage])

  // Remove specific recent search
  const removeRecentSearch = (id: string) => {
    setRecentSearches(prev => prev.filter(search => search.id !== id))
  }

  // Clear all recent searches
  const clearAllSearches = () => {
    setRecentSearches([])
    isIntentionalClearRef.current = true // Set flag to true when clearing searches
  }

  // Handle clicking on recent search
  const handleRecentSearchClick = (searchQuery: string) => {
    setQuery(searchQuery)
    setShowRecents(false)
    setShowSuggestions(false)
    // Update URL with the search query
    const newUrl = new URL(window.location.href)
    newUrl.searchParams.set('q', searchQuery)
    router.push(newUrl.pathname + newUrl.search)
    // Trigger search only when user clicks recent search
    handleSearch(searchQuery)
  }

  // Helper function to modify thumbnail URL for better quality
  const modifyThumbnailUrl = (result: SearchResult) => {
    if (!result.thumbnail) return null
    // For YouTube thumbnails, try to get higher quality version
    if (result.thumbnail.includes('ytimg.com')) {
      // Only replace the filename, keep query params
      try {
        const urlObj = new URL(result.thumbnail)
        urlObj.pathname = urlObj.pathname.replace(/(\/)(sddefault|hqdefault|mqdefault)\.jpg$/, '$1maxresdefault.jpg')
        return urlObj.toString()
      } catch {
        // fallback to original if URL parsing fails
        return result.thumbnail
      }
    }
    return result.thumbnail
  }

  // Helper function to get proxied image URL
  const getProxiedImageUrl = (result: SearchResult) => {
    const url = modifyThumbnailUrl(result)
    if (!url) return "/placeholder.svg"
    return `/api/proxy-image?url=${encodeURIComponent(url)}`
  }

  // Remove auto search on typing. Only search on suggestion click or Enter.

  const clearSearch = () => {
    setQuery("")
    setSearchResults(null)
    // Clear URL query parameter
    const newUrl = new URL(window.location.href)
    newUrl.searchParams.delete('q')
    router.push(newUrl.pathname)
  }

  const filters = [
    { id: "all", label: "All", icon: Search, count: (searchResults?.songs.length || 0) + (searchResults?.videos.length || 0) },
    { id: "songs", label: "Songs", icon: Music, count: searchResults?.songs.length || 0 },
    { id: "videos", label: "Videos", icon: Video, count: searchResults?.videos.length || 0 },
    // { id: "albums", label: "Albums", icon: Album, count: searchResults?.albums.length || 0 },
    // { id: "playlists", label: "Playlists", icon: List, count: searchResults?.playlists.length || 0 },
    // { id: "artists", label: "Artists", icon: User, count: searchResults?.artists.length || 0 },
  ]

  const renderSongCard = (result: SearchResult, index: number) => (
    <SongDetailsSheet 
      key={result.id}
      result={result}
      trigger={
        <div 
          className="flex items-center gap-3 p-4 rounded-xl bg-card/30 hover:bg-card/60 md:hover:bg-accent/50 transition-all duration-200 cursor-pointer border border-border/40"
        >
          {/* Index number - hidden on mobile */}
          <div className="hidden md:flex items-center justify-center w-6 h-6 text-sm text-muted-foreground font-medium">
            {index + 1}
          </div>
          
          {/* Thumbnail */}
          <div className="relative flex-shrink-0">
            <img
              src={getProxiedImageUrl(result)}
              alt={result.title}
              className={`${
                result.type === 'video' 
                  ? 'w-20 h-11 md:w-16 md:h-9' // 16:9 aspect ratio for videos
                  : 'w-14 h-14 md:w-12 md:h-12' // Square for music
              } rounded-lg object-cover`}
              onError={(e) => {
                const target = e.target as HTMLImageElement
                target.src = "/placeholder.svg"
              }}
            />
          </div>
          
          {/* Song info */}
          <div className="flex-1 min-w-0 space-y-1">
            <h3 className="font-semibold text-base md:text-sm truncate text-foreground">{result.title}</h3>
            <p className="text-sm md:text-xs text-muted-foreground truncate">{result.artist}</p>
            {result.album && (
              <p className="text-xs text-muted-foreground/80 truncate hidden md:block">{result.album}</p>
            )}
          </div>
          
          {/* Duration and actions */}
          <div className="flex items-center gap-3 flex-shrink-0">
            {/* Duration */}
            <span className="text-sm md:text-xs text-muted-foreground font-medium min-w-[3rem] text-right">
              {result.duration}
            </span>
            
            {/* Action buttons - only visible on hover for desktop */}
            <div className="hidden md:flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button variant="ghost" size="sm" className="w-8 h-8 p-0 hover:bg-accent">
                <Heart className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="w-8 h-8 p-0 hover:bg-accent">
                <MoreHorizontal className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      }
    />
  )

  const renderGridCard = (result: SearchResult) => (
    <SongDetailsSheet 
      key={result.id}
      result={result}
      trigger={
        <Card 
          className="group overflow-hidden bg-card/40 hover:bg-card/60 md:hover:bg-card transition-all duration-300 md:hover:shadow-lg cursor-pointer border border-border/40 rounded-xl"
        >
          <CardContent className="p-3 md:p-4">
            <div className={`relative mb-3 md:mb-4 ${
              result.type === 'video' ? 'aspect-video' : 'aspect-square'
            }`}>
              <img
                src={getProxiedImageUrl(result)}
                alt={result.title}
                className="w-full h-full object-cover rounded-lg"
                onError={(e) => {
                  const target = e.target as HTMLImageElement
                  target.src = "/placeholder.svg"
                }}
              />
              {/* Play button overlay - only for desktop hover */}
              <div className="hidden md:flex absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300 rounded-lg items-center justify-center">
                <Button
                  size="sm"
                  className="opacity-0 group-hover:opacity-100 transform translate-y-2 group-hover:translate-y-0 transition-all duration-300 rounded-full w-12 h-12 p-0"
                >
                  <Play className="w-5 h-5 ml-0.5" fill="currentColor" />
                </Button>
              </div>
              
              {/* Type badge */}
              {/* <div className="absolute top-2 right-2">
                <Badge variant="secondary" className="text-xs px-2 py-1 bg-black/70 text-white border-0">
                  {result.type === 'music' ? 'Song' : 'Video'}
                </Badge>
              </div> */}
            </div>
            
            <div className="space-y-1">
              <h3 className="font-semibold text-sm md:text-sm truncate leading-tight">{result.title}</h3>
              <p className="text-xs text-muted-foreground truncate">{result.artist}</p>
              
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2">
                  {result.year && (
                    <span className="text-xs text-muted-foreground">{result.year}</span>
                  )}
                  {result.isExplicit && (
                    <Badge variant="secondary" className="text-xs px-1.5 py-0 h-4">E</Badge>
                  )}
                </div>
                <span className="text-xs text-muted-foreground">{result.duration}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      }
    />
  )

  const getFilteredResults = () => {
    if (!searchResults) return []
    
    switch (activeFilter) {
      case "songs": return searchResults.songs
      case "videos": return searchResults.videos  
      // case "albums": return searchResults.albums
      // case "playlists": return searchResults.playlists
      // case "artists": return searchResults.artists
      default: return [
        ...searchResults.songs,
        ...searchResults.videos,
        // ...searchResults.albums,
        // ...searchResults.playlists,
        // ...searchResults.artists
      ]
    }
  }

  const renderResults = () => {
    const results = getFilteredResults()

    if (results.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-12 md:py-16 text-center">
          <div className="w-16 h-16 md:w-20 md:h-20 bg-muted/50 rounded-full flex items-center justify-center mb-4 md:mb-6">
            <Search className="w-8 h-8 md:w-10 md:h-10 text-muted-foreground" />
          </div>
          <h3 className="text-lg md:text-xl font-semibold mb-2">No results found</h3>
          <p className="text-muted-foreground text-sm md:text-base">Try searching with different keywords</p>
        </div>
      )
    }

    // Mobile-first responsive layout
    if (activeFilter === "songs") {
      // Top Result logic for songs view
      const topSong = results.length > 0 ? results[0] : null
      const filteredSongs = topSong ? results.slice(1) : results
      return (
        <div className={`space-y-4 md:space-y-3 transition-opacity duration-300 ${transitioning ? 'opacity-0' : 'opacity-100'}`}> 
          {topSong && (
            <div className="mb-4">
              <h2 className="text-lg md:text-xl font-bold mb-2">Top Result</h2>
              {renderSongCard(topSong, 0)}
            </div>
          )}
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xl md:text-2xl font-bold">All Songs</h2>
            <Button variant="ghost" size="sm" onClick={() => handleFilterChange("all")} className="text-primary">
              Back
            </Button>
          </div>
          <div className="space-y-2 md:space-y-1">
            {filteredSongs.map((result, index) => renderSongCard(result, index + 1))}
          </div>
        </div>
      )
    }

    if (activeFilter === "videos") {
      return (
        <div className={`space-y-4 md:space-y-3 transition-opacity duration-300 ${transitioning ? 'opacity-0' : 'opacity-100'}`}> 
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xl md:text-2xl font-bold">All Videos</h2>
            <Button variant="ghost" size="sm" onClick={() => handleFilterChange("all")} className="text-primary">
              Back
            </Button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4">
            {results.map(renderGridCard)}
          </div>
        </div>
      )
    }

    // "All" filter - show both songs and videos
    const songs = results.filter(r => r.type === "music")
    const videos = results.filter(r => r.type === "video")
    const topSong = songs.length > 0 ? songs[0] : null
    const filteredSongs = topSong ? songs.slice(1) : songs
    return (
      <div className={`space-y-6 md:space-y-8 transition-opacity duration-300 ${transitioning ? 'opacity-0' : 'opacity-100'}`}> 
        {/* Top Result Section */}
        {topSong && (
          <div className="mb-6">
            <h2 className="text-lg md:text-xl font-bold mb-2">Top Result</h2>
            {renderSongCard(topSong, 0)}
          </div>
        )}
        {/* Songs Section */}
        {filteredSongs.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl md:text-2xl font-bold">Songs</h2>
              {filteredSongs.length > 6 && (
                <Button variant="ghost" size="sm" onClick={() => handleFilterChange("songs")} className="text-primary">
                  View All
                </Button>
              )}
            </div>
            <div className="space-y-2 md:space-y-1">
              {filteredSongs.slice(0, 6).map((result, index) => renderSongCard(result, index + 1))}
            </div>
          </div>
        )}
        
        {/* Videos Section */}
        {videos.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl md:text-2xl font-bold">Videos</h2>
              {videos.length > 8 && (
                <Button variant="ghost" size="sm" onClick={() => handleFilterChange("videos")} className="text-primary">
                  View All
                </Button>
              )}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4">
              {videos.slice(0, 8).map(renderGridCard)}
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="bg-gradient-to-b from-background via-background to-muted/10">
      {/* Header - Mobile-first design */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-b border-border/50">
        <div className="container mx-auto px-4 py-4 md:hidden">
          {/* Search Bar */}
          <div className="max-w-2xl mx-auto">
            <div className={`relative transition-all duration-300 ${isSearchFocused ? 'transform scale-[1.02]' : ''}`}>
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Search className={`h-5 w-5 transition-colors ${isSearchFocused ? 'text-primary' : 'text-muted-foreground'}`} />
              </div>
              <Input
                type="text"
                placeholder="Search songs and videos..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => {
                  setIsSearchFocused(true)
                  setShowRecents(true)
                  setShowSuggestions(true)
                }}
                onBlur={() => {
                  setIsSearchFocused(false)
                  setTimeout(() => {
                    setShowRecents(false)
                    setShowSuggestions(false)
                  }, 200)
                }}
                className="w-full pl-12 pr-12 h-12 text-base rounded-2xl border-2 focus:border-primary transition-all bg-muted/30 focus:bg-background"
                autoComplete="off"
                onKeyDown={e => {
                  if (e.key === "Enter" && query.trim()) {
                    handleSearch(query)
                  }
                }}
              />
              {query && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearSearch}
                  className="absolute inset-y-0 right-0 pr-4 h-full rounded-2xl hover:bg-transparent"
                >
                  <X className="h-5 w-5" />
                </Button>
              )}
            </div>
          </div>

          {/* Combined Suggestions & Recent Searches Dropdown */}
          {(showRecents || showSuggestions) && (recentSearches.length > 0 || suggestions.length > 0) && (
            <div className="absolute left-0 right-0 top-full mt-2 z-20 max-w-2xl mx-auto">
              <Card className="border border-border/50 bg-card/95 backdrop-blur-sm shadow-lg rounded-xl">
                <CardContent className="p-4">
                  {/* Suggestions Section */}
                  {showSuggestions && suggestions.length > 0 ? (
                    <div className="mb-3">
                      <div className="flex items-center gap-2 mb-2">
                        <Search className="w-4 h-4 text-muted-foreground" />
                        <h3 className="text-sm font-medium">Suggestions</h3>
                      </div>
                    <ul className="divide-y divide-border">
                      {suggestions.map((sugg, idx) => (
                        <li
                          key={sugg + idx}
                          className="px-4 py-2 cursor-pointer hover:bg-accent/50 text-sm rounded-lg"
                          onMouseDown={() => {
                            setQuery(sugg)
                            setShowSuggestions(false)
                            setShowRecents(false)
                            handleSearch(sugg)
                          }}
                        >
                          {sugg}
                        </li>
                      ))}
                    </ul>
                    </div>
                  ) : (
                    showRecents && recentSearches.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                          <History className="w-4 h-4 text-muted-foreground" />
                          <h3 className="text-sm font-medium">Recent Searches</h3>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={clearAllSearches}
                            className="text-xs h-7 px-2 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="w-3 h-3 mr-1" />
                            Clear All
                          </Button>
                        </div>
                        <div className="space-y-1">
                          {recentSearches.slice(0, 5).map((search) => (
                            <div
                              key={search.id}
                              className="flex items-center justify-between p-2 rounded-lg hover:bg-accent/50 transition-colors cursor-pointer group"
                              onMouseDown={() => handleRecentSearchClick(search.query)}
                            >
                              <div className="flex items-center gap-3 flex-1 min-w-0">
                                <Search className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                                <span className="text-sm truncate">{search.query}</span>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  removeRecentSearch(search.id)
                                }}
                                className="w-6 h-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity hover:text-destructive"
                              >
                                <X className="w-3 h-3" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        {/* Loading State */}
        {isLoading && <SkeletonLoader />}

        {/* Error State */}
        {error && (
          <div className="max-w-md mx-auto">
            <Card className="border-destructive/50 bg-destructive/5">
              <CardContent className="p-6 text-center">
                <div className="text-destructive mb-4 text-sm">{error}</div>
                <Button variant="outline" onClick={() => handleSearch(query)} size="sm">
                  Try Again
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Search Results */}
        {searchResults && !isLoading && (
          <div className="space-y-6">
            {/* Filter Buttons - Mobile-optimized - COMMENTED OUT FOR NOW */}
            {/*
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {filters.map((filter) => {
                const Icon = filter.icon
                const isActive = activeFilter === filter.id
                return (
                  <Button
                    key={filter.id}
                    variant={isActive ? "default" : "secondary"}
                    size="sm"
                    onClick={() => setActiveFilter(filter.id)}
                    className="rounded-full text-sm h-9 whitespace-nowrap flex-shrink-0 min-w-fit"
                  >
                    <Icon className="w-4 h-4 mr-2" />
                    {filter.label}
                    {filter.count > 0 && (
                      <Badge variant={isActive ? "secondary" : "default"} className="ml-2 px-2 py-0 text-xs h-5">
                        {filter.count}
                      </Badge>
                    )}
                  </Button>
                )
              })}
            </div>
            */}

            {/* Results */}
            <div className="min-h-[60vh]">
              {renderResults()}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!searchResults && !isLoading && !query && (
          <div className="space-y-8">
            {/* Main Empty State */}
            <div className="flex flex-col items-center justify-center py-16 text-center px-4">
              <div className="w-24 h-24 bg-gradient-to-br from-primary/20 to-primary/5 rounded-full flex items-center justify-center mb-6">
                <Search className="w-12 h-12 text-primary" />
              </div>
              <h2 className="text-2xl font-bold mb-3">Discover Music</h2>
              <p className="text-muted-foreground text-base max-w-sm">
                Search for your favorite songs and music videos
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function Page() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-muted-foreground">Loading...</div>}>
      <SearchPage />
    </Suspense>
  );
}