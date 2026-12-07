// Make and share the exhibition postcard. The canvas code is imported on
// demand, so nothing here weighs on the startup bundle.
import { ref } from "vue";
import { useI18n } from "vue-i18n";
import { useStoryProgress } from "./useStoryProgress";

export type PostcardStatus = "idle" | "working" | "saved" | "failed";

export function usePostcard() {
  const { t } = useI18n();
  const story = useStoryProgress();
  const status = ref<PostcardStatus>("idle");

  async function makePostcard() {
    if (status.value === "working") return;
    status.value = "working";
    try {
      const { renderPostcard, sharePostcard, siteHost } =
        await import("../utils/postcard");
      const title = t("story.postcard.title");
      const blob = await renderPostcard(story.swatches.value, {
        title,
        body: t("story.postcard.body"),
        gold: t("sketchbook.goldCount", { n: story.goldCount.value }),
        url: siteHost(),
      });
      const result = await sharePostcard(blob, title);
      status.value = result === "downloaded" ? "saved" : "idle";
    } catch (error) {
      console.error("Postcard failed:", error);
      status.value = "failed";
    }
  }

  return { status, makePostcard };
}
