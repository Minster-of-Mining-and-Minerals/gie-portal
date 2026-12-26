import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

/** The site's public address, set when the Docker image is built (NEXT_PUBLIC_BASE). */
const publicUrl = (() => {
  try {
    return process.env.NEXT_PUBLIC_BASE ? new URL(process.env.NEXT_PUBLIC_BASE) : null;
  } catch {
    return null;
  }
})();
const nextConfig: NextConfig = {
  output: 'standalone',
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    // Uploaded images come from the backend: in development on :4000, in Docker from the
    // site's own address (nginx forwards /uploads), e.g. http://10.100.14.6:3003.
    remotePatterns: [
      { protocol: "http", hostname: "localhost", port: "4000", pathname: "/**" },
      ...(publicUrl ? [{ protocol: publicUrl.protocol.replace(":", "") as "http" | "https", hostname: publicUrl.hostname, port: publicUrl.port, pathname: "/**" }] : []),
    ],
  },
  experimental: {
    serverActions: {
      // Sign-in and other forms are accepted only from these addresses.
      allowedOrigins: ["localhost:3000", ...(publicUrl ? [publicUrl.host] : [])],
    },
  },
};

export default withNextIntl(nextConfig);
