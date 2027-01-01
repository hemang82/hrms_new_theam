import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: false,
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    optimizePackageImports: ['antd', 'react-icons', 'primereact', 'dayjs'],
  },
  onDemandEntries: {
    maxInactiveAge: 60 * 1000,
    pagesBufferLength: 3,
  },
  images: {
    unoptimized: true,
    disableStaticImages: true,
  },
  async redirects() {
    return [
      {
        source: '/favicon.ico',
        destination: '/dist/images/logos/hrms_icon.png',
        permanent: true,
      },
    ];
  },
  env: {
    APP_NAME: process.env.APP_NAME ?? '',
    PUBLIC_URL: process.env.PUBLIC_URL ?? '',
    REACT_CONTENT_TYPE: process.env.REACT_CONTENT_TYPE ?? 'Application/json',
    REACT_APP_API_KEY: process.env.REACT_APP_API_KEY ?? '',
    REACT_APP_LOCAL_API_BASE_URL: process.env.REACT_APP_LOCAL_API_BASE_URL ?? '',
    REACT_APP_LIVE_API_BASE_URL: process.env.REACT_APP_LIVE_API_BASE_URL ?? '',
    REACT_APP_RAZORPAY_KEY: process.env.REACT_APP_RAZORPAY_KEY ?? '',
    REACT_APP_KEY: process.env.REACT_APP_KEY ?? '',
    REACT_APP_IV: process.env.REACT_APP_IV ?? '',
    REACT_APP_AWS_STORAGE_BUCKET_NAME: process.env.REACT_APP_AWS_STORAGE_BUCKET_NAME ?? '',
    REACT_APP_AWS_ACCESS_KEY_ID: process.env.REACT_APP_AWS_ACCESS_KEY_ID ?? '',
    REACT_APP_AWS_SECRET_ACCESS_KEY: process.env.REACT_APP_AWS_SECRET_ACCESS_KEY ?? '',
    REACT_APP_AWS_S3_REGION_NAME: process.env.REACT_APP_AWS_S3_REGION_NAME ?? '',
  },
  webpack: (config, { isServer }) => {
    config.module.rules.push({
      test: /\.(png|jpe?g|gif|webp|svg|ico)$/i,
      type: 'asset/resource',
      generator: {
        filename: 'static/media/[name].[hash:8][ext]',
      },
    });

    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        child_process: false,
      };
    }

    return config;
  },
};

export default nextConfig;
