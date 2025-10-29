"use client"

import React, { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Play,
  Download,
  Heart,
  Share2,
  Clock,
  User,
  Album,
  Calendar,
  Music2,
  Video,
  FileAudio,
  Check,
  Loader2,
  X,
  ChevronDown
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useAppContext } from "@/app/context/AppContext"
import { useDownloadQueue } from "@/app/context/DownloadQueueContext"
import { generateAudioWithMetadata } from "@/lib/ffmpeg-utils"
import { toast } from "sonner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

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

interface SongDetailsProps {
  result: SearchResult
  trigger: React.ReactNode
}

const qualityOptions = {
  audio: [
    { label: 'MP3 320kbps', value: 'mp3', format: 'mp3', description: 'High quality, widely compatible' },
    { label: 'FLAC Lossless', value: 'flac', format: 'flac', description: 'Perfect quality, larger file size' }
  ],
  video: [
    { label: 'MP4 144p', value: '144', format: 'mp4', quality: '144p' },
    { label: 'MP4 240p', value: '240', format: 'mp4', quality: '240p' },
    { label: 'MP4 360p', value: '360', format: 'mp4', quality: '360p' },
    { label: 'MP4 480p', value: '480', format: 'mp4', quality: '480p' },
    { label: 'MP4 720p', value: '720', format: 'mp4', quality: '720p' },
    { label: 'MP4 1080p', value: '1080', format: 'mp4', quality: '1080p' }
  ]
}

