# Aya Lin image-generation pilot

I used Codex’s built-in OpenAI image generation tool (`image_gen.imagegen`). The tool does not expose the underlying model name or version. It supports transparent PNG generation and editing with a local reference image. I used the original neutral PNG as the reference for both expression edits.

| File | Attempts | Method |
| --- | --- | --- |
| `aya-neutral.png` | 1 | Text-to-image |
| `aya-happy.png` | 1 | Reference edit from neutral |
| `aya-surprised.png` | 1 | Reference edit from neutral |

All three outputs are 1500 × 1500 PNGs with alpha. I centered each 1254 × 1254 source on the same larger transparent canvas to give the beret and face room inside a circular crop.

## Visual assessment

The portraits read as the same Aya. The face shape, head angle, chestnut bob, bangs, beret and pin, cream–ochre–slate-teal clip, and left-cheek dab stay closely aligned. The cream knit, brass buckles, apron pocket and its paint smudges also hold across the set. The hand and prop change as intended in happy, and the surprised edit keeps the neutral brush pose.

The apron reads warmer and browner than the specified `#6E806A` sage. The paper grain is more pronounced than the brief calls for, and the reference edits subtly redraw surfaces such as the beret’s weave. A faint colored fringe is visible along parts of the transparent silhouette at full size, especially around flyaway hairs and narrow gaps. The grips read clearly, with no apparent extra fingers. I see no garbled text, lettering, or watermark. The star stamp is legible, and the sweat drop reads separately from the paint dab.

## Exact prompts

### Neutral

> Create ONE square 1024×1024 transparent PNG portrait cutout for a game UI. Aya Lin is an original warm, earnest 20-year-old Taiwanese/Japanese fine-arts student. Chest-up front three-quarter view, turned slightly toward viewer-left, looking at the viewer with a calm gentle smile. Center the bust with generous transparent margin, keep the entire hat and face inside the central circular safe area. Finish the lower silhouette with a tidy curved bust crop. No backdrop, shadow, border, text or watermark. Aya has a warm chestnut short bob (#5C4338), soft parted bangs, a tilted oatmeal-linen painter’s beret (#DBD0BE) with darker linen band (#9F8C74) and ONE tiny brass studio pin (#C99D5B). On the viewer-right temple, ONE brass hair clip with exactly three miniature square chips in order cream (#FAF6EE), ochre (#D9A043), slate-teal (#5C9391). Amber-hazel eyes (#7E5533), gently rosy cheeks, and ONE tiny slate-blue gouache dab (#5C7F9C) on her anatomical left cheek, shown on viewer-right. Cream ribbed turtleneck (#F6F0E5) under a worn olive-sage canvas apron (#6E806A) with two small brass buckles and subtle ochre and terracotta paint smudges near the pocket. At viewer-left one anatomically natural hand gently holds a slender wooden round paintbrush close to her collar, bristles up and away from the face. Refined cel-shaded storybook anime, warm espresso-brown ink linework (#3B2D26), subtle soft gouache and watercolor paper grain within the silhouette, cozy afternoon studio light, expressive adult face and carefully drawn folds. Entirely original, no existing franchise or character resemblance.

### Happy

> Edit the attached transparent portrait of Aya Lin for the happy expression in the same game portrait set. Use the reference as the actual base art. Keep the square canvas, transparent background, centered chest-up silhouette, head angle and position, facial proportions, hair silhouette and strands, beret and pin, brass hair clip and its three cream–ochre–slate-teal chips, slate-blue dab on viewer-right cheek, turtleneck, olive-sage apron, brass buckles, pocket paint smudges, lighting, colors, paper grain and brown linework as close to the source pixels as possible. Change only her expression and the hand prop. Give her two joyful closed crescent eyes shaped like smiling upturned arches, naturally drawn eyelids without literal glyphs, and a small delighted smile. Replace the wooden paintbrush at viewer-left with one small matte gouache swatch card held up near her collar. The swatch has a single clean metallic gold five-point star stamp centered on its face, without letters, digits or marks. The visible hand comfortably pinches the card near its lower corner, with anatomically correct fingers and natural occlusion, and stays near the original arm position. Keep the portrait visibly the same person and frame. Output one square PNG with real transparent alpha, no background, no extra elements, no text, no watermark.

### Surprised

> Edit the attached transparent portrait of Aya Lin for the surprised expression in the same game portrait set. Use the reference as the actual base art and edit only expression details. Keep the same square transparent canvas, chest-up crop, centered silhouette, face shape and position, head and eye angle, hair and individual bangs, oatmeal beret with brass pin, brass clip with exactly three cream–ochre–slate-teal swatch chips, slate-blue paint dab on viewer-right cheek, cream turtleneck, olive-sage apron with two brass buckles and paint marks, and identical paintbrush pose and hand. Keep the original soft paper grain, ink, palette and cozy light. Open both amber-hazel eyes a little wider with slightly raised eyebrows and a tiny parted mouth, a gentle startled reaction. Add one tiny stylized pale blue sweat drop on the viewer-left upper cheek near the temple, inside the silhouette and clearly separate from the slate-blue paint dab on the opposite cheek. No other symbols, glyphs, lettering, watermark, background or ornament. Output one square PNG with real transparent alpha.
