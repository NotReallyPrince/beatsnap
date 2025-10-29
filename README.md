# 🎵 BeatSnap

<div align="center">
  <img src="public/android-chrome-512x512.png" alt="BeatSnap Logo" width="120" height="120">
  
  <h3>Your Personal Music Downloader from YouTube Music</h3>
  
  <p>
    <strong>Download songs and videos with complete metadata from YouTube Music</strong>
  </p>
  
  [![Version](https://img.shields.io/badge/version-1.0.2-blue.svg)](https://github.com/NotReallyPrince/beatsnap)
  [![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
  [![Next.js](https://img.shields.io/badge/Next.js-15.2.4-black)](https://nextjs.org/)
  [![React](https://img.shields.io/badge/React-19-blue)](https://reactjs.org/)
</div>

---

## ✨ Features

- 🎵 **Search & Download Songs** - Search and download high-quality songs directly from YouTube Music
- 🎥 **Video Downloads** - Download music videos with complete metadata
- 📝 **Rich Metadata** - Automatically fetches and embeds song information (title, artist, album, artwork, year)
- 💾 **Local Storage** - All your downloads are stored locally in your browser
- ❤️ **Like & Organize** - Like songs and organize your music library
- 🎨 **Beautiful UI** - Modern, responsive design with dark/light theme support
- 📱 **PWA Support** - Install as a Progressive Web App on mobile and desktop
- 🔍 **Smart Search** - Real-time search suggestions powered by YouTube Music
- 📥 **Download Queue** - Manage multiple downloads with progress tracking
- 🎧 **Offline Ready** - Access your downloaded songs without an internet connection
- 🔒 **Privacy First** - No data collection, everything stays on your device

---

## 🚀 Quick Start

### Prerequisites

Before you begin, ensure you have the following installed:
- **Node.js** (v18 or higher) - [Download here](https://nodejs.org/)
- **npm** or **pnpm** - Package manager (pnpm recommended)
- **Git** - [Download here](https://git-scm.com/)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/NotReallyPrince/beatsnap.git
   cd beatsnap
   ```

2. **Install dependencies**
   
   Using npm:
   ```bash
   npm install
   ```
   
   Or using pnpm (recommended):
   ```bash
   pnpm install
   ```

3. **Run the development server**
   ```bash
   npm run dev
   # or
   pnpm dev
   ```

4. **Open your browser**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

---

## 🏗️ Building for Production

### Build the application

```bash
npm run build
# or
pnpm build
```

### Start the production server

```bash
npm start
# or
pnpm start
```

The application will be available at `http://localhost:3000`

---

## 🐳 Self-Hosting with Docker (Optional)

### Using Docker

1. **Create a Dockerfile** (if not exists)
   ```dockerfile
   FROM node:18-alpine AS deps
   WORKDIR /app
   COPY package*.json ./
   RUN npm ci

   FROM node:18-alpine AS builder
   WORKDIR /app
   COPY --from=deps /app/node_modules ./node_modules
   COPY . .
   RUN npm run build

   FROM node:18-alpine AS runner
   WORKDIR /app
   ENV NODE_ENV production
   COPY --from=builder /app/public ./public
   COPY --from=builder /app/.next/standalone ./
   COPY --from=builder /app/.next/static ./.next/static

   EXPOSE 3000
   ENV PORT 3000

   CMD ["node", "server.js"]
   ```

2. **Build and run**
   ```bash
   docker build -t beatsnap .
   docker run -p 3000:3000 beatsnap
   ```

### Using Docker Compose

Create a `docker-compose.yml` file:
```yaml
version: '3.8'
services:
  beatsnap:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    restart: unless-stopped
```

Run with:
```bash
docker-compose up -d
```

---

## 📦 Project Structure

```
beatsnap/
├── src/
│   ├── app/                          # Next.js app directory
│   │   ├── api/                      # API routes
│   │   │   ├── crop-image/           # Image cropping endpoint
│   │   │   ├── download/             # Download handling & progress
│   │   │   ├── po-token/             # PO token management
│   │   │   ├── proxy-audio/          # Audio proxy
│   │   │   ├── proxy-image/          # Image proxy
│   │   │   └── search/               # Search functionality & suggestions
│   │   ├── components/               # Page-specific components
│   │   │   ├── LyricsDisplay.tsx     # Lyrics viewer
│   │   │   ├── LyricsFetcher.tsx     # Lyrics fetcher
│   │   │   ├── SongDownloader.tsx    # Download handler
│   │   │   ├── SwipeCard.tsx         # Swipeable cards
│   │   │   └── VideoCard.tsx         # Video display cards
│   │   ├── context/                  # React contexts
│   │   │   ├── AppContext.tsx        # Global app state
│   │   │   └── DownloadQueueContext.tsx  # Download queue state
│   │   ├── search/                   # Search page
│   │   ├── settings/                 # Settings page & changelog
│   │   ├── song/[id]/                # Individual song page
│   │   ├── globals.css               # Global styles
│   │   ├── layout.tsx                # Root layout
│   │   └── page.tsx                  # Home/Library page
│   ├── components/                   # Shared components
│   │   ├── ui/                       # Shadcn UI components
│   │   ├── AppWrapper.tsx            # App wrapper with contexts
│   │   ├── BottomNav.tsx             # Bottom navigation
│   │   ├── DeviceCheck.tsx           # Device detection
│   │   ├── DownloadQueue.tsx         # Download queue UI
│   │   ├── Header.tsx                # Header component
│   │   ├── PWAInstallPrompt.tsx      # PWA installation prompt
│   │   ├── ServiceWorkerRegistration.tsx  # Service worker setup
│   │   ├── SongDetailsSheet.tsx      # Song details modal
│   │   └── theme-provider.tsx        # Theme provider
│   ├── contexts/                     # Legacy contexts (if needed)
│   │   └── ThemeContext.tsx
│   ├── hooks/                        # Custom React hooks
│   │   ├── use-mobile.tsx            # Mobile detection hook
│   │   └── use-toast.ts              # Toast notifications
│   ├── lib/                          # Utility libraries
│   │   ├── ffmpeg-utils.ts           # FFmpeg utilities
│   │   ├── utils.ts                  # General utilities
│   │   └── youtube-client.ts         # YouTube API client
│   └── public/                       # Static assets
│       ├── ffmpeg/                   # FFmpeg WASM files
│       ├── manifest.json             # PWA manifest
│       └── sw.js                     # Service worker
├── components.json                   # Shadcn UI config
├── next.config.mjs                   # Next.js configuration
├── package.json                      # Dependencies
├── tailwind.config.ts                # Tailwind CSS config
└── tsconfig.json                     # TypeScript config
```

---

## 🛠️ Tech Stack

### Frontend
- **[Next.js 15.2.4](https://nextjs.org/)** - React framework with App Router
- **[React 19](https://react.dev/)** - UI library
- **[TypeScript](https://www.typescriptlang.org/)** - Type-safe JavaScript
- **[Tailwind CSS](https://tailwindcss.com/)** - Utility-first CSS framework
- **[Shadcn UI](https://ui.shadcn.com/)** - Re-usable component library
- **[Framer Motion](https://www.framer.com/motion/)** - Animation library
- **[Lucide Icons](https://lucide.dev/)** - Beautiful icons

### Backend & APIs
- **[Next.js API Routes](https://nextjs.org/docs/api-routes/introduction)** - Backend API endpoints
- **[youtubei.js](https://github.com/LuanRT/YouTube.js)** - YouTube Music API client
- **[FFmpeg.wasm](https://ffmpegwasm.netlify.app/)** - Audio processing in the browser
- **[bgutils-js](https://github.com/pixincreate/bgutils-js)** - Background utilities

### Storage & PWA
- **localStorage** - Client-side data persistence
- **Service Worker** - Offline functionality
- **PWA** - Progressive Web App capabilities

### Development Tools
- **[ESLint](https://eslint.org/)** - Code linting
- **[PostCSS](https://postcss.org/)** - CSS processing
- **[Autoprefixer](https://github.com/postcss/autoprefixer)** - CSS vendor prefixing

---

## 📖 How to Use

### 1. Search for Music
- Navigate to the **Search** page
- Type the song name, artist, or album
- Get real-time search suggestions from YouTube Music
- Browse through songs, videos, albums, and playlists

### 2. Download Songs
- Click on any song to open the details sheet
- Choose download quality (Audio or Video)
- Click the **Download** button
- Track progress in the download queue
- Downloaded songs are automatically saved to your library

### 3. Manage Your Library
- View all your downloaded and liked songs in the **Library** page
- Organize by liked songs or downloaded songs
- Click on any song to view details, download, or play
- Delete songs you no longer want

### 4. Settings & Customization
- Access **Settings** from the navigation menu
- Toggle between **Light** and **Dark** themes
- View **What's New** for recent updates and changes
- Get help and support from the Help Center

### 5. PWA Installation
- Click the install prompt when it appears
- Or use your browser's "Install App" option
- Enjoy BeatSnap as a native app on your device

---

## 🔧 Configuration

### Environment Variables (Optional)

Create a `.env.local` file in the root directory:

```env
# Add any custom environment variables here
NEXT_PUBLIC_APP_NAME=BeatSnap
NEXT_PUBLIC_APP_VERSION=1.0.2
```

### Customization

#### Change App Name & Branding
Edit `src/public/manifest.json`:
```json
{
  "name": "Your App Name",
  "short_name": "YourApp",
  "description": "Your app description"
}
```

#### Modify Theme Colors
Edit `src/app/globals.css` and `tailwind.config.ts` to customize colors and themes.

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. **Fork the repository**
2. **Create a feature branch** (`git checkout -b feature/AmazingFeature`)
3. **Commit your changes** (`git commit -m 'Add some AmazingFeature'`)
4. **Push to the branch** (`git push origin feature/AmazingFeature`)
5. **Open a Pull Request**

### Development Guidelines
- Follow the existing code style and structure
- Write clear commit messages
- Test your changes thoroughly
- Update documentation as needed

---

## 🐛 Bug Reports & Feature Requests

Found a bug or have a feature request? Please open an issue on [GitHub Issues](https://github.com/NotReallyPrince/beatsnap/issues).

---

## 📝 Changelog

### Version 1.0.2 (October 19, 2025)
- ✅ Fixed download issue
- 🔒 Added privacy note in settings
- 📊 Added progress indication in download queue
- 🔍 Fixed search functionality for large devices
- 🐛 Fixed various bugs for smoother experience
- ⚡ Improved overall user experience

### Version 1.0.1 (July 13, 2025)
- 🔍 Added search suggestions dropdown
- 🖼️ Improved YouTube thumbnail fetching logic
- 💾 Fixed download not storing properly
- 🎨 Changed song details sheet layout
- 🛠️ Improved error handling for API requests
- 🐛 Bug fixes and performance improvements

### Version 1.0.0 (June 15, 2025)
- 🎉 Initial release of BeatSnap
- 🔍 Search songs and videos from YouTube Music
- 📥 Download and save songs
- 🎨 Theme switching (Light/Dark/System)
- 🕒 Recent searches

[View full changelog](src/app/settings/changelog-data.ts)

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Credits & Acknowledgments

### Creator
- **[NotReallyPrince](https://github.com/NotReallyPrince)** - Project Creator & Maintainer

### Special Thanks To
- **[YouTube.js (youtubei.js)](https://github.com/LuanRT/YouTube.js)** - For the amazing YouTube Music API client
- **[Vercel](https://vercel.com)** - For Next.js framework and hosting platform
- **[Shadcn](https://ui.shadcn.com/)** - For the beautiful UI components
- **[FFmpeg.wasm](https://ffmpegwasm.netlify.app/)** - For audio processing capabilities
- **[Lucide](https://lucide.dev/)** - For the beautiful icon library
- **[Tailwind CSS](https://tailwindcss.com/)** - For the utility-first CSS framework

### Open Source Libraries
This project is built with and depends on many amazing open-source libraries. Special thanks to all the maintainers and contributors of:
- React, Next.js, TypeScript
- Radix UI, Framer Motion
- All the dependencies listed in `package.json`

---

## 🌟 Support

If you like this project, please consider:
- ⭐ Starring the repository
- 🐛 Reporting bugs
- 💡 Suggesting new features
- 🤝 Contributing to the codebase
- 📢 Sharing with others

---

## 📞 Contact

- **Telegram**: [@notreallyprince](https://t.me/notreallyprince)
- **GitHub**: [NotReallyPrince](https://github.com/NotReallyPrince)

---

## ⚠️ Disclaimer

**BeatSnap** is a personal project created for educational purposes. This application allows users to download content from YouTube Music. Please ensure you have the right to download and use the content in accordance with YouTube's Terms of Service and applicable copyright laws.

**Privacy Note**: We do not collect or store any user data. All downloads and preferences are stored locally in your browser's localStorage. Your privacy is our priority.

---

<div align="center">
  <p>Made with ❤️ by <a href="https://github.com/NotReallyPrince">NotReallyPrince</a></p>
  <p>
    <a href="https://github.com/NotReallyPrince/beatsnap">⭐ Star on GitHub</a> •
    <a href="https://github.com/NotReallyPrince/beatsnap/issues">🐛 Report Bug</a> •
    <a href="https://github.com/NotReallyPrince/beatsnap/issues">💡 Request Feature</a>
  </p>
</div>
