/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverComponentsExternalPackages: ["pdf-parse", "mammoth"],
  },
  async redirects() {
    return [
      {
        source: "/interviews",
        destination: "/entretiens",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
