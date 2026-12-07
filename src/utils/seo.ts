export const SITE_URL = "https://color.yukai.dev";
export const SITE_NAME = "Chami Match";
export const OG_IMAGE_PATH = "/og.png";
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;

export type SeoPageKey =
  | "home"
  | "standard"
  | "contextual"
  | "relative"
  | "image"
  | "recall"
  | "mixing"
  | "sketchbook"
  | "notFound";

export interface IndexableRouteMeta {
  /** Canonical lowercase path without trailing slash (except "/"). */
  path: string;
  /** Key under `seo.pages.*` in locale JSON files. */
  pageKey: Exclude<SeoPageKey, "notFound">;
  /** Output HTML filename relative to `dist/` (without leading slash). */
  htmlFile: string;
  /** Sitemap priority (0.0 – 1.0). */
  priority: string;
  /** i18n key for the breadcrumb leaf name (undefined for home). */
  breadcrumbKey?: string;
}

export const INDEXABLE_ROUTES: readonly IndexableRouteMeta[] = [
  {
    path: "/",
    pageKey: "home",
    htmlFile: "index.html",
    priority: "1.0",
  },
  {
    path: "/game",
    pageKey: "standard",
    htmlFile: "game.html",
    priority: "0.9",
    breadcrumbKey: "gameModes.standard.name",
  },
  {
    path: "/context-game",
    pageKey: "contextual",
    htmlFile: "context-game.html",
    priority: "0.9",
    breadcrumbKey: "gameModes.contextual.name",
  },
  {
    path: "/relative-game",
    pageKey: "relative",
    htmlFile: "relative-game.html",
    priority: "0.9",
    breadcrumbKey: "gameModes.relative.name",
  },
  {
    path: "/image-game",
    pageKey: "image",
    htmlFile: "image-game.html",
    priority: "0.9",
    breadcrumbKey: "gameModes.image.name",
  },
  {
    path: "/recall-game",
    pageKey: "recall",
    htmlFile: "recall-game.html",
    priority: "0.9",
    breadcrumbKey: "gameModes.recall.name",
  },
  {
    path: "/mix-game",
    pageKey: "mixing",
    htmlFile: "mix-game.html",
    priority: "0.9",
    breadcrumbKey: "gameModes.mixing.name",
  },
  {
    path: "/sketchbook",
    pageKey: "sketchbook",
    htmlFile: "sketchbook.html",
    priority: "0.7",
    breadcrumbKey: "sketchbook.title",
  },
];

const ROUTE_BY_PATH = new Map<string, IndexableRouteMeta>(
  INDEXABLE_ROUTES.map((route) => [route.path, route]),
);

export const OG_LOCALE_MAP: Record<string, string> = {
  en: "en_US",
  "zh-TW": "zh_TW",
  "zh-CN": "zh_CN",
  ja: "ja_JP",
};

/** Normalize a URL pathname (case-insensitive, drop trailing slash except "/"). */
export function normalizeRoutePath(rawPath: string): string {
  const withoutTrailing =
    rawPath.length > 1 ? rawPath.replace(/\/+$/, "") : rawPath;
  return withoutTrailing.toLowerCase() || "/";
}

export function resolveRouteSeoMeta(
  rawPath: string,
): IndexableRouteMeta | null {
  return ROUTE_BY_PATH.get(normalizeRoutePath(rawPath)) ?? null;
}

export function buildCanonicalUrl(path: string, baseUrl = SITE_URL): string {
  const origin = baseUrl.replace(/\/+$/, "");
  return path === "/" ? `${origin}/` : `${origin}${path}`;
}

export interface StructuredDataInput {
  pageKey: SeoPageKey;
  title: string;
  description: string;
  canonicalUrl: string;
  locale: string;
  siteName: string;
  breadcrumbName?: string;
  baseUrl?: string;
}

export function buildStructuredData(
  input: StructuredDataInput,
): Record<string, unknown> | null {
  if (input.pageKey === "notFound") return null;

  const origin = (input.baseUrl ?? SITE_URL).replace(/\/+$/, "");
  const homeUrl = `${origin}/`;
  const imageUrl = `${origin}${OG_IMAGE_PATH}`;

  if (input.pageKey === "home") {
    return {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          "@id": `${homeUrl}#website`,
          url: homeUrl,
          name: SITE_NAME,
          alternateName: "チャミマッチ",
          inLanguage: ["zh-TW", "en", "zh-CN", "ja"],
        },
        {
          "@type": ["VideoGame", "WebApplication"],
          "@id": `${homeUrl}#app`,
          name: SITE_NAME,
          alternateName: "チャミマッチ",
          url: homeUrl,
          description: input.description,
          image: imageUrl,
          applicationCategory: "GameApplication",
          genre: ["Educational", "Puzzle", "Color Perception Training"],
          operatingSystem: "Any",
          browserRequirements: "Requires JavaScript",
          playMode: ["SinglePlayer", "MultiPlayer"],
          inLanguage: ["zh-TW", "en", "zh-CN", "ja"],
          isAccessibleForFree: true,
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
          },
          author: {
            "@type": "Person",
            name: "Yukai",
            url: "https://github.com/Yukaii",
          },
          codeRepository: "https://github.com/Yukaii/chami-match",
        },
      ],
    };
  }

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${input.canonicalUrl}#webpage`,
        url: input.canonicalUrl,
        name: input.title,
        description: input.description,
        inLanguage: input.locale,
        isPartOf: { "@id": `${homeUrl}#website` },
        about: { "@id": `${homeUrl}#app` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: input.siteName,
            item: homeUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: input.breadcrumbName ?? input.title,
            item: input.canonicalUrl,
          },
        ],
      },
    ],
  };
}
