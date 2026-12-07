import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute } from "vue-router";
import {
  buildCanonicalUrl,
  buildStructuredData,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_PATH,
  OG_IMAGE_WIDTH,
  OG_LOCALE_MAP,
  resolveRouteSeoMeta,
  SITE_NAME,
  SITE_URL,
  type SeoPageKey,
} from "../utils/seo";

/**
 * Synchronizes document title, meta description, canonical link, Open Graph /
 * Twitter tags, `<html lang>`, and JSON-LD structured data with the active
 * route and locale. Must be called synchronously inside `App.vue` setup.
 */
export function useRouteSeo() {
  const { t, locale } = useI18n();
  const route = useRoute();

  const baseUrl = (import.meta.env.VITE_BASE_URL || SITE_URL).replace(
    /\/+$/,
    "",
  );
  const ogImageUrl = `${baseUrl}${OG_IMAGE_PATH}`;

  const routeMeta = computed(() => resolveRouteSeoMeta(route.path));
  const pageKey = computed<SeoPageKey>(
    () => routeMeta.value?.pageKey ?? "notFound",
  );
  const isNotFound = computed(() => pageKey.value === "notFound");

  const title = computed(() => t(`seo.pages.${pageKey.value}.title`));
  const description = computed(() =>
    t(`seo.pages.${pageKey.value}.description`),
  );
  const ogImageAlt = computed(() => t("seo.ogImageAlt"));
  const ogLocale = computed(() => OG_LOCALE_MAP[locale.value] ?? "zh_TW");

  const canonicalUrl = computed(() =>
    routeMeta.value ? buildCanonicalUrl(routeMeta.value.path, baseUrl) : null,
  );

  const structuredData = computed(() => {
    if (!canonicalUrl.value) return null;
    const breadcrumbName = routeMeta.value?.breadcrumbKey
      ? t(routeMeta.value.breadcrumbKey)
      : undefined;
    return buildStructuredData({
      pageKey: pageKey.value,
      title: title.value,
      description: description.value,
      canonicalUrl: canonicalUrl.value,
      locale: locale.value,
      siteName: t("mainTitle"),
      breadcrumbName,
      baseUrl,
    });
  });

  useHead({
    htmlAttrs: { lang: () => locale.value },
    link: computed(() =>
      canonicalUrl.value
        ? [{ rel: "canonical", href: canonicalUrl.value }]
        : [],
    ),
    script: computed(() =>
      structuredData.value
        ? [
            {
              id: "chami-ld-json",
              type: "application/ld+json",
              textContent: JSON.stringify(structuredData.value),
            },
          ]
        : [],
    ),
  });

  useSeoMeta({
    title: () => title.value,
    description: () => description.value,
    robots: () => (isNotFound.value ? "noindex, nofollow" : "index, follow"),
    ogType: "website",
    ogSiteName: SITE_NAME,
    ogLocale: () => ogLocale.value,
    ogUrl: () => canonicalUrl.value ?? `${baseUrl}${route.path}`,
    ogTitle: () => title.value,
    ogDescription: () => description.value,
    ogImage: ogImageUrl,
    ogImageWidth: OG_IMAGE_WIDTH,
    ogImageHeight: OG_IMAGE_HEIGHT,
    ogImageType: "image/png",
    ogImageAlt: () => ogImageAlt.value,
    twitterCard: "summary_large_image",
    twitterTitle: () => title.value,
    twitterDescription: () => description.value,
    twitterImage: ogImageUrl,
    twitterImageAlt: () => ogImageAlt.value,
  });
}
