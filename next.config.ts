import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.VERCEL ? ".next" : ".next-coursework",
  // biarkan konfigurasi Anda yang lainnya tetap di bawah ini
};

export default nextConfig;
