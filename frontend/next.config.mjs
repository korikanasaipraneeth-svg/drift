import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  compress: true,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "gsap", "three", "@react-three/drei"],
    serverComponentsExternalPackages: ["@prisma/client", "mongoose"],
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "@prisma/client": path.resolve(__dirname, "node_modules/@prisma/client"),
      mongoose: path.resolve(__dirname, "node_modules/mongoose"),
    };
    return config;
  },
};

export default nextConfig;
