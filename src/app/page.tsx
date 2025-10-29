"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { useAppContext } from "./context/AppContext";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Download,
  Heart,
  Music,
  Play,
  Clock,
  User,
  Search,
} from "lucide-react";
import SongDetailsSheet from "@/components/SongDetailsSheet";
import DownloadQueue from "@/components/DownloadQueue";
import Link from "next/link";

interface SearchResult {
  id: string;
  title: string;
  artist: string;
  artists?: string[];
  album?: string;
  duration: string;
  thumbnail: string;
  url: string;
  type: "music" | "video" | "album" | "playlist" | "artist";
  year?: number;
  description?: string;
  videoCount?: number;
  subscriberCount?: string;
  isExplicit?: boolean;
}

export default function Library() {
  const { savedSongs, setSavedSongs, likedSongs, setLikedSongs } =
    useAppContext();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    if (typeof window !== "undefined") {
      const storedSongs = localStorage.getItem("savedSongs");
      if (storedSongs) {
        setSavedSongs(JSON.parse(storedSongs));
      }
    }
  }, [setSavedSongs]);

  const convertToSearchResult = (song: any): SearchResult => {
    return {
      id: song.id || "",
      title: song.title || song.name || "",
      artist: song.artist || song.artists?.primary?.[0]?.name || "",
      artists: song.artists?.primary?.map((a: any) => a.name) || song.artists,
      album: song.album?.name || song.album || "",
      duration: song.duration || "0:00",
      thumbnail: song.thumbnail || song.image?.[0]?.url || song.image || "",
      url: song.url || song.downloadUrl?.[0]?.url || "",
      type: song.type || "music",
      year: song.year,
      description: song.description,
      videoCount: song.videoCount,
      subscriberCount: song.subscriberCount,
      isExplicit: song.isExplicit,
    };
  };

  const needsConversion = (item: any): boolean => {
    return "name" in item && !("title" in item);
  };

  const normalizeToSearchResults = (items: any[]): SearchResult[] => {
    return items.map((item) => {
      if (needsConversion(item)) {
        return convertToSearchResult(item);
      }
      return item as SearchResult;
    });
  };

  const modifyThumbnailUrl = (thumbnail: string | undefined): string | null => {
    if (!thumbnail) return null;
    if (thumbnail.includes("ytimg.com")) {
      return thumbnail.replace(
        /\/sddefault\.jpg|\/hqdefault\.jpg|\/mqdefault\.jpg/,
        "/maxresdefault.jpg"
      );
    } else {
      return thumbnail.replace("w120-h120", "w500-h500");
    }
  };

  const getProxiedImageUrl = (thumbnail: string | undefined): string => {
    const url = modifyThumbnailUrl(thumbnail);
    if (!url) return "/placeholder.jpg";
    return `/api/proxy-image?url=${encodeURIComponent(url)}`;
  };

  const normalizedLikedSongs = normalizeToSearchResults(likedSongs);
  const normalizedSavedSongs = normalizeToSearchResults(savedSongs);

  const allSongs: SearchResult[] = [
    ...normalizedLikedSongs,
    ...normalizedSavedSongs,
  ];
  const uniqueSongs: SearchResult[] = allSongs.filter(
    (song, index, self) => index === self.findIndex((s) => s.id === song.id)
  );

  const SongCard = ({ song }: { song: SearchResult }) => (
    <SongDetailsSheet
      key={song.id}
      result={song}
      trigger={
        <Card className="group hover:bg-accent/50 transition-all duration-300 hover:scale-[1.02] cursor-pointer border-0 bg-card/40 backdrop-blur-sm rounded-xl overflow-hidden">
          <CardContent className="p-3">
            <div className="aspect-square mb-3 rounded-lg overflow-hidden bg-muted/50 relative">
              <img
                src={getProxiedImageUrl(song.thumbnail)}
                alt={song.title}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.src = "/placeholder.jpg";
                }}
              />
              <div className="hidden md:flex absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300 items-center justify-center opacity-0 group-hover:opacity-100">
                <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center">
                  <Play
                    className="w-5 h-5 text-primary-foreground ml-0.5"
                    fill="currentColor"
                  />
                </div>
              </div>
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold text-sm leading-tight truncate">
                {song.title}
              </h3>
              <p className="text-xs text-muted-foreground truncate">
                {song.artist}
              </p>
              {song.year && (
                <p className="text-xs text-muted-foreground/70">{song.year}</p>
              )}
            </div>
          </CardContent>
        </Card>
      }
    />
  );

  const EmptyState = ({
    icon: Icon,
    title,
    description,
  }: {
    icon: React.ComponentType<any>;
    title: string;
    description: string;
  }) => (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center mb-6">
        <Icon className="w-10 h-10 text-primary" />
      </div>
      <h3 className="text-xl font-semibold mb-2">{title}</h3>
      <p className="text-muted-foreground text-sm max-w-md px-4">
        {description}
      </p>
      <Link href="/search">
        <Button className="mt-6" size="lg">
          <Search className="w-4 h-4 mr-2" />
          Discover Music
        </Button>
      </Link>
    </div>
  );

  // State to control 'View All' mode
  const [viewAllType, setViewAllType] = useState<"liked" | "downloaded" | null>(null);

  // List view rendering for 'View All'
  const renderListView = (songs: SearchResult[], title: string, Icon: React.ComponentType<any>, onBack: () => void) => (
    <div className="mb-8">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
          <Icon className="w-6 h-6 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-semibold truncate">{title}</h2>
          <Badge variant="secondary" className="text-xs">
            {songs.length} {songs.length === 1 ? "song" : "songs"}
          </Badge>
        </div>
        <Button variant="ghost" size="sm" className="ml-auto" onClick={onBack}>
          Back
        </Button>
      </div>
      <div className="space-y-2">
        {songs.map((song, idx) => (
          <div key={song.id}>
            {/* Use vertical SongCard similar to search page */}
            <SongDetailsSheet
              result={song}
              trigger={
                <div className="flex items-center gap-3 p-4 rounded-xl bg-card/30 hover:bg-card/60 md:hover:bg-accent/50 transition-all duration-200 cursor-pointer border border-border/40">
                  <div className="hidden md:flex items-center justify-center w-6 h-6 text-sm text-muted-foreground font-medium">{idx + 1}</div>
                  <div className="relative flex-shrink-0">
                    <img
                      src={getProxiedImageUrl(song.thumbnail)}
                      alt={song.title}
                      className="w-14 h-14 md:w-12 md:h-12 rounded-lg object-cover"
                      onError={e => { (e.target as HTMLImageElement).src = "/placeholder.jpg"; }}
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <h3 className="font-semibold text-base md:text-sm truncate text-foreground">{song.title}</h3>
                    <p className="text-sm md:text-xs text-muted-foreground truncate">{song.artist}</p>
                    {song.album && (
                      <p className="text-xs text-muted-foreground/80 truncate hidden md:block">{song.album}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="text-sm md:text-xs text-muted-foreground font-medium min-w-[3rem] text-right">{song.duration}</span>
                  </div>
                </div>
              }
            />
          </div>
        ))}
      </div>
    </div>
  );

  // Section with horizontal scroll and View All button
  const Section = ({
    title,
    songs,
    icon: Icon,
    emptyTitle,
    emptyDescription,
  }: {
    title: string;
    songs: SearchResult[];
    icon: React.ComponentType<any>;
    emptyTitle: string;
    emptyDescription: string;
  }) => {
    if (songs.length === 0) return null;

    return (
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
            <Icon className="w-6 h-6 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-semibold truncate">{title}</h2>
            <Badge variant="secondary" className="text-xs">
              {songs.length} {songs.length === 1 ? "song" : "songs"}
            </Badge>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="ml-auto"
            onClick={() => setViewAllType(title === "Liked Songs" ? "liked" : "downloaded")}
          >
            View All
          </Button>
        </div>
        <div
          className="flex gap-3 overflow-x-auto pb-2 hide-scrollbar"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {songs.slice(0, 12).map((song, key) => (
            <div className="flex-shrink-0 w-full max-w-[180px]" key={key}>
              <SongCard song={song} />
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Hide scrollbar (can be placed in global css, but for now in file)
  // Add this to your CSS:
  // .hide-scrollbar::-webkit-scrollbar { display: none; }
  // .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }

  if (!isClient) {
    return <div className="min-h-screen" />;
  }

  const hasAnySongs = uniqueSongs.length > 0;

  return (
    <div className="bg-gradient-to-b from-background to-muted/20">
      <div className="container mx-auto px-4 py-6 max-w-7xl">
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center">
              <Music className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Your Library</h1>
              <p className="text-muted-foreground">
                {hasAnySongs
                  ? `${uniqueSongs.length} songs in your collection`
                  : "Start building your music collection"}
              </p>
            </div>
          </div>
        </div>

        {/* Download Queue - Always visible when there are active downloads */}
        <DownloadQueue />

        {!hasAnySongs ? (
          <EmptyState
            icon={Music}
            title="Your library is empty"
            description="Discover and save your favorite songs to build your personal music collection"
          />
        ) : viewAllType === "liked" ? (
          renderListView(normalizedLikedSongs, "Liked Songs", Heart, () => setViewAllType(null))
        ) : viewAllType === "downloaded" ? (
          renderListView(normalizedSavedSongs, "Downloaded Songs", Download, () => setViewAllType(null))
        ) : (
          <div className="space-y-8">
            <Section
              title="Liked Songs"
              songs={normalizedLikedSongs}
              icon={Heart}
              emptyTitle="No liked songs"
              emptyDescription="Heart songs you love to see them here"
            />
            <Section
              title="Downloaded Songs"
              songs={normalizedSavedSongs}
              icon={Download}
              emptyTitle="No downloaded songs"
              emptyDescription="Download songs to listen offline"
            />
          </div>
        )}
      </div>
      <style jsx global>{`
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}