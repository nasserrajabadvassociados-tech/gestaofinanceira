import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: '/passivos',
        destination: '/',
        permanent: true,
      },
      {
        source: '/novo-passivo',
        destination: '/contas-fixas',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
