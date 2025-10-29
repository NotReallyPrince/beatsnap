"use client"

import type React from "react"
import { createContext, useContext, useState, useRef, useEffect, type ReactNode } from "react"

interface Song {
  id: string
  name: string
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
  lyrics?: string
  type?: 'music' | 'video'
  viewCount?: string
  publishedTime?: string
  artist?: string
}

interface Video {
  id: string
  title: string
  url: string
  thumbnail: string
}

interface AppContextType {
  currentSong: Song | null
  setCurrentSong: React.Dispatch<React.SetStateAction<Song | null>>
  isPlaying: boolean
  setIsPlaying: React.Dispatch<React.SetStateAction<boolean>>
  audioRef: React.RefObject<HTMLAudioElement | null>
  savedSongs: Song[]
  setSavedSongs: React.Dispatch<React.SetStateAction<Song[]>>
  likedSongs: Song[]
  setLikedSongs: React.Dispatch<React.SetStateAction<Song[]>>
  downloadQuality: string
  setDownloadQuality: React.Dispatch<React.SetStateAction<string>>
  streamingQuality: string
  setStreamingQuality: React.Dispatch<React.SetStateAction<string>>
  downloadPlatform: "saavn" | "spotify"
  setDownloadPlatform: React.Dispatch<React.SetStateAction<"saavn" | "spotify">>
  toggleLike: (song: Song) => void
  isLiked: (songId: string) => boolean
  lastScrolledVideos: Video[]
  setLastScrolledVideos: React.Dispatch<React.SetStateAction<Video[]>>
  lastVideoIndex: number
  setLastVideoIndex: React.Dispatch<React.SetStateAction<number>>
  exploreMode: "scroll" | "swipe"
  setExploreMode: React.Dispatch<React.SetStateAction<"scroll" | "swipe">>
  preferFlacFormat: boolean
  setPreferFlacFormat: React.Dispatch<React.SetStateAction<boolean>>
}

const AppContext = createContext<AppContextType | undefined>(undefined)

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentSong, setCurrentSong] = useState<Song | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [savedSongs, setSavedSongs] = useState<Song[]>([])
  const [likedSongs, setLikedSongs] = useState<Song[]>([])
  const [downloadQuality, setDownloadQuality] = useState("320kbps")
  const [streamingQuality, setStreamingQuality] = useState("160kbps")
  const [downloadPlatform, setDownloadPlatform] = useState<"saavn" | "spotify">("saavn")
  const [preferFlacFormat, setPreferFlacFormat] = useState(false)
  const audioRef = useRef<HTMLAudioElement>(null)
  const [lastScrolledVideos, setLastScrolledVideos] = useState<Video[]>([])
  const [lastVideoIndex, setLastVideoIndex] = useState(0)
  const [exploreMode, setExploreMode] = useState<"scroll" | "swipe">("scroll")

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedDownloadQuality = localStorage.getItem("downloadQuality")
      const savedStreamingQuality = localStorage.getItem("streamingQuality")
      const savedDownloadPlatform = localStorage.getItem("downloadPlatform")
      const savedLikedSongs = localStorage.getItem("likedSongs")
      const savedPreferFlacFormat = localStorage.getItem("preferFlacFormat")
      const savedExploreMode = localStorage.getItem("exploreMode") as "scroll" | "swipe"

      if (savedDownloadQuality) setDownloadQuality(savedDownloadQuality)
      if (savedStreamingQuality) setStreamingQuality(savedStreamingQuality)
      if (savedDownloadPlatform) setDownloadPlatform(savedDownloadPlatform as "saavn" | "spotify")
      if (savedLikedSongs) setLikedSongs(JSON.parse(savedLikedSongs))
      if (savedPreferFlacFormat) setPreferFlacFormat(savedPreferFlacFormat === "true")
      if (savedExploreMode) setExploreMode(savedExploreMode)
    }
  }, [])

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("downloadQuality", downloadQuality)
    }
  }, [downloadQuality])

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("streamingQuality", streamingQuality)
    }
  }, [streamingQuality])

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("downloadPlatform", downloadPlatform)
    }
  }, [downloadPlatform])

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("likedSongs", JSON.stringify(likedSongs))
    }
  }, [likedSongs])

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("exploreMode", exploreMode)
    }
  }, [exploreMode])

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("preferFlacFormat", preferFlacFormat.toString())
    }
  }, [preferFlacFormat])

  const toggleLike = (song: Song) => {
    setLikedSongs((prev) => {
      const isAlreadyLiked = prev.some((s) => s.id === song.id)
      if (isAlreadyLiked) {
        return prev.filter((s) => s.id !== song.id)
      }
      return [song, ...prev]
    })
  }

  const isLiked = (songId: string) => {
    return likedSongs.some((song) => song.id === songId)
  }

  return (
    <AppContext.Provider
      value={{
        currentSong,
        setCurrentSong,
        isPlaying,
        setIsPlaying,
        audioRef,
        savedSongs,
        setSavedSongs,
        likedSongs,
        setLikedSongs,
        downloadQuality,
        setDownloadQuality,
        streamingQuality,
        setStreamingQuality,
        downloadPlatform,
        setDownloadPlatform,
        toggleLike,
        isLiked,
        lastScrolledVideos,
        setLastScrolledVideos,
        lastVideoIndex,
        setLastVideoIndex,
        exploreMode,
        setExploreMode,
        preferFlacFormat,
        setPreferFlacFormat,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export const useAppContext = () => {
  const context = useContext(AppContext)
  if (context === undefined) {
    throw new Error("useAppContext must be used within an AppProvider")
  }
  return context
}

