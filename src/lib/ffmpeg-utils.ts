import { FFmpeg } from "@ffmpeg/ffmpeg"
import { fetchFile, toBlobURL } from "@ffmpeg/util"
import { toast } from "sonner"

// Simple timeout promise helper
const withTimeout = <T>(promise: Promise<T>, timeoutMs: number): Promise<T> => {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => 
      setTimeout(() => reject(new Error(`Operation timed out after ${timeoutMs}ms`)), timeoutMs)
    )
  ])
}

// Function to create and initialize a new FFmpeg instance
const createFFmpegInstance = async () => {
  const ffmpeg = new FFmpeg()

  // Define URLs
  const baseURL = window.location.origin
  const localCoreURL = `${baseURL}/ffmpeg/ffmpeg-core.js`
  const localWasmURL = `${baseURL}/ffmpeg/ffmpeg-core.wasm`
  const cdnCoreURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.js"
  const cdnWasmURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.wasm"

  // Try local files first
  try {
    console.log("Trying local FFmpeg files...")
    const localCoreCheck = await withTimeout(fetch(localCoreURL, { method: 'HEAD' }), 5000)
    const localWasmCheck = await withTimeout(fetch(localWasmURL, { method: 'HEAD' }), 5000)
    
    if (localCoreCheck.ok && localWasmCheck.ok) {
      console.log("Local files found, loading FFmpeg...")
      await withTimeout(ffmpeg.load({
        coreURL: await toBlobURL(localCoreURL, "text/javascript"),
        wasmURL: await toBlobURL(localWasmURL, "application/wasm"),
      }), 30000) // 30 second timeout for loading
      console.log("Local FFmpeg loaded successfully")
      return ffmpeg
    }
  } catch (localError) {
    console.warn("Local loading failed:", localError)
  }

  // Try CDN as fallback
  try {
    console.log("Trying CDN FFmpeg files...")
    await withTimeout(ffmpeg.load({
      coreURL: await toBlobURL(cdnCoreURL, "text/javascript"),
      wasmURL: await toBlobURL(cdnWasmURL, "application/wasm"),
    }), 30000) // 30 second timeout for loading
    console.log("CDN FFmpeg loaded successfully")
    return ffmpeg
  } catch (cdnError) {
    console.error("CDN loading failed:", cdnError)
    throw new Error(`Failed to load FFmpeg from both local and CDN sources: ${cdnError instanceof Error ? cdnError.message : String(cdnError)}`)
  }
}

