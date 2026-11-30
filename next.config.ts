import type { NextConfig } from "next";

/**
 * Hostinger reports many CPUs but a small process limit. Next.js otherwise
 * forks one static-generation worker per CPU, and the deploy dies with
 * `spawn node EAGAIN`. MySQL means this is the production build.
 */
function productionBuildCpus(): number | undefined {
  const fromEnv = Number(process.env.NEXT_BUILD_CPUS);
  if (Number.isFinite(fromEnv) && fromEnv >= 1) return Math.floor(fromEnv);
  const url = process.env.DATABASE_URL ?? "";
  if (url.startsWith("mysql:") || url.startsWith("mysqls:")) return 1;
  return undefined;
}

const buildCpus = productionBuildCpus();

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/client", "prisma", "mysql2", "bcryptjs"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
    ...(buildCpus ? { cpus: buildCpus } : {}),
  },
};

export default nextConfig;
