"use client";

import React, { useState, useEffect } from "react";
import { changelogData } from "./changelog-data";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { useTheme } from "next-themes";
import {
  Settings,
  Volume2,
  Download,
  Music,
  Palette,
  Bell,
  Shield,
  Trash2,
  RefreshCw,
  Info,
  Moon,
  Sun,
  Monitor,
  User,
  Play,
  SkipForward,
  Headphones,
  ChevronRight,
} from "lucide-react";
import { useAppContext } from "../context/AppContext";

type SettingItemProps = {
  icon: React.ElementType;
  title: string;
  description?: string;
  children?: React.ReactNode;
  onClick?: () => void;
};

const SettingItem: React.FC<SettingItemProps> = ({
  icon: Icon,
  title,
  description,
  children,
  onClick,
}) => (
  <div
    className={`flex items-center justify-between p-4 rounded-xl bg-card hover:bg-accent/50 transition-colors ${
      onClick ? "cursor-pointer" : ""
    }`}
    onClick={onClick}
  >
    <div className="flex items-center gap-4 flex-1">
      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <div className="flex-1">
        <h3 className="font-medium">{title}</h3>
        {description && (
          <p className="text-sm text-muted-foreground mt-1">{description}</p>
        )}
      </div>
    </div>
    <div className="flex items-center gap-2">
      {children}
      {onClick && <ChevronRight className="w-4 h-4 text-muted-foreground" />}
    </div>
  </div>
);

