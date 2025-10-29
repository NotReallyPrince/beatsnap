"use client"
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Moon, Sun, Home, Search, Settings, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"

export default function Header() {
  const { theme, setTheme } = useTheme()
  const pathname = usePathname()
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [isSuggestionsLoading, setIsSuggestionsLoading] = useState(false)
  const [recentSearches, setRecentSearches] = useState<{id: string, query: string, timestamp: number}[]>([])
  const [showRecents, setShowRecents] = useState(false)
  const [hasLoadedFromStorage, setHasLoadedFromStorage] = useState(false)
  const isIntentionalClearRef = useRef(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Fetch suggestions when query changes
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }
    if (!isSearchFocused) {
      setShowSuggestions(false)
      return
    }
    setIsSuggestionsLoading(true)
    fetch(`/api/search/suggestions?query=${encodeURIComponent(searchQuery)}`)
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
  }, [searchQuery, isSearchFocused])

  // Load recent searches from localStorage once on client
  useEffect(() => {
    if (!mounted || hasLoadedFromStorage) return
    try {
      const savedSearches = localStorage.getItem('recent-searches')
      if (savedSearches) {
        setRecentSearches(JSON.parse(savedSearches))
      }
      setHasLoadedFromStorage(true)
    } catch (error) {
      setHasLoadedFromStorage(true)
    }
  }, [mounted, hasLoadedFromStorage])

  // Save to localStorage whenever recent data changes (only after initial load)
  useEffect(() => {
    if (!mounted || !hasLoadedFromStorage) return
    if (recentSearches.length === 0 && !isIntentionalClearRef.current) return
    try {
      localStorage.setItem('recent-searches', JSON.stringify(recentSearches))
      isIntentionalClearRef.current = false
    } catch (error) {}
  }, [recentSearches, mounted, hasLoadedFromStorage])

  // Add search to recent searches
  const addToRecentSearches = (searchQuery: string) => {
    if (!searchQuery.trim()) return
    const newSearch = {
      id: Date.now().toString(),
      query: searchQuery.trim(),
      timestamp: Date.now()
    }
    setRecentSearches(prev => {
      const filtered = prev.filter(search => search.query.toLowerCase() !== searchQuery.toLowerCase())
      return [newSearch, ...filtered].slice(0, 10)
    })
  }

  // Remove specific recent search
  const removeRecentSearch = (id: string) => {
    setRecentSearches(prev => prev.filter(search => search.id !== id))
  }

  // Clear all recent searches
  const clearAllSearches = () => {
    setRecentSearches([])
    isIntentionalClearRef.current = true
  }

  // Handle clicking on recent search or suggestion
  const handleRecentOrSuggestionClick = (searchQuery: string) => {
    setSearchQuery(searchQuery)
    setShowRecents(false)
    setShowSuggestions(false)
    addToRecentSearches(searchQuery)
    router.push(`/search?q=${encodeURIComponent(searchQuery)}`)
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      addToRecentSearches(searchQuery.trim())
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`)
      setShowSuggestions(false)
      setShowRecents(false)
    }
  }

  const clearSearch = () => {
    setSearchQuery("")
    setShowSuggestions(false)
    setShowRecents(false)
  }

  if (!mounted) {
    return null
  }

  const navItems = [
    { href: "/", label: "Home", icon: Home },
    { href: "/settings", label: "Settings", icon: Settings },
  ]

  return (
    <>
      {/* Desktop Header */}
      <header className="hidden md:block bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3">
          <div className="flex justify-between items-center gap-6">
            {/* Logo */}
            <Link href="/" className="flex items-center flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8">
                  <img 
                    src="/android-chrome-512x512.png" 
                    alt="BeatSnap Logo" 
                    className="w-full h-full object-cover rounded-lg"
                  />
                </div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-primary/80 bg-clip-text text-transparent">
                  BeatSnap
                </h1>
              </div>
            </Link>

            {/* Modern Search Bar - Desktop Only */}
            <div className="flex-1 max-w-2xl mx-6">
              <form onSubmit={handleSearch} className="relative">
                <div className={`
                  relative overflow-hidden rounded-full transition-all duration-300 ease-out
                  ${isSearchFocused 
                    ? 'bg-background shadow-lg ring-2 ring-primary/20 scale-[1.02]' 
                    : 'bg-muted/50 hover:bg-muted/70'
                  }
                `}>
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Search className={`h-5 w-5 transition-colors duration-200 ${
                      isSearchFocused ? 'text-primary' : 'text-muted-foreground'
                    }`} />
                  </div>
                  <Input
                    type="text"
                    placeholder="Search songs, artists, albums..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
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
                    className={`
                      w-full pl-12 pr-12 h-11 text-sm bg-transparent border-0 
                      focus:ring-0 focus:outline-none placeholder:text-muted-foreground/70
                      transition-all duration-200
                    `}
                  />
                  {searchQuery && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={clearSearch}
                      className="absolute inset-y-0 right-0 pr-3 h-full rounded-full hover:bg-transparent"
                    >
                      <X className="h-4 w-4 text-muted-foreground hover:text-foreground transition-colors" />
                    </Button>
                  )}
                  {/* Search button - hidden but keeps form functionality */}
                  <button type="submit" className="hidden" />
                </div>
                {/* Subtle glow effect when focused */}
                <div className={`
                  absolute inset-0 rounded-full bg-gradient-to-r from-primary/20 to-primary/20 
                  transition-opacity duration-300 -z-10 blur-xl
                  ${isSearchFocused ? 'opacity-100' : 'opacity-0'}
                `} />
                {/* Suggestions & Recent Searches Dropdown */}
                {(showRecents || showSuggestions) && (recentSearches.length > 0 || suggestions.length > 0) && (
                  <div className="absolute left-0 right-0 top-full mt-2 z-20 max-w-2xl mx-auto">
                    <div className="border border-border/50 bg-card/95 backdrop-blur-sm shadow-lg rounded-xl">
                      <div className="p-4">
                        {/* Suggestions Section */}
                        {showSuggestions && suggestions.length > 0 ? (
                          <div className="mb-3">
                            <div className="font-semibold text-sm mb-2 text-muted-foreground">Suggestions</div>
                            <ul>
                              {suggestions.map((suggestion, idx) => (
                                <li key={idx}>
                                  <button
                                    type="button"
                                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-muted/40 transition-colors text-base"
                                    onMouseDown={() => handleRecentOrSuggestionClick(suggestion)}
                                  >
                                    <Search className="inline-block w-4 h-4 mr-2 text-muted-foreground" />
                                    {suggestion}
                                  </button>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ) : (
                          showRecents && recentSearches.length > 0 && (
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-semibold text-sm text-muted-foreground">Recent Searches</span>
                                <button
                                  type="button"
                                  className="text-xs text-primary hover:underline"
                                  onMouseDown={clearAllSearches}
                                >
                                  Clear All
                                </button>
                              </div>
                              <ul>
                                {recentSearches.map((search) => (
                                  <li key={search.id} className="flex items-center justify-between group">
                                    <button
                                      type="button"
                                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-muted/40 transition-colors text-base"
                                      onMouseDown={() => handleRecentOrSuggestionClick(search.query)}
                                    >
                                      <Search className="inline-block w-4 h-4 mr-2 text-muted-foreground" />
                                      {search.query}
                                    </button>
                                    <button
                                      type="button"
                                      className="ml-2 text-xs text-muted-foreground hover:text-destructive"
                                      onMouseDown={() => removeRecentSearch(search.id)}
                                    >
                                      Remove
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </form>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center space-x-2">
              {navItems.slice(0, 2).map((item) => { // Only show Home and Search on desktop nav
                const Icon = item.icon
                const isActive = pathname === item.href
                return (
                  <Link key={item.href} href={item.href}>
                    <Button
                      variant={isActive ? "default" : "ghost"}
                      size="sm"
                      className={cn(
                        "flex items-center gap-2 px-3 py-2 rounded-full transition-all",
                        isActive && "bg-primary text-primary-foreground"
                      )}
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </Button>
                  </Link>
                )
              })}
            </nav>

            {/* Right side actions */}
            <div className="flex items-center gap-2 flex-shrink-0">
              {/* Settings - shown on smaller desktop screens */}
              <div className="lg:hidden">
                <Link href="/settings">
                  <Button
                    variant={pathname === "/settings" ? "default" : "ghost"}
                    size="icon"
                    className="rounded-full"
                  >
                    <Settings className="h-5 w-5" />
                  </Button>
                </Link>
              </div>

              {/* Theme Toggle */}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="rounded-full"
              >
                <Sun
                  className={`h-5 w-5 transition-all ${
                    theme === "dark" ? "opacity-0 rotate-0 scale-100" : "opacity-100 rotate-0 scale-100"
                  }`}
                />
                <Moon
                  className={`absolute h-5 w-5 transition-all ${
                    theme === "dark" ? "opacity-100 rotate-0 scale-100" : "opacity-0 rotate-90 scale-0"
                  }`}
                />
                <span className="sr-only">Toggle theme</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Header - Unchanged */}
      <header className="block md:hidden fixed top-0 left-0 right-0 z-50 px-4 pt-4 pointer-events-none">
        <div className="relative w-full max-w-sm mx-auto">
          {/* Floating Header Container */}
          <div className="relative backdrop-blur-xl bg-black/30 rounded-2xl p-3 shadow-lg border border-white/10 pointer-events-auto">
            <div className="flex items-center justify-between">
              {/* Logo */}
              <Link href="/" className="flex items-center">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8">
                    <img 
                      src="/android-chrome-512x512.png" 
                      alt="BeatSnap Logo" 
                      className="w-full h-full object-cover rounded-lg"
                    />
                  </div>
                  <h1 className="text-xl font-bold bg-gradient-to-r from-white to-white/90 bg-clip-text text-transparent">
                    BeatSnap
                  </h1>
                </div>
              </Link>

              {/* Theme Toggle */}
              <button
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="relative flex items-center justify-center w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
              >
                <Sun
                  className={`h-4 w-4 text-white transition-all ${
                    theme === "dark" ? "opacity-0 rotate-90 scale-0" : "opacity-100 rotate-0 scale-100"
                  }`}
                />
                <Moon
                  className={`absolute h-4 w-4 text-white transition-all ${
                    theme === "dark" ? "opacity-100 rotate-0 scale-100" : "opacity-0 rotate-90 scale-0"
                  }`}
                />
                <span className="sr-only">Toggle theme</span>
              </button>
            </div>
          </div>
        </div>
      </header>
    </>
  )
}