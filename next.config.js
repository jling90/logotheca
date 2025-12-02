/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,

  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },

  experimental: {
    typedRoutes: true,
  },

  // Ensure we're using the standalone output for optimal deployment
  output: 'standalone',
};

export default nextConfig;
