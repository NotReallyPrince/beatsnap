"use client"

import { useState } from "react"
import { useAppContext } from "@/app/context/AppContext"
import { Button } from "@/components/ui/button"
import { Download, Check, Music, Video } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { generateAudioWithMetadata } from "@/lib/ffmpeg-utils"
import { toast } from "sonner"

interface SongDownloaderProps {
  data: {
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
    album: {
      name: string
      // For Spotify, album may include an images array.
      images?: Array<{ quality?: string; url: string }>
    }
    lyrics?: string
    year?: string
  }
}

export default function SongDownloader({ data }: SongDownloaderProps) {
  const [downloadStatus, setDownloadStatus] = useState<"idle" | "downloading" | "completed" | "error">("idle")
  const [progress, setProgress] = useState(0)
  const { setSavedSongs, downloadQuality, downloadPlatform, preferFlacFormat } = useAppContext()
  
  // Save only id, song name, artist, and thumbnail image in local storage.
  const saveSongToLocalStorage = () => {
    const songToSave = {
      id: data.id,
      name: data.name,
      artist: data.artists.primary[0].name,
      artists: data.artists,
      image: [{ quality: "high", url: getThumbnail() }], // Match Song interface structure
      downloadUrl: data.downloadUrl,
      album: data.album
    }
    setSavedSongs((prevSongs) => {
      const newSongs = [...prevSongs, songToSave]
      localStorage.setItem("savedSongs", JSON.stringify(newSongs))
      return newSongs
    })
  }

  // Get the download URL based on the download platform.
  const getDownloadUrl = () => {
    if (downloadPlatform === "spotify") {
      return `https://eternalboxmirror.xyz/api/audio/jukebox/${data.id}`
    } else {
      const qualityUrl = data.downloadUrl.find((url) => url.quality === downloadQuality)
      return qualityUrl ? qualityUrl.url : data.downloadUrl[data.downloadUrl.length - 1].url
    }
  }

  // Get the appropriate thumbnail URL.
  const getThumbnail = () => {
    if (downloadPlatform === "spotify") {
      // Try album images first; fallback to the default image array.
      return data.album?.images?.[0]?.url || data.album?.images?.[1]?.url || data.album?.images?.[2]?.url || ""
    } else {
      return data.image?.[2]?.url || data.image?.[0]?.url || ""
    }
  }

  // Download using OceanSaver method with specified format
  const initiateOceanSaverDownload = async (format: string) => {
    setDownloadStatus("downloading")
    setProgress(0)

    try {
      // Build the video URL from the song data
      const videoUrl = `https://www.youtube.com/watch?v=${data.id}`
      
      // Start a simulated progress update
      const progressInterval = setInterval(() => {
        setProgress((prev) => {
          const newProgress = prev + 3
          return newProgress < 90 ? newProgress : prev
        })
      }, 1000)

      // Call the OceanSaver API with the specified format
      const response = await fetch(
        `/api/download?method=oceansaver&url=${encodeURIComponent(videoUrl)}&format=${format}`
      )

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      
      clearInterval(progressInterval)

      if (result.success && result.download_url) {
        setProgress(100)
        setDownloadStatus("completed")
        saveSongToLocalStorage()
        
        // Trigger download
        window.location.href = result.download_url
        
        // Show success message
        toast.success(`Download started in ${format.toUpperCase()} format!`)
      } else {
        throw new Error(result.error || "Failed to get download URL")
      }
    } catch (error) {
      console.error(`OceanSaver download error for ${format}:`, error)
      setDownloadStatus("error")
      toast.error("Download failed. Please try again.")
    }
  }

  // Legacy download method has been removed - now using client-side FFmpeg.wasm only

  // Get audio URL and song data using OceanSaver (helper function for FFmpeg processing)
  const getOceanSaverAudioData = async (): Promise<{
    audioUrl: string;
    lyrics?: { syncedLyrics?: string; plainLyrics?: string; hasLyrics: boolean };
    songInfo?: { title?: string; image?: string };
  }> => {
    try {
      // Build the video URL from the song data
      const videoUrl = `https://www.youtube.com/watch?v=${data.id}`
      
      // Call the OceanSaver API to get the complete data including lyrics
      const response = await fetch(
        `/api/download?method=oceansaver&url=${encodeURIComponent(videoUrl)}&lyrics=true`
      )

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      
      if (result.success && result.download_url) {
        return {
          audioUrl: result.download_url,
          lyrics: result.lyrics,
          songInfo: result.song_info
        }
      } else {
        throw new Error(result.error || "Failed to get audio data from OceanSaver")
      }
    } catch (error) {
      console.error("OceanSaver audio data fetch error:", error)
      throw error
    }
  }

  // Download using the FFmpeg method with OceanSaver audio URL and data
  const initiateFFmpegDownload = async (format: string) => {
    setDownloadStatus("downloading")
    setProgress(0)
    
    let progressInterval: NodeJS.Timeout | null = null

    try {
      // Get audio data from OceanSaver including lyrics
      toast.info("Fetching audio data...")
      
      // Set initial progress for fetching
      setProgress(10)
      const audioData = await getOceanSaverAudioData()
      setProgress(30)
      
      const thumbnail = getThumbnail()
      const year = data.year || new Date().getFullYear().toString()

      // Set up progress update with more realistic stages
      const progressStages = [
        { point: 35, message: "Loading FFmpeg..." },
        { point: 45, message: "Downloading source files..." },
        { point: 60, message: "Processing audio..." },
        { point: 75, message: "Adding metadata..." },
        { point: 90, message: "Preparing download..." }
      ]
      
      let currentStage = 0
      progressInterval = setInterval(() => {
        if (currentStage < progressStages.length) {
          const stage = progressStages[currentStage]
          setProgress(stage.point)
          toast.info(stage.message)
          currentStage++
        }
      }, 3000)

      toast.info(`Processing audio in ${format.toUpperCase()} format with FFmpeg...`)
      
      // Process the audio with FFmpeg using OceanSaver data
      const success = await generateAudioWithMetadata({
        audioUrl: audioData.audioUrl,
        imageUrl: thumbnail,
        songName: data.name,
        artist: data.artists.primary[0].name,
        album: data.album.name,
        year,
        format: format,
        lyrics: audioData.lyrics, // Pass lyrics data to FFmpeg
      })

      if (progressInterval) clearInterval(progressInterval)

      if (success) {
        setProgress(100)
        setDownloadStatus("completed")
        saveSongToLocalStorage()
        toast.success(`${format.toUpperCase()} download completed successfully!`)
        
        // Reset status after a delay to allow for new downloads
        setTimeout(() => {
          setDownloadStatus("idle")
          setProgress(0)
        }, 3000)
      } else {
        setDownloadStatus("error")
        toast.error(`Failed to generate ${format.toUpperCase()} file`)
        
        // Reset status after a delay
        setTimeout(() => {
          setDownloadStatus("idle")
          setProgress(0)
        }, 3000)
      }
    } catch (error) {
      if (progressInterval) clearInterval(progressInterval) // Make sure to clear interval on error
      console.error("Download error:", error)
      setDownloadStatus("error")
      toast.error("Download failed. Please try again.")
      
      // Reset status after a delay
      setTimeout(() => {
        setDownloadStatus("idle")
        setProgress(0)
      }, 3000)
    }
  }

  // trackDownloadProgress function has been removed - no longer needed with client-side processing

  // Define format options
  const audioFormats = [
    { id: "mp3", label: "MP3", quality: "320kbps", icon: Music },
    { id: "m4a", label: "M4A", quality: "AAC", icon: Music },
    { id: "flac", label: "FLAC", quality: "Lossless", icon: Music },
    { id: "opus", label: "Opus", quality: "High Quality", icon: Music },
    { id: "ogg", label: "OGG", quality: "Compressed", icon: Music },
    { id: "wav", label: "WAV", quality: "Uncompressed", icon: Music },
    { id: "aac", label: "AAC", quality: "High Efficiency", icon: Music },
    { id: "webm", label: "WebM", quality: "Web Optimized", icon: Music }
  ]
  
  const videoFormats = [
    { id: "144", label: "144p", quality: "Lowest", icon: Video },
    { id: "240", label: "240p", quality: "Very Low", icon: Video },
    { id: "360", label: "360p", quality: "Low", icon: Video },
    { id: "480", label: "480p", quality: "Standard", icon: Video },
    { id: "720", label: "720p", quality: "HD", icon: Video },
    { id: "1080", label: "1080p", quality: "Full HD", icon: Video },
    { id: "1440", label: "1440p", quality: "QHD", icon: Video },
    { id: "4k", label: "2160p", quality: "4K Ultra HD", icon: Video }
  ]

  // Handle audio format selection - always use FFmpeg for audio to add metadata
  const handleAudioFormatSelect = (format: string) => {
    // Use FFmpeg processing with metadata for all audio formats
    initiateFFmpegDownload(format)
  }

  // Handle video format selection - use direct OceanSaver download
  const handleVideoFormatSelect = (format: string) => {
    initiateOceanSaverDownload(format)
  }

  return (
    <div className="relative">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            disabled={downloadStatus === "downloading"}
            variant="outline"
            size="icon"
            className="w-12 h-12 rounded-full relative overflow-hidden"
          >
            {/* Show check icon if download completed, otherwise always show the download icon */}
            {downloadStatus === "completed" ? (
              <Check className="h-7 w-7 text-green-500" />
            ) : (
              <Download className="h-7 w-7 text-primary" />
            )}

            {/* If download is in progress, overlay a circular progress ring */}
            {downloadStatus === "downloading" && (
              <>
                <svg className="absolute inset-0 w-full h-full animate-spin-slow" viewBox="0 0 100 100">
                  {/* Background circle */}
                  <circle
                    className="text-gray-200 dark:text-gray-700"
                    stroke="currentColor"
                    strokeWidth="5"
                    fill="transparent"
                    r="45"
                    cx="50"
                    cy="50"
                  />
                  {/* Progress circle */}
                  <circle
                    className="text-primary transition-all duration-300 ease-out"
                    stroke="currentColor"
                    strokeWidth="5"
                    fill="transparent"
                    r="45"
                    cx="50"
                    cy="50"
                    strokeDasharray="282.74"
                    strokeDashoffset={282.74 - (progress / 100) * 282.74}
                    strokeLinecap="round"
                  />
                </svg>
                {/* Progress percentage in the center */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xs font-semibold text-primary">{progress}%</span>
                </div>
              </>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-full sm:w-72 max-w-[90vw] p-2">
          {/* Audio Formats Section */}
          <div className="mb-3">
            <h3 className="font-semibold text-sm text-muted-foreground px-2 mb-1 flex items-center">
              <Music className="mr-2 h-4 w-4" />
              Audio Formats
              <span className="ml-auto text-xs bg-primary/20 px-2 py-0.5 rounded-full text-primary">
                With Metadata
              </span>
            </h3>
            <div className="grid grid-cols-2 gap-1">
              {audioFormats.map(format => {
                // Check if the format is compatible
                const isFullySupported = format.id === "mp3" || format.id === "flac"
                const isFallbackFormat = format.id === "opus" || format.id === "webm"
                
                return (
                  <div 
                    key={format.id}
                    onClick={() => handleAudioFormatSelect(format.id)}
                    className={`flex flex-col px-3 py-2 cursor-pointer hover:bg-muted rounded-md transition-colors relative group ${format.id === "flac" ? "bg-primary/10" : ""}`}
                  >
                    <span className="font-medium text-sm">{format.label}</span>
                    <span className="text-xs text-muted-foreground">{format.quality}</span>
                    
                    {/* Add badges for special formats */}
                    {format.id === "flac" && (
                      <span className="absolute top-1 right-1 text-[10px] bg-primary/20 px-1.5 py-0.5 rounded text-primary">
                        Best
                      </span>
                    )}
                    
                    {/* Warning for formats that will fall back to MP3 */}
                    {isFallbackFormat && (
                      <span className="absolute top-1 right-1 text-[10px] bg-amber-500/20 px-1.5 py-0.5 rounded text-amber-600">
                        MP3 fallback
                      </span>
                    )}
                    
                    {/* Indicators for recommended formats */}
                    {isFullySupported && format.id !== "flac" && (
                      <div className="absolute right-1 top-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="h-2 w-2 rounded-full bg-primary"></div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
          
          {/* Separator */}
          <div className="h-px bg-border mx-2 my-1"></div>
          
          {/* Video Formats Section */}
          <div>
            <h3 className="font-semibold text-sm text-muted-foreground px-2 mb-1 flex items-center">
              <Video className="mr-2 h-4 w-4" />
              Video Formats
              <span className="ml-auto text-xs bg-yellow-500/20 px-2 py-0.5 rounded-full text-yellow-600">
                Direct Download
              </span>
            </h3>
            <div className="grid grid-cols-2 gap-1">
              {videoFormats.map(format => (
                <div 
                  key={format.id}
                  onClick={() => handleVideoFormatSelect(format.id)}
                  className="flex flex-col px-3 py-2 cursor-pointer hover:bg-muted rounded-md transition-colors relative group"
                >
                  <span className="font-medium text-sm">{format.label}</span>
                  <span className="text-xs text-muted-foreground">{format.quality}</span>
                  
                  {/* Highlight recommended video quality */}
                  {(format.id === "720" || format.id === "1080") && (
                    <div className="absolute right-1 top-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="h-2 w-2 rounded-full bg-yellow-500"></div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

