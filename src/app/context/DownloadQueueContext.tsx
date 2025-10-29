"use client"

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'

export interface QueueItem {
  id: string
  songId: string
  title: string
  artist: string
  thumbnail: string
  album?: string
  duration: string
  year?: number
  type: 'music' | 'video'
  quality: string
  format: string
  status: 'queued' | 'downloading' | 'processing' | 'completed' | 'error'
  progress: number
  processingId?: string
  downloadUrl?: string
  error?: string
  timestamp: number
  initiateData?: {
    lyrics?: { syncedLyrics?: string; plainLyrics?: string; hasLyrics: boolean }
    songInfo?: { title?: string; image?: string }
  }
}

interface DownloadQueueContextType {
  queue: QueueItem[]
  addToQueue: (item: Omit<QueueItem, 'id' | 'timestamp' | 'status' | 'progress'>) => string
  updateQueueItem: (id: string, updates: Partial<QueueItem>) => void
  removeFromQueue: (id: string) => void
  clearCompleted: () => void
  getQueueItem: (id: string) => QueueItem | undefined
}

const DownloadQueueContext = createContext<DownloadQueueContextType | undefined>(undefined)

export function DownloadQueueProvider({ children }: { children: React.ReactNode }) {
  const [queue, setQueue] = useState<QueueItem[]>([])
  const [isClient, setIsClient] = useState(false)
  const [hasLoaded, setHasLoaded] = useState(false)

  // Initialize client-side flag
  useEffect(() => {
    setIsClient(true)
  }, [])

  // Load queue from localStorage on mount
  useEffect(() => {
    if (!isClient || hasLoaded) return

    try {
      const savedQueue = localStorage.getItem('download-queue')
      if (savedQueue) {
        const parsed = JSON.parse(savedQueue) as QueueItem[]
        // Filter out completed items older than 1 hour and failed items
        const filtered = parsed.filter(item => {
          if (item.status === 'completed' || item.status === 'error') {
            const oneHourAgo = Date.now() - 60 * 60 * 1000
            return item.timestamp > oneHourAgo
          }
          return true
        })
        setQueue(filtered)
      }
      setHasLoaded(true)
    } catch (error) {
      console.error('Error loading download queue:', error)
      setHasLoaded(true)
    }
  }, [isClient, hasLoaded])

  // Save queue to localStorage whenever it changes
  useEffect(() => {
    if (!isClient || !hasLoaded) return

    try {
      localStorage.setItem('download-queue', JSON.stringify(queue))
    } catch (error) {
      console.error('Error saving download queue:', error)
    }
  }, [queue, isClient, hasLoaded])

  const addToQueue = useCallback((item: Omit<QueueItem, 'id' | 'timestamp' | 'status' | 'progress'>) => {
    const id = `${item.songId}-${Date.now()}`
    const newItem: QueueItem = {
      ...item,
      id,
      timestamp: Date.now(),
      status: 'queued',
      progress: 0,
    }
    
    setQueue(prev => [...prev, newItem])
    return id
  }, [])

  const updateQueueItem = useCallback((id: string, updates: Partial<QueueItem>) => {
    setQueue(prev => prev.map(item => 
      item.id === id ? { ...item, ...updates } : item
    ))
  }, [])

  const removeFromQueue = useCallback((id: string) => {
    setQueue(prev => prev.filter(item => item.id !== id))
  }, [])

  const clearCompleted = useCallback(() => {
    setQueue(prev => prev.filter(item => item.status !== 'completed' && item.status !== 'error'))
  }, [])

  const getQueueItem = useCallback((id: string) => {
    return queue.find(item => item.id === id)
  }, [queue])

  return (
    <DownloadQueueContext.Provider
      value={{
        queue,
        addToQueue,
        updateQueueItem,
        removeFromQueue,
        clearCompleted,
        getQueueItem,
      }}
    >
      {children}
    </DownloadQueueContext.Provider>
  )
}

export function useDownloadQueue() {
  const context = useContext(DownloadQueueContext)
  if (context === undefined) {
    throw new Error('useDownloadQueue must be used within a DownloadQueueProvider')
  }
  return context
}
