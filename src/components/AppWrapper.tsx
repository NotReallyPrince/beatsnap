"use client"

import React, { useState, useEffect } from 'react'
import Header from "@/components/Header"
import Footer from "@/components/Footer"
import BottomNav from "@/components/BottomNav"
import LoadingAnimation from "@/components/LoadingAnimation"
import PWAInstallPrompt from "@/components/PWAInstallPrompt"
import ServiceWorkerRegistration from "@/components/ServiceWorkerRegistration"

interface AppWrapperProps {
  children: React.ReactNode
}

export default function AppWrapper({ children }: AppWrapperProps) {
  const [isLoading, setIsLoading] = useState(false) // Start as false to avoid hydration issues
  const [showContent, setShowContent] = useState(true) // Start as true
  const [mounted, setMounted] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    setMounted(true)
    
    // Check if device is mobile
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }
    
    checkMobile()
    window.addEventListener('resize', checkMobile)
    
    // Check if this is first visit only after mounting and only on mobile
    const hasVisited = sessionStorage.getItem('beatsnap-visited')
    
    if (!hasVisited && window.innerWidth < 768) {
      sessionStorage.setItem('beatsnap-visited', 'true')
      setIsLoading(true)
      setShowContent(false)
      
      const timer = setTimeout(() => {
        setIsLoading(false)
        setTimeout(() => setShowContent(true), 300) // Slight delay for smooth transition
      }, 3000)
      
      return () => {
        clearTimeout(timer)
        window.removeEventListener('resize', checkMobile)
      }
    }
    
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const handleLoadingComplete = () => {
    setIsLoading(false)
    setTimeout(() => setShowContent(true), 300)
  }

  // Don't render loading animation until mounted to avoid hydration mismatch
  if (!mounted) {
    return (
      <div className="flex flex-col min-h-screen">
        <div className="hidden md:block">
          <Header />
        </div>
        <main className="flex-grow pb-16 md:pb-0 md:pt-0">
          {children}
        </main>
        <div className="hidden md:block">
          <Footer />
        </div>
        <div className="md:hidden">
          <BottomNav />
        </div>
      </div>
    )
  }  return (
    <>
      <ServiceWorkerRegistration />
      {/* Only show loading animation on mobile devices */}
      {isMobile && <LoadingAnimation isLoading={isLoading} onComplete={handleLoadingComplete} />}
      
      <div 
        className={`transition-opacity duration-300 ${
          showContent ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ display: (isLoading && isMobile) ? 'none' : 'block' }}
      >
        <div className="flex flex-col min-h-screen">
          {/* Header - Hidden on mobile devices */}
          <div className="hidden md:block">
            <Header />
          </div>
          
          {/* Main content with responsive padding */}
          <main className="flex-grow pb-16 md:pb-0 md:pt-0">
            {children}
          </main>
          
          {/* Footer - Hidden on mobile devices */}
          <div className="hidden md:block">
            <Footer />
          </div>
          
          {/* Bottom Navigation - Only visible on mobile */}
          <div className="md:hidden">
            <BottomNav />
          </div>
        </div>
        
        {/* PWA Install Prompt */}
        <PWAInstallPrompt />
      </div>
    </>
  )
}
