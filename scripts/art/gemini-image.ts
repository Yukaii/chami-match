#!/usr/bin/env bun
// Generates one image with the Gemini image API, optionally from reference
// images (character sheets, the previous version of a portrait, a style
// reference). Used to produce the story art masters in design/art/.
//
//   GEMINI_API_KEY_FILE=~/path/to/key bun scripts/art/gemini-image.ts \
//     --prompt-file design/art/prompts-api/anime/aya-neutral.txt \
//     --ref design/art/aya/aya-neutral.webp --aspect 1:1 --out /tmp/a.png
//
// The key is read from GEMINI_API_KEY or the file named by
// GEMINI_API_KEY_FILE and sent only as a header, never on the command line.
import { readFileSync, writeFileSync } from "node:fs";
import { extname } from "node:path";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    prompt: { type: "string" },
    "prompt-file": { type: "string" },
    ref: { type: "string", multiple: true, default: [] },
    aspect: { type: "string", default: "1:1" },
    size: { type: "string", default: "2K" },
    model: { type: "string", default: "gemini-3-pro-image" },
    out: { type: "string" },
  },
});

const key =
  process.env.GEMINI_API_KEY?.trim() ||
  (process.env.GEMINI_API_KEY_FILE
    ? readFileSync(process.env.GEMINI_API_KEY_FILE, "utf8").trim()
    : "");
const prompt =
  values.prompt ??
  (values["prompt-file"] ? readFileSync(values["prompt-file"], "utf8") : "");
if (!key || !prompt || !values.out) {
  console.error(
    "Need GEMINI_API_KEY(_FILE), --prompt or --prompt-file, and --out",
  );
  process.exit(2);
}

const mime: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};
const parts: unknown[] = values.ref.map((path) => ({
  inline_data: {
    mime_type: mime[extname(path).toLowerCase()] ?? "image/png",
    data: readFileSync(path).toString("base64"),
  },
}));
parts.push({ text: prompt });

const res = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/${values.model}:generateContent`,
  {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ role: "user", parts }],
      generationConfig: {
        responseModalities: ["IMAGE"],
        imageConfig: { aspectRatio: values.aspect, imageSize: values.size },
      },
    }),
  },
);

type Part = { inlineData?: { mimeType: string; data: string }; text?: string };
const body = (await res.json()) as {
  candidates?: { content?: { parts?: Part[] }; finishReason?: string }[];
  error?: { code: number; message: string };
};
if (!res.ok || body.error) {
  console.error(`HTTP ${res.status}: ${body.error?.message ?? "unknown"}`);
  process.exit(1);
}
const candidate = body.candidates?.[0];
const image = candidate?.content?.parts?.find((p) => p.inlineData)?.inlineData;
if (!image) {
  const text = candidate?.content?.parts?.find((p) => p.text)?.text;
  console.error(
    `No image (finishReason ${candidate?.finishReason}): ${text ?? ""}`,
  );
  process.exit(1);
}
writeFileSync(values.out, Buffer.from(image.data, "base64"));
console.log(`${values.out} (${image.mimeType})`);
