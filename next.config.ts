import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  allowedDevOrigins: [
    'preview-chat-f0032c5d-557b-4093-a408-6e61d8f57eec.space.z.ai',
  ],
};

export default nextConfig;
