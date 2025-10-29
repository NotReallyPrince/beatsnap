"use client"

import type React from "react"

import { useEffect, useState } from "react"

export default function DeviceCheck({ children }: { children: React.ReactNode }) {
  const [isMobile, setIsMobile] = useState(true)

  useEffect(() => {
    const checkDevice = () => {
      const mobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
      setIsMobile(mobile)
    }

    checkDevice()
    window.addEventListener("resize", checkDevice)
    return () => window.removeEventListener("resize", checkDevice)
  }, [])

  if (!isMobile) {
    return (
      <div className="fixed inset-0 bg-background flex items-center justify-center p-6 z-50">
        <div className="max-w-md w-full bg-card rounded-lg p-6 text-center space-y-4 shadow-lg border">
          <h2 className="text-2xl font-bold text-foreground">Mobile Only Platform</h2>
          <p className="text-muted-foreground">
            This platform is optimized for mobile devices. Please access it from your smartphone or tablet for the best
            experience.
          </p>
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">
              Tip: Use your mobile device or enable mobile device emulation in your browser's developer tools.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return <>{children}</>
}