export default function SongDetailsSheet({ result, trigger }: SongDetailsProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [isLiked, setIsLiked] = useState(false)
  const [downloadStatus, setDownloadStatus] = useState<'idle' | 'downloading' | 'completed' | 'error'>('idle')
  const [selectedQuality, setSelectedQuality] = useState<string>('')
  const [showQualityDropdown, setShowQualityDropdown] = useState(false)
  const [progress, setProgress] = useState(0)
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [isTabVisible, setIsTabVisible] = useState(true)
  const [initiateData, setInitiateData] = useState<{
    lyrics?: { syncedLyrics?: string; plainLyrics?: string; hasLyrics: boolean };
    songInfo?: { title?: string; image?: string };
  } | null>(null)
  const [downloadResult, setDownloadResult] = useState<{
    audioUrl: string;
  } | null>(null)
  const [queueId, setQueueId] = useState<string | null>(null)

  const { likedSongs, setLikedSongs, savedSongs, setSavedSongs } = useAppContext()
  const { addToQueue, updateQueueItem, getQueueItem } = useDownloadQueue()

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }

    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  useEffect(() => {
    setIsLiked(likedSongs.some(song => song.id === result.id))
  }, [likedSongs, result.id])

  // Handle page visibility for background fetching
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabVisible(!document.hidden)
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [])

  // Background progress fetching
  useEffect(() => {
    if (!processingId || downloadStatus !== 'downloading') {
      return
    }

    let intervalId: NodeJS.Timeout

    const fetchProgress = async (isBackground = false) => {
      try {
        const cacheBuster = isBackground ? `?t=${Date.now()}` : ''
        const progressResponse = await fetch(
          `/api/download/progress?id=${processingId}${cacheBuster}`,
          {
            ...(isBackground && { 
              cache: 'no-store',
              keepalive: true 
            })
          }
        )

        if (!progressResponse.ok) {
          if (!isBackground) {
            console.error('Progress check failed')
          }
          return
        }

        const progressResult = await progressResponse.json()

        // Update progress if available
        if (typeof progressResult.progress === 'number') {
          const mappedProgress = Math.round(10 + (progressResult.progress / 1000) * 50)
          setProgress(prev => Math.max(prev, mappedProgress))
          if (queueId) {
            updateQueueItem(queueId, { progress: mappedProgress })
          }
        }

        // Handle completion or error
        if (progressResult.status === "completed") {
          clearInterval(intervalId)
          // Set download result for the main download function
          setDownloadResult({
            audioUrl: progressResult.download_url
          })
          setProcessingId(null)
          if (queueId) {
            updateQueueItem(queueId, { status: 'processing', downloadUrl: progressResult.download_url })
          }
        }

        if (progressResult.status === "error") {
          clearInterval(intervalId)
          setDownloadStatus('error')
          toast.error(progressResult.details || "Download processing failed")
          if (queueId) {
            updateQueueItem(queueId, { status: 'error', error: progressResult.details || "Download processing failed" })
          }
          setTimeout(() => {
            setDownloadStatus('idle')
            setProgress(0)
            setProcessingId(null)
            setDownloadResult(null)
          }, 3000)
        }
      } catch (error) {
        if (!isBackground) {
          console.error("Progress fetch error:", error)
        }
      }
    }

    // Initial fetch
    fetchProgress(false)

    // Poll every 1 second when tab is visible
    intervalId = setInterval(() => {
      if (isTabVisible) {
        fetchProgress(true)
      }
    }, 1000)

    return () => {
      if (intervalId) clearInterval(intervalId)
    }
  }, [processingId, downloadStatus, isTabVisible])

  const getProxiedImageUrl = (url: string) => {
    if (!url) return "/placeholder.svg"
    return `/api/proxy-image?url=${encodeURIComponent(url)}`
  }

  // Get audio/video URL and song data using new split API approach
  const getOceanSaverData = async (
    format: string,
  ): Promise<{
    processingId: string;
    lyrics?: { syncedLyrics?: string; plainLyrics?: string; hasLyrics: boolean };
    songInfo?: { title?: string; image?: string };
  }> => {
    try {
      // Build the video URL from the song data  
      const videoUrl = `https://www.youtube.com/watch?v=${result.id}`

      // Step 1: Initiate download with the specified format
      const initiateResponse = await fetch(
        `/api/download?url=${encodeURIComponent(videoUrl)}&format=${format}&title=${encodeURIComponent(result.title)}&artist=${encodeURIComponent(result.artist)}`
      )

      if (!initiateResponse.ok) {
        const errorData = await initiateResponse.json().catch(() => null)
        if (errorData && !errorData.success && errorData.message) {
          throw new Error(errorData.message)
        }
        throw new Error(`HTTP error! status: ${initiateResponse.status}`)
      }

      const initiateResult = await initiateResponse.json()

      if (!initiateResult.success) {
        throw new Error(initiateResult.message || "Failed to initiate download")
      }

      if (!initiateResult.processing_id) {
        throw new Error("Failed to get processing ID")
      }

      // Step 2: Store processing ID for background polling
      const processingId = initiateResult.processing_id
      setProcessingId(processingId)
      setInitiateData({
        lyrics: initiateResult.lyrics,
        songInfo: initiateResult.song_info
      })

      // Update queue with processing ID
      if (queueId) {
        updateQueueItem(queueId, { 
          processingId,
          initiateData: {
            lyrics: initiateResult.lyrics,
            songInfo: initiateResult.song_info
          }
        })
      }

      // Return immediately - background polling will handle completion
      return {
        processingId,
        lyrics: initiateResult.lyrics,
        songInfo: initiateResult.song_info
      }

    } catch (error) {
      console.error("OceanSaver audio data fetch error:", error)
      setProcessingId(null)
      if (queueId) {
        updateQueueItem(queueId, { status: 'error', error: 'Failed to initiate download' })
      }
      throw error
    }
  }

  const handleLike = () => {
    const songData = {
      id: result.id,
      name: result.title,
      artist: result.artist,
      artists: {
        primary: [{
          id: result.id,
          name: result.artist,
          role: 'primary',
          image: [{ quality: 'high', url: result.thumbnail }]
        }]
      },
      image: [{ quality: "high", url: result.thumbnail }],
      year: result.year,
      downloadUrl: [{ quality: 'high', url: result.url }],
      album: { name: result.album || 'Unknown Album' }
    }

    if (isLiked) {
      setLikedSongs(prev => prev.filter(song => song.id !== result.id))
    } else {
      setLikedSongs(prev => [...prev, songData])
    }
    setIsLiked(!isLiked)
  }

  // Handle download completion
  useEffect(() => {
    if (!downloadResult || downloadStatus !== 'downloading') {
      return
    }

    const continueDownload = async () => {
      try {
        const selectedOption = [...qualityOptions.audio, ...qualityOptions.video].find(opt => opt.value === selectedQuality)
        if (!selectedOption) {
          throw new Error('Invalid quality option selected')
        }

        // Get the initiate data that was stored when download started
        const downloadData = {
          ...downloadResult,
          ...initiateData
        }

        // ...existing code...
        const persistSongs = (songs: any[]) => {
          try {
            localStorage.setItem('savedSongs', JSON.stringify(songs))
          } catch {}
        }
        // ...existing code...
        const songData = {
          id: result.id,
          name: result.title,
          artist: result.artist,
          artists: { 
            primary: [{ 
              id: result.id,
              name: result.artist,
              role: 'primary',
              image: [{ quality: 'high', url: result.thumbnail }]
            }] 
          },
          image: [{ quality: "high", url: result.thumbnail }],
          year: result.year,
          downloadUrl: [{ quality: 'high', url: downloadData.audioUrl }],
          album: { name: result.album || 'Unknown Album' },
          duration: result.duration,
          ...(result.type === 'music' || result.type === 'video' ? { type: result.type } : { type: 'music' as const }),
        }
        // ...existing code...
        if (selectedOption.format === 'mp4') {
          window.location.href = downloadData.audioUrl
          setProgress(100)
          setDownloadStatus('completed')
          if (queueId) {
            updateQueueItem(queueId, { status: 'completed', progress: 100 })
          }
          setSavedSongs(prev => {
            const updated = [...prev, songData]
            persistSongs(updated)
            return updated
          })
          setTimeout(() => {
            setDownloadStatus('idle')
            setProgress(0)
            setDownloadResult(null)
            setInitiateData(null)
          }, 3000)
        } else {
          setProgress(60)
          if (queueId) {
            updateQueueItem(queueId, { status: 'processing', progress: 60 })
          }
          const progressStages = [
            { point: 65, message: "Loading FFmpeg..." },
            { point: 75, message: "Processing audio..." },
            { point: 85, message: "Adding metadata..." },
            { point: 95, message: "Preparing download..." }
          ]
          let currentStage = 0
          const progressInterval = setInterval(() => {
            if (currentStage < progressStages.length) {
              const stage = progressStages[currentStage]
              setProgress(stage.point)
              if (queueId) {
                updateQueueItem(queueId, { progress: stage.point })
              }
              currentStage++
            }
          }, 2000)
          const success = await generateAudioWithMetadata({
            audioUrl: downloadData.audioUrl,
            imageUrl: result.thumbnail,
            songName: result.title,
            artist: result.artist,
            album: result.album || 'Unknown Album',
            year: result.year?.toString() || new Date().getFullYear().toString(),
            format: selectedOption.format,
            lyrics: downloadData.lyrics,
          })
          clearInterval(progressInterval)
          if (success) {
            setProgress(100)
            setDownloadStatus('completed')
            if (queueId) {
              updateQueueItem(queueId, { status: 'completed', progress: 100 })
            }
            setSavedSongs(prev => {
              const updated = [...prev, songData]
              persistSongs(updated)
              return updated
            })
            setTimeout(() => {
              setDownloadStatus('idle')
              setProgress(0)
              setDownloadResult(null)
              setInitiateData(null)
            }, 2000)
          } else {
            setDownloadStatus('error')
            if (queueId) {
              updateQueueItem(queueId, { status: 'error', error: `Failed to generate ${selectedOption.format.toUpperCase()} file` })
            }
            toast.error(`Failed to generate ${selectedOption.format.toUpperCase()} file`)
            setTimeout(() => {
              setDownloadStatus('idle')
              setProgress(0)
              setDownloadResult(null)
              setInitiateData(null)
            }, 3000)
          }
        }
      } catch (error) {
        setDownloadStatus('error')
        const errorMessage = error instanceof Error ? error.message : 'Download failed'
        if (queueId) {
          updateQueueItem(queueId, { status: 'error', error: errorMessage })
        }
        toast.error(`Download failed: ${errorMessage}`)
        setTimeout(() => {
          setDownloadStatus('idle')
          setProgress(0)
          setDownloadResult(null)
        }, 3000)
      }
    }

    continueDownload()
  }, [downloadResult, downloadStatus, selectedQuality, result, setSavedSongs, queueId, updateQueueItem])

  const handleDownload = async (quality: string) => {
    setDownloadStatus('downloading')
    setProgress(0)
    setSelectedQuality(quality)
    setShowQualityDropdown(false)
    setDownloadResult(null) // Reset any previous result
    setInitiateData(null) // Reset any previous initiate data

    try {
      const selectedOption = [...qualityOptions.audio, ...qualityOptions.video].find(opt => opt.value === quality)
      if (!selectedOption) {
        throw new Error('Invalid quality option selected')
      }
      const format = selectedOption.value
      
      // Add to download queue
      const newQueueId = addToQueue({
        songId: result.id,
        title: result.title,
        artist: result.artist,
        thumbnail: result.thumbnail,
        album: result.album,
        duration: result.duration,
        year: result.year,
        type: result.type === 'music' || result.type === 'video' ? result.type : 'music',
        quality: quality,
        format: format,
      })
      setQueueId(newQueueId)
      
      setProgress(10)
      updateQueueItem(newQueueId, { status: 'downloading', progress: 10 })
      
      // Initiate download - completion will be handled by background polling
      await getOceanSaverData(format)
      // The rest of the download process will continue when downloadResult is set
    } catch (error) {
      setDownloadStatus('error')
      const errorMessage = error instanceof Error ? error.message : 'Download failed'
      toast.error(`Download failed: ${errorMessage}`)
      if (queueId) {
        updateQueueItem(queueId, { status: 'error', error: errorMessage })
      }
      setTimeout(() => {
        setDownloadStatus('idle')
        setProgress(0)
        setDownloadResult(null)
        setInitiateData(null)
      }, 3000)
    }
  }

  const SongContent = () => (
    <div className="space-y-6">
      {/* Compact Modern Song Header */}
      <div className="flex items-start gap-4 py-5 px-1">
        {/* Thumbnail */}
        <div className="flex-shrink-0">
          <img
            src={getProxiedImageUrl(result.thumbnail)}
            alt={result.title}
            className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-xl object-cover shadow-lg ring-1 ring-black/10 dark:ring-white/10"
            onError={(e) => {
              const target = e.target as HTMLImageElement
              target.src = "/placeholder.svg"
            }}
          />
        </div>

        {/* Song Details */}
        <div className="flex-1 min-w-0 space-y-2">
          {/* Title and Like Button */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-foreground leading-tight line-clamp-1">
                {result.title}
              </h1>
              <p className="text-base sm:text-lg text-muted-foreground mt-1 font-medium line-clamp-1">
                {result.artist}
              </p>
            </div>
            <Button
              onClick={handleLike}
              variant={isLiked ? "default" : "outline"}
              size="sm"
              className="flex-shrink-0 gap-2 px-3 py-2 rounded-full transition-all duration-200"
            >
              <Heart className={cn("w-4 h-4", isLiked && "fill-current")} />
              <span className="hidden sm:inline">
                {isLiked ? "Liked" : "Like"}
              </span>
            </Button>
          </div>

          {/* Metadata */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            {result.album && (
              <div className="flex items-center gap-1">
                <Album className="w-3.5 h-3.5" />
                <span className="truncate max-w-[115px] line-clamp-1">{result.album}</span>
              </div>
            )}
            <div className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>{result.duration}</span>
            </div>
            {result.year && (
              <div className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                <span>{result.year}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <Separator />

      {/* Compact Download Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Download className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold">Download</h3>
        </div>

        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
          <p className="text-xs text-blue-700 dark:text-blue-300">
            <strong>Audio downloads</strong> include embedded cover art and metadata. FLAC provides lossless quality for audiophiles.
          </p>
        </div>

        {result.type === 'music' ? (
          <div className="space-y-3">
            {downloadStatus === 'downloading' && (
              <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Processing audio...
                  </span>
                  <span className="font-medium">{Math.round(progress)}%</span>
                </div>
                <div className="w-full bg-background rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {progress < 60 && progress >= 10
                    ? "Converting and preparing your download..."
                    : progress < 75
                    ? "Loading FFmpeg..."
                    : progress < 85
                    ? "Processing audio..."
                    : progress < 95
                    ? "Adding metadata and cover art..."
                    : "Finalizing your audio file..."}
                </p>
              </div>
            )}

            {downloadStatus === 'completed' && (
              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
                <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                  <Check className="w-4 h-4" />
                  <span className="text-sm font-medium">Audio downloaded successfully!</span>
                </div>
              </div>
            )}

            {downloadStatus === 'error' && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
                  <X className="w-4 h-4" />
                  <span className="text-sm font-medium">Download failed. Please try again.</span>
                </div>
              </div>
            )}

            {downloadStatus === 'idle' && (
              <div className="space-y-2">
                {qualityOptions.audio.map((option) => (
                  <Button
                    key={option.value}
                    variant="outline"
                    className="w-full justify-between h-auto p-4 transition-colors"
                    onClick={() => handleDownload(option.value)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <FileAudio className="w-4 h-4 text-primary" />
                      </div>
                      <div className="text-left">
                        <div className="font-medium">{option.label}</div>
                        <div className="text-xs text-muted-foreground">{option.description}</div>
                      </div>
                    </div>
                    <Download className="w-4 h-4 text-muted-foreground" />
                  </Button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <Tabs defaultValue="audio" className="w-full">
            <TabsList className="grid w-full h-10 grid-cols-2">
              <TabsTrigger value="audio" className="flex items-center gap-2 text-sm">
                <Music2 className="w-4 h-4" />
                Audio
              </TabsTrigger>
              <TabsTrigger value="video" className="flex items-center gap-2 text-sm">
                <Video className="w-4 h-4" />
                Video
              </TabsTrigger>
            </TabsList>

            <TabsContent value="audio" className="space-y-3 mt-4">
              {downloadStatus === 'downloading' && (
                <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Processing audio...
                    </span>
                    <span className="font-medium">{Math.round(progress)}%</span>
                  </div>
                  <div className="w-full bg-background rounded-full h-2">
                    <div
                      className="bg-primary h-2 rounded-full transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {progress < 60 && progress >= 10
                      ? "Converting and preparing your download..."
                      : progress < 75
                      ? "Loading FFmpeg..."
                      : progress < 85
                      ? "Processing audio..."
                      : progress < 95
                      ? "Adding metadata and cover art..."
                      : "Finalizing your audio file..."}
                  </p>
                </div>
              )}

              {downloadStatus === 'completed' && (
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
                  <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                    <Check className="w-4 h-4" />
                    <span className="text-sm font-medium">Audio downloaded successfully!</span>
                  </div>
                </div>
              )}

              {downloadStatus === 'error' && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                  <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
                    <X className="w-4 h-4" />
                    <span className="text-sm font-medium">Download failed. Please try again.</span>
                  </div>
                </div>
              )}

              {downloadStatus === 'idle' && (
                <div className="space-y-2">
                  {qualityOptions.audio.map((option) => (
                    <Button
                      key={option.value}
                      variant="outline"
                      className="w-full justify-between h-auto p-4 transition-colors"
                      onClick={() => handleDownload(option.value)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                          <FileAudio className="w-4 h-4 text-primary" />
                        </div>
                        <div className="text-left">
                          <div className="font-medium">{option.label}</div>
                          <div className="text-xs text-muted-foreground">{option.description}</div>
                        </div>
                      </div>
                      <Download className="w-4 h-4 text-muted-foreground" />
                    </Button>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="video" className="space-y-3 mt-4">
              <div className="grid grid-cols-2 gap-2">
                {qualityOptions.video.map((option) => (
                  <Button
                    key={option.value}
                    variant="outline"
                    className="justify-between h-auto p-4 hover:bg-muted/50 transition-colors"
                    onClick={() => handleDownload(option.value)}
                    disabled={downloadStatus === 'downloading'}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <Video className="w-4 h-4 text-primary" />
                      </div>
                      <div className="text-left">
                        <div className="font-medium">{option.quality}</div>
                        <div className="text-xs text-muted-foreground">MP4</div>
                      </div>
                    </div>
                    <Download className="w-4 h-4 text-muted-foreground md:block hidden" />
                  </Button>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  )

  if (isMobile) {
    return (
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          {trigger}
        </SheetTrigger>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-2xl">
          <SheetHeader className="text-left pb-4">
            <SheetTitle className="sr-only">Song Details</SheetTitle>
          </SheetHeader>
          <ScrollArea className="h-full">
            <SongContent />
          </ScrollArea>
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="sr-only">Song Details</DialogTitle>
        </DialogHeader>
        <ScrollArea className="max-h-[80vh]">
          <SongContent />
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}