export default function SettingsPage() {
  const [showChangelog, setShowChangelog] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // Detect mobile device
    const checkMobile = () => {
      setIsMobile(window.matchMedia("(max-width: 767px)").matches);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);
  const { theme, setTheme } = useTheme();
  const { savedSongs, setSavedSongs, likedSongs, setLikedSongs } =
    useAppContext();
  const [mounted, setMounted] = useState(false);
  const [settings, setSettings] = useState({
    autoPlay: true,
    downloadQuality: "high",
    notifications: true,
    shuffle: false,
    repeat: "off",
    volume: [75],
    crossfade: [0],
    skipDuration: [10],
    cacheSize: "1GB",
    autoDownload: false,
    offlineMode: false,
  });

  useEffect(() => {
    setMounted(true);
    // Load settings from localStorage
    const savedSettings = localStorage.getItem("appSettings");
    if (savedSettings) {
      setSettings(JSON.parse(savedSettings));
    }
  }, []);

  const saveSettings = (newSettings: any) => {
    setSettings(newSettings);
    localStorage.setItem("appSettings", JSON.stringify(newSettings));
  };

  const clearAllData = () => {
    if (
      confirm(
        "Are you sure you want to clear all data? This action cannot be undone."
      )
    ) {
      localStorage.clear();
      setSavedSongs([]);
      setLikedSongs([]);
      setSettings({
        autoPlay: true,
        downloadQuality: "high",
        notifications: true,
        shuffle: false,
        repeat: "off",
        volume: [75],
        crossfade: [0],
        skipDuration: [10],
        cacheSize: "1GB",
        autoDownload: false,
        offlineMode: false,
      });
    }
  };

  const exportData = () => {
    const data = {
      savedSongs: savedSongs,
      likedSongs: likedSongs,
      settings: settings,
    };
    const dataStr = JSON.stringify(data, null, 2);
    const dataUri =
      "data:application/json;charset=utf-8," + encodeURIComponent(dataStr);
    const exportFileDefaultName = `beatsnap-backup-${
      new Date().toISOString().split("T")[0]
    }.json`;

    const linkElement = document.createElement("a");
    linkElement.setAttribute("href", dataUri);
    linkElement.setAttribute("download", exportFileDefaultName);
    linkElement.click();
  };

  if (!mounted) {
    return null;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-2">
        <Settings className="h-7 w-7" />
        <h1 className="text-2xl font-bold">Settings</h1>
        </div>
        <p className="text-muted-foreground">Customize your music experience</p>
      </div>

      {/* App Info Section - Compact */}
      <Card className="p-4">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center">
            <Music className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-base">BeatSnap</h3>
            <p className="text-xs text-muted-foreground">
              Version {changelogData[0]?.version}
            </p>
          </div>
        </div>
        <Separator className="my-2" />
        <div className="flex justify-between items-center text-xs mb-2">
          <span className="text-muted-foreground">Music Source</span>
          <span className="font-medium">YouTube Music</span>
        </div>
        <div className="flex justify-between items-center text-xs mb-3">
          <span className="text-muted-foreground">Last Updated</span>
          <span className="font-medium">{changelogData[0]?.date}</span>
        </div>
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
          <p className="text-xs text-blue-700 dark:text-blue-300">
            <strong>Privacy Note:</strong> We are not interested in your data. All song download data is stored locally in your browser's localStorage and never sent to our servers.
          </p>
        </div>
      </Card>

      {/* Theme Switcher - Compact */}
      <Card className="p-4">
        <CardHeader className="p-0 mb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <Palette className="w-4 h-4" /> Theme
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="flex gap-2">
            <button
              className={`flex flex-col items-center w-full justify-center gap-1 rounded-md border px-4 py-2 text-sm transition-colors ${
                theme === "light"
                  ? "bg-primary text-primary-foreground"
                  : "border-input bg-background hover:bg-accent hover:text-accent-foreground"
              }`}
              onClick={() => setTheme("light")}
            >
              <Sun className="w-4 h-4" />
              Light
            </button>
            <button
              className={`flex flex-col items-center w-full justify-center gap-1 rounded-md border px-4 py-2 text-sm transition-colors ${
                theme === "dark"
                  ? "bg-primary text-primary-foreground"
                  : "border-input bg-background hover:bg-accent hover:text-accent-foreground"
              }`}
              onClick={() => setTheme("dark")}
            >
              <Moon className="w-4 h-4" />
              Dark
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Actions Section - Compact */}
      <div className="space-y-2">
        <SettingItem
          icon={RefreshCw}
          title="What's New"
          description="View recent updates and changes"
          onClick={() => setShowChangelog(true)}
        />

        <SettingItem
          icon={Info}
          title="Help Center"
          description="Get help and support"
          onClick={() => window.open("https://t.me/notreallyprince", "_blank")}
        />
        {showChangelog &&
          (isMobile ? (
            <Sheet open={showChangelog} onOpenChange={setShowChangelog}>
              <SheetContent side="bottom" className="rounded-t-2xl">
                <SheetHeader className="mb-4">
                  <SheetTitle>What's New</SheetTitle>
                  <SheetDescription>
                    Recent updates and improvements to BeatSnap
                  </SheetDescription>
                </SheetHeader>
                <div className="space-y-4 mt-2">
                  {changelogData.map((entry) => (
                    <div key={entry.version}>
                      <h4 className="font-semibold">
                        {entry.version}{" "}
                        <span className="text-xs text-muted-foreground">
                          {entry.date}
                        </span>
                      </h4>
                      <ul className="list-disc ml-5 text-sm mt-1">
                        {entry.changes.map((change, idx) => (
                          <li key={idx}>{change}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </SheetContent>
            </Sheet>
          ) : (
            <Dialog open={showChangelog} onOpenChange={setShowChangelog}>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>What's New</DialogTitle>
                  <DialogDescription>
                    Recent updates and improvements to BeatSnap
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 mt-2">
                  {changelogData.map((entry) => (
                    <div key={entry.version}>
                      <h4 className="font-semibold">
                        {entry.version}{" "}
                        <span className="text-xs text-muted-foreground">
                          {entry.date}
                        </span>
                      </h4>
                      <ul className="list-disc ml-5 text-sm mt-1">
                        {entry.changes.map((change, idx) => (
                          <li key={idx}>{change}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </DialogContent>
            </Dialog>
          ))}
      </div>
    </div>
  );
}
