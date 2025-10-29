"use client"

import React, { useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { 
  Download, 
  Loader2, 
  CheckCircle2, 
  XCircle, 
  Clock,
  Trash2,
  X
} from 'lucide-react'
import { useDownloadQueue, type QueueItem } from '@/app/context/DownloadQueueContext'
import { cn } from '@/lib/utils'

export default function DownloadQueue() {
  const { queue, removeFromQueue, clearCompleted, updateQueueItem } = useDownloadQueue()

  // Background polling for downloading items
  useEffect(() => {
    const downloadingItems = queue.filter(item => 
      item.status === 'downloading' && item.processingId
    )

    if (downloadingItems.length === 0) return

    const intervalId = setInterval(async () => {
      for (const item of downloadingItems) {
        if (!item.processingId) continue

        try {
          const response = await fetch(
            `/api/download/progress?id=${item.processingId}&t=${Date.now()}`,
            { cache: 'no-store' }
          )

          if (!response.ok) continue

          const result = await response.json()

          // Update progress
          if (typeof result.progress === 'number') {
            const mappedProgress = Math.round(10 + (result.progress / 1000) * 50)
            updateQueueItem(item.id, { progress: Math.max(item.progress, mappedProgress) })
          }

          // Handle completion
          if (result.status === 'completed') {
            updateQueueItem(item.id, {
              status: 'processing',
              downloadUrl: result.download_url,
              progress: 60
            })
          }

          // Handle error
          if (result.status === 'error') {
            updateQueueItem(item.id, {
              status: 'error',
              error: result.details || 'Download failed'
            })
          }
        } catch (error) {
          console.error('Progress fetch error for', item.id, error)
        }
      }
    }, 1500)

    return () => clearInterval(intervalId)
  }, [queue, updateQueueItem])

  const activeQueue = queue.filter(item => 
    item.status !== 'completed' || 
    (item.status === 'completed' && Date.now() - item.timestamp < 5000)
  )

  if (activeQueue.length === 0) return null

  const getStatusIcon = (status: QueueItem['status']) => {
    switch (status) {
      case 'queued':
        return <Clock className="w-4 h-4 text-muted-foreground" />
      case 'downloading':
      case 'processing':
        return <Loader2 className="w-4 h-4 animate-spin text-primary" />
      case 'completed':
        return <CheckCircle2 className="w-4 h-4 text-green-500" />
      case 'error':
        return <XCircle className="w-4 h-4 text-destructive" />
    }
  }

  const getStatusText = (item: QueueItem) => {
    switch (item.status) {
      case 'queued':
        return 'Queued'
      case 'downloading':
        return 'Downloading...'
      case 'processing':
        return 'Processing...'
      case 'completed':
        return 'Completed'
      case 'error':
        return item.error || 'Failed'
    }
  }

  const getProxiedImageUrl = (url: string) => {
    if (!url) return "/placeholder.svg"
    return `/api/proxy-image?url=${encodeURIComponent(url)}`
  }

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Download className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold">Downloads</h2>
          <Badge variant="secondary" className="text-xs">
            {activeQueue.length}
          </Badge>
        </div>
        {queue.some(item => item.status === 'completed' || item.status === 'error') && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearCompleted}
            className="text-xs"
          >
            Clear Completed
          </Button>
        )}
      </div>

      <div className="space-y-3">
        {activeQueue.map(item => (
          <Card 
            key={item.id}
            className={cn(
              "border transition-all duration-300",
              item.status === 'completed' && "border-green-500/30 bg-green-50/50 dark:bg-green-900/10",
              item.status === 'error' && "border-destructive/30 bg-destructive/5"
            )}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                {/* Thumbnail */}
                <div className="flex-shrink-0">
                  <img
                    src={getProxiedImageUrl(item.thumbnail)}
                    alt={item.title}
                    className="w-12 h-12 rounded-lg object-cover"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement
                      target.src = "/placeholder.svg"
                    }}
                  />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-sm truncate">
                        {item.title}
                      </h3>
                      <p className="text-xs text-muted-foreground truncate">
                        {item.artist}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFromQueue(item.id)}
                      className="h-6 w-6 p-0 flex-shrink-0"
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>

                  {/* Status and Progress */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs">
                      {getStatusIcon(item.status)}
                      <span className={cn(
                        item.status === 'error' && "text-destructive",
                        item.status === 'completed' && "text-green-600 dark:text-green-400"
                      )}>
                        {getStatusText(item)}
                      </span>
                      {(item.status === 'downloading' || item.status === 'processing') && (
                        <span className="text-muted-foreground ml-auto">
                          {Math.round(item.progress)}%
                        </span>
                      )}
                      <Badge variant="outline" className="text-xs ml-auto">
                        {item.format.toUpperCase()}
                      </Badge>
                    </div>

                    {(item.status === 'downloading' || item.status === 'processing') && (
                      <Progress value={item.progress} className="h-1" />
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
