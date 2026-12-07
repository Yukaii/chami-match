<script setup lang="ts">
// Yanagi Shiori, Aya's fourth-year senpai at Hiyori Studio (design/story).
// The SVG fallback for her illustrated portrait, in AyaMascot's flat style:
// same viewBox, ink outline and stroke weights. Long blue-black hair in a
// low ponytail, round gold glasses, moss cardigan with paint-stained cuffs.
// Decorative by default (aria-hidden); pass `label` when it carries meaning.
withDefaults(
  defineProps<{
    size?: number | string;
    label?: string;
  }>(),
  { size: 140, label: undefined },
);
</script>

<template>
  <svg
    viewBox="0 0 172 172"
    :width="size"
    :height="size"
    xmlns="http://www.w3.org/2000/svg"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
    focusable="false"
  >
    <!-- Shoulders: oatmeal shirt under a moss cardigan, sleeves rolled -->
    <path
      d="M30 172 C32 144 52 132 86 132 C120 132 140 144 142 172 Z"
      fill="#8A9A72"
      stroke="#3B2D26"
      stroke-width="2.6"
      stroke-linejoin="round"
    />
    <path
      d="M70 132 L86 158 L102 132 Z"
      fill="#EFE7D8"
      stroke="#3B2D26"
      stroke-width="2.2"
      stroke-linejoin="round"
    />
    <path
      d="M70 132 L80 146 L86 158 M102 132 L92 146 L86 158"
      fill="none"
      stroke="#3B2D26"
      stroke-width="2.2"
      stroke-linejoin="round"
    />
    <circle
      cx="86"
      cy="164"
      r="2.4"
      fill="#C99D5B"
      stroke="#3B2D26"
      stroke-width="1.4"
    />
    <!-- Rolled cuffs at the shoulders' edge, with paint stains -->
    <path
      d="M34 158 Q44 150 56 154 L54 172 L32 172 Z"
      fill="#EFE7D8"
      stroke="#3B2D26"
      stroke-width="2.2"
      stroke-linejoin="round"
    />
    <path
      d="M138 158 Q128 150 116 154 L118 172 L140 172 Z"
      fill="#EFE7D8"
      stroke="#3B2D26"
      stroke-width="2.2"
      stroke-linejoin="round"
    />
    <ellipse
      cx="42"
      cy="163"
      rx="4"
      ry="2.4"
      fill="#C77866"
      opacity="0.9"
      transform="rotate(-18 42 163)"
    />
    <ellipse cx="49" cy="167" rx="2.6" ry="1.8" fill="#5C7F9C" opacity="0.9" />
    <ellipse
      cx="128"
      cy="164"
      rx="4.2"
      ry="2.4"
      fill="#D89C56"
      opacity="0.9"
      transform="rotate(14 128 164)"
    />
    <ellipse cx="122" cy="168" rx="2.4" ry="1.6" fill="#6E806A" opacity="0.9" />

    <!-- Long blue-black hair, back layer (behind the face) -->
    <path
      d="M46 80 C42 50 60 36 86 36 C112 36 130 50 126 80 L130 128 C120 132 110 130 104 126 L68 126 C62 130 52 132 42 128 Z"
      fill="#2C3346"
      stroke="#3B2D26"
      stroke-width="2.4"
      stroke-linejoin="round"
    />

    <!-- Neck -->
    <rect
      x="77"
      y="114"
      width="18"
      height="22"
      rx="7"
      fill="#EED3BB"
      stroke="#3B2D26"
      stroke-width="2.2"
    />

    <!-- Face (slimmer than Aya's) -->
    <path
      d="M54 78 C54 54 68 44 86 44 C104 44 118 54 118 78 C118 104 104 122 86 122 C68 122 54 104 54 78 Z"
      fill="#F6DFCC"
      stroke="#3B2D26"
      stroke-width="2.6"
    />

    <!-- Straight bangs and long side locks -->
    <path
      d="M52 82 C50 56 64 40 86 40 C108 40 122 56 120 82 C116 70 112 62 106 58 C104 66 98 70 92 70 C94 64 92 60 90 58 C84 66 74 70 64 70 C66 64 66 60 66 58 C60 64 56 72 52 82 Z"
      fill="#2C3346"
      stroke="#3B2D26"
      stroke-width="2.4"
      stroke-linejoin="round"
    />
    <path
      d="M54 74 C52 92 54 108 50 122 C56 118 58 104 58 90 Z"
      fill="#2C3346"
      stroke="#3B2D26"
      stroke-width="2"
      stroke-linejoin="round"
    />
    <!-- Low ponytail falling over her shoulder -->
    <path
      d="M116 96 C126 112 124 136 114 160 C122 156 132 138 130 116 C128 104 122 98 116 96 Z"
      fill="#2C3346"
      stroke="#3B2D26"
      stroke-width="2.2"
      stroke-linejoin="round"
    />
    <path
      d="M64 48 Q86 40 108 48"
      fill="none"
      stroke="#6A7A9E"
      stroke-width="2.4"
      stroke-linecap="round"
      opacity="0.7"
    />

    <!-- Thin, calm brows -->
    <path
      d="M62 76 Q68 73 75 75"
      fill="none"
      stroke="#2C3346"
      stroke-width="2.2"
      stroke-linecap="round"
    />
    <path
      d="M97 75 Q104 73 110 76"
      fill="none"
      stroke="#2C3346"
      stroke-width="2.2"
      stroke-linecap="round"
    />

    <!-- Calm, half-lidded eyes behind round gold glasses -->
    <ellipse cx="68" cy="88" rx="4" ry="4.6" fill="#6E6488" />
    <ellipse cx="104" cy="88" rx="4" ry="4.6" fill="#6E6488" />
    <circle cx="69.4" cy="86.4" r="1.3" fill="#FFFFFF" />
    <circle cx="105.4" cy="86.4" r="1.3" fill="#FFFFFF" />
    <path
      d="M61 85 Q68 81 75 85 M97 85 Q104 81 111 85"
      fill="none"
      stroke="#3B2D26"
      stroke-width="2.6"
      stroke-linecap="round"
    />
    <circle
      cx="68"
      cy="87"
      r="10.5"
      fill="#FFFFFF"
      fill-opacity="0.16"
      stroke="#B88A3E"
      stroke-width="1.8"
    />
    <circle
      cx="104"
      cy="87"
      r="10.5"
      fill="#FFFFFF"
      fill-opacity="0.16"
      stroke="#B88A3E"
      stroke-width="1.8"
    />
    <path
      d="M78.5 86 Q86 82 93.5 86"
      fill="none"
      stroke="#B88A3E"
      stroke-width="1.8"
    />

    <!-- Cheeks -->
    <ellipse cx="64" cy="100" rx="5.5" ry="3" fill="#E89E92" opacity="0.35" />
    <ellipse cx="108" cy="100" rx="5.5" ry="3" fill="#E89E92" opacity="0.35" />

    <!-- Nose and a faint, knowing half-smile -->
    <path
      d="M86 94 Q84 99 87 100"
      fill="none"
      stroke="#C99A80"
      stroke-width="1.8"
      stroke-linecap="round"
    />
    <path
      d="M80 108 Q87 111 93 107"
      fill="none"
      stroke="#6B3D32"
      stroke-width="2.2"
      stroke-linecap="round"
    />
  </svg>
</template>
