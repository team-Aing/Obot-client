import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Docker 이미지는 .next/standalone 만 담는다 (Dockerfile)
  output: "standalone",
  cacheComponents: true,
  // 봇을 먼저 만들도록 데이터 만들기 단계가 봇 만들기 안으로 들어갔다 (/rags/new/* → /bots/new/*)
  // GitHub App 설치를 마치고 돌아오는 레포 선택 화면은 쿼리(?setup_action=)를 그대로 넘긴다
  redirects() {
    return [
      { source: "/rags/new/repo", destination: "/bots/new/repo", permanent: false },
      { source: "/rags/new/:path*", destination: "/bots/new/input", permanent: false },
    ];
  },
  poweredByHeader: false,
  headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // 다른 사이트가 이 화면을 iframe 으로 감싸 클릭을 가로채지 못하게 한다
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
