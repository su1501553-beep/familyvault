/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: __dirname,

  webpack(config) {
    config.resolve.alias['@'] = require('path').resolve(__dirname, 'src')
    return config
  },

  images: {
    remotePatterns: [],
    unoptimized: true,
  },

  typescript: {
    ignoreBuildErrors: false,
  },

  eslint: {
    ignoreDuringBuilds: true,
  },
}

module.exports = nextConfig
