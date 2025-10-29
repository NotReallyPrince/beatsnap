/** @type {import('next').NextConfig} */
const nextConfig = {
  // Add any other Next.js config options here
  async headers() {
    return [
      {
        // This is needed to allow SharedArrayBuffer which is required by FFmpeg
        source: '/(.*)',
        headers: [
          {
            key: 'Cross-Origin-Embedder-Policy',
            value: 'require-corp',
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin',
          },
        ],
      },
    ]
  },
}

export default nextConfig