// Main function to generate audio with metadata
export const generateAudioWithMetadata = async ({
  audioUrl,
  imageUrl,
  songName,
  artist,
  album,
  year,
  format = "flac", // Default to FLAC
  lyrics,
}: {
  audioUrl: string;
  imageUrl: string;
  songName: string;
  artist: string;
  album: string;
  year: string;
  format?: string; // Accept any audio format string
  lyrics?: { syncedLyrics?: string; plainLyrics?: string; hasLyrics: boolean };
}) => {
  let ffmpeg = null
  
  // Store lyrics content for metadata embedding
  let lyricsContent = ""
  if (lyrics && lyrics.hasLyrics) {
    lyricsContent = lyrics.syncedLyrics || lyrics.plainLyrics || ""
  }

  try {
    // Remove "Initializing FFmpeg..." toast

    // Create a new isolated FFmpeg instance with timeout
    try {
      ffmpeg = await withTimeout(createFFmpegInstance(), 60000) // 1 minute timeout
      // Remove FFmpeg loaded success toast
    } catch (loadError) {
      console.error("FFmpeg loading error:", loadError)
      toast.error("Failed to load FFmpeg. This may be due to browser restrictions or network issues.")
      throw loadError
    }

    // Fetch the audio and image files with timeout using proxy routes
    // Remove "Fetching audio and image files..." toast
    try {
      // Use proxy routes to avoid CORS issues
      const proxyAudioUrl = `/api/proxy-audio?url=${encodeURIComponent(audioUrl)}`
      const proxyImageUrl = `/api/proxy-image?url=${encodeURIComponent(imageUrl.replace("w120-h120", "w500-h500"))}`

      const [audioBuffer, imageBuffer] = await Promise.all([
        withTimeout(fetchFile(proxyAudioUrl), 60000), // 1 minute timeout for each file
        withTimeout(fetchFile(proxyImageUrl), 60000),
      ])

      // Verify the buffers are valid
      if (!audioBuffer || audioBuffer.byteLength === 0) {
        throw new Error("Failed to fetch audio file or file is empty")
      }
      if (!imageBuffer || imageBuffer.byteLength === 0) {
        throw new Error("Failed to fetch image file or file is empty")
      }

      // Write files to the isolated FFmpeg's virtual file system
      await ffmpeg.writeFile("input.mp3", audioBuffer)
      await ffmpeg.writeFile("cover.jpg", imageBuffer)
      
      // Remove "Files prepared for processing" toast
    } catch (fetchError) {
      console.error("File fetch error:", fetchError)
      toast.error("Failed to fetch audio or image files. Please check your internet connection.")
      throw fetchError
    }

    // Set output filename and MIME type based on format (MP3 and FLAC only)
    let outputFilename = "output.mp3"
    let mimeType = "audio/mpeg"
    
    // Define format-specific settings for MP3 and FLAC only
    switch (format) {
      case "flac":
        outputFilename = "output.flac"
        mimeType = "audio/flac"
        break
      case "mp3":
      default:
        // Default to mp3 for any unsupported format
        outputFilename = "output.mp3"
        mimeType = "audio/mpeg"
        format = "mp3" // Ensure format is set to mp3
        break
    }

    // Check if we have lyrics content for metadata
    const hasLyrics = lyricsContent.length > 0

    // Prepare FFmpeg command based on format (simplified - no subtitle streams)
    const ffmpegCommand = [
      "-i",
      "input.mp3", // Input audio
      "-i",
      "cover.jpg", // Cover image
      "-map",
      "0:0", // Map audio stream
      "-map",
      "1:0", // Map cover image
      "-metadata",
      `title=${songName}`,
      "-metadata",
      `artist=${artist}`,
      "-metadata",
      `album=${album}`,
      "-metadata",
      `date=${year}`,
      "-disposition:v",
      "attached_pic", // Set image as cover art
    ]

    // Add lyrics as metadata if available (more compatible than subtitle streams)
    if (hasLyrics) {
      // Clean lyrics content and limit size for metadata
      const cleanLyrics = lyricsContent
        .replace(/\[[\d:.]+\]/g, '') // Remove timestamp markers for plain text metadata
        .trim()
        .substring(0, 1500) // Limit to 1500 chars for better compatibility
      
      if (cleanLyrics) {
        ffmpegCommand.push(
          "-metadata",
          `lyrics=${cleanLyrics}`
        )
      }
    }

    // Add format-specific options - simplified for MP3 and FLAC only
    switch (format) {
      case "flac":
        ffmpegCommand.push(
          "-c:a",
          "flac", // Use FLAC codec
          "-compression_level",
          "8", // High but not maximum FLAC compression for better performance
        )
        break
      case "mp3":
      default:
        // Default to MP3 - most compatible option
        ffmpegCommand.push(
          "-c:a",
          "libmp3lame", // Use MP3 codec
          "-q:a",
          "0", // Highest quality MP3
          "-ar", "44100", // Standard sample rate
        )
        break
    }

    // Add output filename
    ffmpegCommand.push(outputFilename)

    // Execute FFmpeg command with timeout and better error handling
    // Remove converting toast
    try {
      console.log(`Running FFmpeg command for ${format} format:`, ffmpegCommand.join(" "))
      
      // Execute with timeout
      await withTimeout(ffmpeg.exec(ffmpegCommand), 180000) // 3 minute timeout for conversion
      
      // Remove conversion completed toast
    } catch (execError) {
      console.error("FFmpeg execution error:", execError)
      toast.error("Audio conversion failed. Trying fallback method...")
      
      // Fallback to MP3 as the most compatible format if original format failed
      if (format !== "mp3") {
        console.log("Attempting fallback to MP3 format...")
        const fallbackCommand = [
          "-i", "input.mp3",
          "-i", "cover.jpg",
          "-map", "0:0",
          "-map", "1:0", 
          "-metadata", `title=${songName}`,
          "-metadata", `artist=${artist}`,
          "-metadata", `album=${album}`,
          "-metadata", `date=${year}`,
          "-disposition:v", "attached_pic",
          "-c:a", "libmp3lame",
          "-q:a", "0",
          "output.mp3"
        ]
        
        try {
          await ffmpeg.exec(fallbackCommand)
          outputFilename = "output.mp3"
          mimeType = "audio/mpeg"
          format = "mp3" // Override format for filename
          console.log("Fallback to MP3 successful")
          // Remove converted to MP3 success toast
        } catch (fallbackError) {
          console.error("Fallback conversion failed:", fallbackError)
          throw execError // Throw original error if fallback fails too
        }
      } else {
        throw execError
      }
    }

    // Read the output file with extra error checking
    let outputData
    try {
      console.log(`Reading output file: ${outputFilename}`)
      outputData = await ffmpeg.readFile(outputFilename)
      
      // Check if file exists and has content
      if (!outputData) {
        throw new Error(`Output file ${outputFilename} not found`)
      }
      
      const fileSize = (outputData as Uint8Array).byteLength
      console.log(`Output file size: ${fileSize} bytes`)
      
      if (fileSize === 0) {
        throw new Error(`FFmpeg generated an empty ${format} file`)
      }
      
      // Additional validation for specific formats
      if (fileSize < 1000) {
        console.warn(`Generated file is suspiciously small (${fileSize} bytes), this might indicate an issue`)
        // But don't throw an error, let the user decide
      }
      
    } catch (readError) {
      console.error(`Error reading output file ${outputFilename}:`, readError)
      
      // Try to fall back to MP3 if we haven't already
      if (format !== "mp3") {
        console.log("File read failed, attempting MP3 fallback...")
        try {
          const mp3Data = await ffmpeg.readFile("output.mp3")
          if (mp3Data && (mp3Data as Uint8Array).byteLength > 0) {
            console.log("Found valid MP3 fallback file")
            outputData = mp3Data
            outputFilename = "output.mp3"
            mimeType = "audio/mpeg"
            format = "mp3"
            // Remove MP3 format info toast
          } else {
            throw readError
          }
        } catch (mp3Error) {
          console.error("MP3 fallback also failed:", mp3Error)
          toast.error("Failed to read the generated audio file")
          throw readError
        }
      } else {
        toast.error("Failed to read the generated audio file")
        throw readError
      }
    }

    // Create a blob from the output buffer with error handling
    try {
      // Create a safe filename with the correct extension
      const safeFilename = `${songName.replace(/[^a-z0-9\s-]/gi, "_")}_${artist.replace(/[^a-z0-9\s-]/gi, "_")}.${format}`
      
      console.log(`Creating blob for ${safeFilename} with MIME type ${mimeType}`)
      
      // Use a try-catch block for blob creation which can sometimes fail
      const blob = new Blob([outputData as Uint8Array], { type: mimeType })
      
      // Verify the blob has content
      if (blob.size === 0) {
        throw new Error("Generated file blob is empty")
      }
      
      console.log(`Created blob: ${blob.size} bytes, type: ${mimeType}`)

      // Create download link with enhanced compatibility
      const url = URL.createObjectURL(blob)
      
      // Try multiple download methods for better browser compatibility
      try {
        // Method 1: Standard download link
        const link = document.createElement("a")
        link.href = url
        link.download = safeFilename
        link.style.display = "none"
        
        // Add to DOM, click, and remove
        document.body.appendChild(link)
        
        // Force click event
        if (link.click) {
          link.click()
        } else {
          // Fallback for older browsers
          const event = new MouseEvent('click', {
            view: window,
            bubbles: true,
            cancelable: true,
          })
          link.dispatchEvent(event)
        }
        
        // Clean up with a delay to ensure download starts
        setTimeout(() => {
          try {
            if (document.body.contains(link)) {
              document.body.removeChild(link)
            }
            URL.revokeObjectURL(url)
          } catch (cleanupError) {
            console.warn("Error during cleanup:", cleanupError)
          }          }, 1000) // Increased delay to ensure download starts
        
        // Remove download success toast
        console.log(`Download initiated for ${safeFilename}`)
        
      } catch (downloadError) {
        console.error("Error triggering download:", downloadError)
        
        // Method 2: Try using window.open as fallback
        try {
          const newWindow = window.open(url, '_blank')
          if (newWindow) {
            newWindow.location = url
            // Remove file ready success toast
          } else {
            throw new Error("Popup blocked")
          }
        } catch (fallbackError) {
          console.error("Fallback download method also failed:", fallbackError)
          toast.error("Download failed. Your browser may have blocked the download.")
          
          // Method 3: Show manual download link
          // Remove manual download info toast
        }
        
        // Clean up URL after fallback attempts
        setTimeout(() => {
          try {
            URL.revokeObjectURL(url)
          } catch (e) {
            console.warn("Error revoking URL:", e)
          }
        }, 5000)
      }
      
    } catch (outputError) {
      console.error("Error creating downloadable file:", outputError)
      toast.error("Failed to create downloadable file. Try a different format.")
      throw outputError
    }

    return true
  } catch (error) {
    console.error("Error processing audio:", error)
    const errorMessage = error instanceof Error ? error.message : String(error)
    
    // Provide more specific error messages
    if (errorMessage.includes("timed out")) {
      toast.error("Processing timed out. The file may be too large or your connection is slow.")
    } else if (errorMessage.includes("fetch")) {
      toast.error("Failed to download audio or image files. Please check your internet connection.")
    } else if (errorMessage.includes("FFmpeg")) {
      toast.error("Audio processing failed. Your browser may not support this feature.")
    } else {
      toast.error(`Failed to process audio: ${errorMessage}`)
    }
    
    return false
  } finally {
    // Clean up FFmpeg instance
    if (ffmpeg) {
      try {
        ffmpeg.terminate()
      } catch (e) {
        console.warn("Error terminating FFmpeg:", e)
      }
    }
  }
}

