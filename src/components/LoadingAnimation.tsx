"use client"

import React, { useState, useEffect } from 'react'

interface LoadingAnimationProps {
  isLoading: boolean
  onComplete?: () => void
}

export default function LoadingAnimation({ isLoading, onComplete }: LoadingAnimationProps) {
  const [mounted, setMounted] = useState(false)
  const [animationPhase, setAnimationPhase] = useState<'logo' | 'zoomOut'>('logo')

  useEffect(() => {
    setMounted(true)
  }, [])

  React.useEffect(() => {
    if (isLoading) {
      // Phase 1: Show logo for 2 seconds
      const logoTimer = setTimeout(() => {
        setAnimationPhase('zoomOut')
      }, 2000)

      // Phase 2: Zoom out animation for 1 second, then complete
      const completeTimer = setTimeout(() => {
        onComplete?.()
      }, 3000)

      return () => {
        clearTimeout(logoTimer)
        clearTimeout(completeTimer)
      }
    }
  }, [isLoading, onComplete])

  if (!isLoading || !mounted) return null

  return (
    <>
      <style jsx>{`
        @keyframes logoFadeIn {
          0% { 
            opacity: 0; 
            transform: scale(0.8); 
          }
          100% { 
            opacity: 1; 
            transform: scale(1); 
          }
        }
        
        @keyframes zoomOut {
          0% { 
            transform: scale(1); 
            opacity: 1; 
          }
          100% { 
            transform: scale(10); 
            opacity: 0; 
          }
        }
        
        .logo-fade-in {
          animation: logoFadeIn 0.8s ease-out forwards;
        }
        
        .zoom-out {
          animation: zoomOut 1s ease-in forwards;
        }
      `}</style>

      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black">
        <div
          className={`flex flex-col items-center justify-center ${animationPhase === 'logo' ? 'logo-fade-in' : 'zoom-out'
            }`}
        >
          {/* Logo */}
          <div className="relative mb-6">            <div className="w-32 h-32 md:w-40 md:h-40 rounded-2xl flex items-center justify-center shadow-2xl overflow-hidden">
            {/* App icon */}
            <img
              src="/android-chrome-512x512.png"
              alt="BeatSnap Logo"
              className="w-full h-full object-cover"
            />
          </div>
          </div>

          {/* App Name */}
          <h1 className="text-5xl md:text-7xl font-bold text-white tracking-tight">
            BeatSnap
          </h1>
        </div>
      </div>
    </>
  )
}
