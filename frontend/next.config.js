/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  output: "standalone", // produces a minimal self-contained build for Docker
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
};
