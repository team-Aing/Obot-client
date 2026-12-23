import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// 로그인하지 않아도 열리는 화면만 넣는다
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/terms", "/privacy"].map((path) => ({ url: `${SITE_URL}${path}` }));
}
