'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { X, Download, Smartphone } from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>
  prompt(): Promise<void>
}

export default function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [showInstallPrompt, setShowInstallPrompt] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)

  useEffect(() => {
    // Check if device is iOS
    const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
    setIsIOS(iOS)

    // Check if app is already installed (standalone mode)
    const standalone = window.matchMedia('(display-mode: standalone)').matches || 
                      (window.navigator as any).standalone ||
                      document.referrer.includes('android-app://')
    setIsStandalone(standalone)

    // Check if user has already dismissed the prompt
    const dismissed = localStorage.getItem('pwa-install-dismissed')
    
    if (!standalone && !dismissed) {
      // For Android/Chrome - listen for beforeinstallprompt
      const handleBeforeInstallPrompt = (e: Event) => {
        e.preventDefault()
        setDeferredPrompt(e as BeforeInstallPromptEvent)
        setShowInstallPrompt(true)
      }

      window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)

      // For iOS - show custom prompt after a delay
      if (iOS) {
        const timer = setTimeout(() => {
          setShowInstallPrompt(true)
        }, 3000) // Show after 3 seconds
        
        return () => {
          clearTimeout(timer)
          window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
        }
      }

      return () => {
        window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      }
    }
  }, [])

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      // For Android/Chrome
      deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      
      if (outcome === 'accepted') {
        console.log('User accepted the install prompt')
      } else {
        console.log('User dismissed the install prompt')
      }
      
      setDeferredPrompt(null)
      setShowInstallPrompt(false)
    } else if (isIOS) {
      // For iOS, we can't trigger install programmatically
      // Show instructions instead
      alert('To install this app on your iPhone/iPad, tap the Share button in Safari and then "Add to Home Screen"')
    }
  }

  const handleDismiss = () => {
    setShowInstallPrompt(false)
    localStorage.setItem('pwa-install-dismissed', 'true')
    
    // Clear the dismissed flag after 7 days
    setTimeout(() => {
      localStorage.removeItem('pwa-install-dismissed')
    }, 7 * 24 * 60 * 60 * 1000)
  }

  // Don't show if app is already installed or user dismissed
  if (isStandalone || !showInstallPrompt) {
    return null
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 bg-background border border-border rounded-lg shadow-lg p-4 flex items-center gap-3 animate-in slide-in-from-bottom-4">
      <div className="flex-shrink-0">
        <Smartphone className="h-6 w-6 text-primary" />
      </div>
      
      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-sm text-foreground">
          Install BeatSnap
        </h3>
        <p className="text-xs text-muted-foreground mt-1">
          {isIOS 
            ? 'Add to your home screen for a better experience' 
            : 'Get the full app experience with offline access'
          }
        </p>
      </div>
      
      <div className="flex gap-2">
        <Button
          size="sm"
          onClick={handleInstallClick}
          className="flex items-center gap-1"
        >
          <Download className="h-4 w-4" />
          Install
        </Button>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDismiss}
          className="flex-shrink-0"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
