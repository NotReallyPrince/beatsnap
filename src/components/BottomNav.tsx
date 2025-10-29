"use client"

import { Library, Search, Settings } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { motion } from "framer-motion"

export default function BottomNav() {
  const pathname = usePathname()

  const navItems = [
    { href: "/", icon: Library, label: "Home" },
    { href: "/search", icon: Search, label: "Search" },
    { href: "/settings", icon: Settings, label: "Settings" }
  ]

  const getActiveIndex = () => {
    return navItems.findIndex(item => item.href === pathname)
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 px-4 pb-4 pointer-events-none md:hidden">
      <nav className="relative w-full max-w-sm mx-auto">
        {/* Floating Navigation Container */}
        <div className="relative backdrop-blur-xl bg-black/30 rounded-2xl p-2 shadow-lg border border-white/10 pointer-events-auto">
          <div className="grid grid-cols-3 relative">
            {/* Active Background Pill */}
            <div
              className="absolute inset-y-0 transition-all duration-300 ease-in-out"
              style={{
                left: `${(getActiveIndex() * 100) / 3}%`,
                width: "33.333%",
                transform: getActiveIndex() >= 0 ? 'translateX(0)' : 'translateX(-100%)'
              }}
            >
              <motion.div
                layoutId="active-pill"
                className="h-full mx-2 rounded-xl bg-white/10"
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              />
            </div>

            {/* Navigation Links */}
            {navItems.map((item, index) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex flex-col items-center justify-center py-2 px-4 transition-colors ${
                    isActive ? "text-white" : "text-white/50 hover:text-white/75"
                  }`}
                >
                  <Icon className="h-5 w-5 mb-1" />
                  <span className="text-xs font-medium text-center leading-tight">{item.label}</span>
                </Link>
              )
            })}
          </div>
        </div>
      </nav>
    </div>
  )
}

