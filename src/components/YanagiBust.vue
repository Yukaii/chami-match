<script setup lang="ts">
// Prof. Yanagi, Hiyori Studio's color-craft mentor (design/story). A small
// original placeholder bust in AyaMascot's flat style: same viewBox, ink
// outline and stroke weights. Older, kind, paint-stained sleeves.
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
      fill="#7A6E57"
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

    <!-- Neck -->
    <rect
      x="75"
      y="116"
      width="22"
      height="20"
      rx="8"
      fill="#EED3BB"
      stroke="#3B2D26"
      stroke-width="2.2"
    />

    <!-- Ears -->
    <ellipse
      cx="47"
      cy="90"
      rx="6"
      ry="8.5"
      fill="#F3D8C2"
      stroke="#3B2D26"
      stroke-width="2.2"
    />
    <ellipse
      cx="125"
      cy="90"
      rx="6"
      ry="8.5"
      fill="#F3D8C2"
      stroke="#3B2D26"
      stroke-width="2.2"
    />

    <!-- Face (a touch longer than Aya's) -->
    <path
      d="M50 78 C50 52 66 42 86 42 C106 42 122 52 122 78 C122 106 106 126 86 126 C66 126 50 106 50 78 Z"
      fill="#F3D8C2"
      stroke="#3B2D26"
      stroke-width="2.6"
    />

    <!-- Silver hair: receding top, fuller at the sides -->
    <path
      d="M50 84 C44 66 48 50 60 44 C66 40 70 44 70 50 C66 56 60 66 56 84 Z"
      fill="#CFCAC2"
      stroke="#3B2D26"
      stroke-width="2.4"
      stroke-linejoin="round"
    />
    <path
      d="M122 84 C128 66 124 50 112 44 C106 40 102 44 102 50 C106 56 112 66 116 84 Z"
      fill="#CFCAC2"
      stroke="#3B2D26"
      stroke-width="2.4"
      stroke-linejoin="round"
    />
    <path
      d="M70 46 Q86 36 102 46"
      fill="none"
      stroke="#B9B3AA"
      stroke-width="3"
      stroke-linecap="round"
    />

    <!-- Soft eyebrows -->
    <path
      d="M60 74 Q67 70 75 73"
      fill="none"
      stroke="#9E978D"
      stroke-width="3.4"
      stroke-linecap="round"
    />
    <path
      d="M97 73 Q105 70 112 74"
      fill="none"
      stroke="#9E978D"
      stroke-width="3.4"
      stroke-linecap="round"
    />

    <!-- Kind, smiling eyes behind round glasses -->
    <path
      d="M61 87 Q67 82 73 87"
      fill="none"
      stroke="#3B2D26"
      stroke-width="2.6"
      stroke-linecap="round"
    />
    <path
      d="M99 87 Q105 82 111 87"
      fill="none"
      stroke="#3B2D26"
      stroke-width="2.6"
      stroke-linecap="round"
    />
    <circle
      cx="67"
      cy="86"
      r="11"
      fill="#FFFFFF"
      fill-opacity="0.18"
      stroke="#3B2D26"
      stroke-width="2"
    />
    <circle
      cx="105"
      cy="86"
      r="11"
      fill="#FFFFFF"
      fill-opacity="0.18"
      stroke="#3B2D26"
      stroke-width="2"
    />
    <path
      d="M78 85 Q86 81 94 85"
      fill="none"
      stroke="#3B2D26"
      stroke-width="2"
    />
    <path
      d="M56 84 L50 82 M116 84 L122 82"
      stroke="#3B2D26"
      stroke-width="2"
      stroke-linecap="round"
    />
    <!-- Laugh lines -->
    <path
      d="M52 92 l-3 2 M120 92 l3 2"
      stroke="#C9A58C"
      stroke-width="1.6"
      stroke-linecap="round"
    />

    <!-- Cheeks -->
    <ellipse cx="62" cy="102" rx="6.5" ry="3.5" fill="#E89E92" opacity="0.35" />
    <ellipse
      cx="110"
      cy="102"
      rx="6.5"
      ry="3.5"
      fill="#E89E92"
      opacity="0.35"
    />

    <!-- Nose -->
    <path
      d="M86 92 Q83 100 87 102"
      fill="none"
      stroke="#B8876A"
      stroke-width="2"
      stroke-linecap="round"
    />

    <!-- Trimmed silver beard and moustache, with a gentle smile -->
    <path
      d="M62 104 C64 120 74 128 86 128 C98 128 108 120 110 104 C104 112 96 114 86 114 C76 114 68 112 62 104 Z"
      fill="#D8D3CB"
      stroke="#3B2D26"
      stroke-width="2.2"
      stroke-linejoin="round"
    />
    <path
      d="M73 107 Q80 103 86 106 Q92 103 99 107 Q92 110 86 108 Q80 110 73 107 Z"
      fill="#C2BCB3"
      stroke="#3B2D26"
      stroke-width="1.8"
      stroke-linejoin="round"
    />
    <path
      d="M80 115 Q86 119 92 115"
      fill="none"
      stroke="#6B3D32"
      stroke-width="2.2"
      stroke-linecap="round"
    />

    <!-- A pencil tucked behind his ear -->
    <g transform="translate(124 70) rotate(28)">
      <rect
        x="-2.6"
        y="-14"
        width="5.2"
        height="24"
        rx="1.2"
        fill="#C99438"
        stroke="#3B2D26"
        stroke-width="1.6"
      />
      <path
        d="M-2.6 10 L0 16 L2.6 10 Z"
        fill="#F3D8C2"
        stroke="#3B2D26"
        stroke-width="1.4"
        stroke-linejoin="round"
      />
    </g>
  </svg>
</template>
