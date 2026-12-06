<script setup lang="ts">
// Aya Lin, the studio partner. Ported from the inline-SVG renderer in
// design/explorations/a-paint-studio/index.html. Decorative by default
// (aria-hidden); pass `label` when the image itself carries meaning.
export type AyaExpression = "neutral" | "happy" | "surprised" | "thinking";

withDefaults(
  defineProps<{
    expression?: AyaExpression;
    size?: number | string;
    label?: string;
  }>(),
  { expression: "neutral", size: 140, label: undefined },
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
    <!-- Back chestnut bob -->
    <path
      d="M40 76 C34 102 36 128 48 138 L124 138 C136 128 138 102 132 76 C128 44 110 34 86 34 C62 34 44 44 40 76 Z"
      fill="#5C4338"
      stroke="#3B2D26"
      stroke-width="2.6"
      stroke-linejoin="round"
    />
    <path
      d="M44 108 Q50 130 62 135 L110 135 Q122 130 128 108 Z"
      fill="#463128"
      opacity="0.55"
    />

    <!-- Neck & cream turtleneck -->
    <rect
      x="76"
      y="120"
      width="20"
      height="18"
      rx="7"
      fill="#F7DFC9"
      stroke="#3B2D26"
      stroke-width="2.2"
    />
    <path
      d="M46 168 C48 142 62 133 86 133 C110 133 124 142 126 168 Z"
      fill="#F6F0E5"
      stroke="#3B2D26"
      stroke-width="2.6"
    />
    <rect
      x="72"
      y="128"
      width="28"
      height="11"
      rx="4"
      fill="#EFE7D8"
      stroke="#3B2D26"
      stroke-width="2.2"
    />

    <!-- Olive-sage apron, straps, brass rings, pocket, smudges -->
    <path
      d="M58 168 L62 142 L110 142 L114 168 Z"
      fill="#6E806A"
      stroke="#3B2D26"
      stroke-width="2.4"
      stroke-linejoin="round"
    />
    <path
      d="M64 134 L66 144 M108 134 L106 144"
      stroke="#51614E"
      stroke-width="5.5"
      stroke-linecap="round"
    />
    <circle
      cx="66"
      cy="144"
      r="3"
      fill="#C99D5B"
      stroke="#3B2D26"
      stroke-width="1.5"
    />
    <circle
      cx="106"
      cy="144"
      r="3"
      fill="#C99D5B"
      stroke="#3B2D26"
      stroke-width="1.5"
    />
    <path
      d="M72 155 H100 V168 H72 Z"
      fill="#60715C"
      stroke="#3B2D26"
      stroke-width="1.8"
    />
    <ellipse
      cx="66"
      cy="158"
      rx="4.5"
      ry="2.5"
      fill="#D89C56"
      opacity="0.88"
      transform="rotate(-14 66 158)"
    />
    <ellipse
      cx="105"
      cy="161"
      rx="3.8"
      ry="2.2"
      fill="#C77866"
      opacity="0.85"
      transform="rotate(12 105 161)"
    />

    <!-- Ears -->
    <ellipse
      cx="46"
      cy="94"
      rx="6"
      ry="8"
      fill="#FBE5D3"
      stroke="#3B2D26"
      stroke-width="2.2"
    />
    <ellipse
      cx="126"
      cy="94"
      rx="6"
      ry="8"
      fill="#FBE5D3"
      stroke="#3B2D26"
      stroke-width="2.2"
    />

    <!-- Face -->
    <path
      d="M48 80 C48 54 65 44 86 44 C107 44 124 54 124 80 C124 106 108 124 86 124 C64 124 48 106 48 80 Z"
      fill="#FBE5D3"
      stroke="#3B2D26"
      stroke-width="2.6"
    />

    <!-- Blush + slate-blue gouache dab on her left cheek -->
    <ellipse cx="59" cy="102" rx="7.5" ry="4" fill="#E89E92" opacity="0.45" />
    <ellipse cx="113" cy="102" rx="7.5" ry="4" fill="#E89E92" opacity="0.45" />
    <path
      d="M111 107 Q115 104 118 107 Q115 110 111 107 Z"
      fill="#5C7F9C"
      opacity="0.9"
    />

    <!-- ===== Expression: neutral ===== -->
    <g v-if="expression === 'neutral'">
      <path
        d="M58 76 Q66 72 74 75"
        fill="none"
        stroke="#4A352C"
        stroke-width="2.4"
        stroke-linecap="round"
      />
      <path
        d="M98 75 Q106 72 114 76"
        fill="none"
        stroke="#4A352C"
        stroke-width="2.4"
        stroke-linecap="round"
      />
      <g>
        <ellipse
          cx="67"
          cy="91"
          rx="7.5"
          ry="9.5"
          fill="#FFFFFF"
          stroke="#3B2D26"
          stroke-width="1.8"
        />
        <ellipse cx="67.5" cy="92" rx="5.6" ry="7.4" fill="#7E5533" />
        <ellipse cx="67.5" cy="92.5" rx="3.1" ry="4.1" fill="#3B2518" />
        <circle cx="64.8" cy="88.5" r="2.2" fill="#FFFFFF" />
        <circle cx="70" cy="95.2" r="1.1" fill="#F8E7CE" />
        <path
          d="M58 88 Q67 80 76 87"
          fill="none"
          stroke="#3B2D26"
          stroke-width="2.8"
          stroke-linecap="round"
        />
      </g>
      <g>
        <ellipse
          cx="105"
          cy="91"
          rx="7.5"
          ry="9.5"
          fill="#FFFFFF"
          stroke="#3B2D26"
          stroke-width="1.8"
        />
        <ellipse cx="104.5" cy="92" rx="5.6" ry="7.4" fill="#7E5533" />
        <ellipse cx="104.5" cy="92.5" rx="3.1" ry="4.1" fill="#3B2518" />
        <circle cx="102" cy="88.5" r="2.2" fill="#FFFFFF" />
        <circle cx="107" cy="95.2" r="1.1" fill="#F8E7CE" />
        <path
          d="M96 87 Q105 80 114 88"
          fill="none"
          stroke="#3B2D26"
          stroke-width="2.8"
          stroke-linecap="round"
        />
      </g>
      <path
        d="M80 109 Q86 114.5 92 109"
        fill="none"
        stroke="#6B3D32"
        stroke-width="2.4"
        stroke-linecap="round"
      />
    </g>

    <!-- ===== Expression: happy ===== -->
    <g v-else-if="expression === 'happy'">
      <path
        d="M57 73 Q66 67 75 73"
        fill="none"
        stroke="#4A352C"
        stroke-width="2.4"
        stroke-linecap="round"
      />
      <path
        d="M97 73 Q106 67 115 73"
        fill="none"
        stroke="#4A352C"
        stroke-width="2.4"
        stroke-linecap="round"
      />
      <path
        d="M58 92 Q67 81 76 92"
        fill="none"
        stroke="#3B2D26"
        stroke-width="3.2"
        stroke-linecap="round"
      />
      <path
        d="M96 92 Q105 81 114 92"
        fill="none"
        stroke="#3B2D26"
        stroke-width="3.2"
        stroke-linecap="round"
      />
      <path
        d="M77 106 Q86 119 95 106 Z"
        fill="#D17464"
        stroke="#3B2D26"
        stroke-width="2.2"
        stroke-linejoin="round"
      />
      <path
        d="M80 112 Q86 116 92 112"
        fill="none"
        stroke="#F6B2A6"
        stroke-width="2"
        stroke-linecap="round"
      />
    </g>

    <!-- ===== Expression: surprised ===== -->
    <g v-else-if="expression === 'surprised'">
      <path
        d="M58 70 Q66 64 74 71"
        fill="none"
        stroke="#4A352C"
        stroke-width="2.4"
        stroke-linecap="round"
      />
      <path
        d="M98 71 Q106 64 114 70"
        fill="none"
        stroke="#4A352C"
        stroke-width="2.4"
        stroke-linecap="round"
      />
      <g>
        <ellipse
          cx="67"
          cy="91"
          rx="8.2"
          ry="10.2"
          fill="#FFFFFF"
          stroke="#3B2D26"
          stroke-width="2"
        />
        <circle cx="67.5" cy="91.5" r="4.6" fill="#7E5533" />
        <circle cx="67.5" cy="91.5" r="2.4" fill="#3B2518" />
        <circle cx="65.2" cy="88.6" r="1.7" fill="#FFFFFF" />
      </g>
      <g>
        <ellipse
          cx="105"
          cy="91"
          rx="8.2"
          ry="10.2"
          fill="#FFFFFF"
          stroke="#3B2D26"
          stroke-width="2"
        />
        <circle cx="104.5" cy="91.5" r="4.6" fill="#7E5533" />
        <circle cx="104.5" cy="91.5" r="2.4" fill="#3B2518" />
        <circle cx="102.2" cy="88.6" r="1.7" fill="#FFFFFF" />
      </g>
      <ellipse
        cx="86"
        cy="111"
        rx="5"
        ry="6"
        fill="#C97366"
        stroke="#3B2D26"
        stroke-width="2.2"
      />
    </g>

    <!-- ===== Expression: thinking (painter's squint) ===== -->
    <g v-else>
      <path
        d="M58 76 Q67 74 75 78"
        fill="none"
        stroke="#4A352C"
        stroke-width="2.4"
        stroke-linecap="round"
      />
      <path
        d="M97 76 Q105 71 114 74"
        fill="none"
        stroke="#4A352C"
        stroke-width="2.4"
        stroke-linecap="round"
      />
      <g>
        <path
          d="M59 90 Q67 85 75 90 Q67 95 59 90 Z"
          fill="#FFFFFF"
          stroke="#3B2D26"
          stroke-width="2"
        />
        <circle cx="68.5" cy="90" r="3.8" fill="#7E5533" />
        <circle cx="68.5" cy="90" r="1.9" fill="#3B2518" />
        <circle cx="66.8" cy="88.6" r="1.3" fill="#FFFFFF" />
      </g>
      <g>
        <path
          d="M97 90 Q105 85 113 90 Q105 95 97 90 Z"
          fill="#FFFFFF"
          stroke="#3B2D26"
          stroke-width="2"
        />
        <circle cx="106.5" cy="90" r="3.8" fill="#7E5533" />
        <circle cx="106.5" cy="90" r="1.9" fill="#3B2518" />
        <circle cx="104.8" cy="88.6" r="1.3" fill="#FFFFFF" />
      </g>
      <path
        d="M81 110 Q86 108 91 111"
        fill="none"
        stroke="#6B3D32"
        stroke-width="2.3"
        stroke-linecap="round"
      />
    </g>

    <!-- Front bangs & side locks -->
    <path
      d="M45 84 C45 52 63 39 86 39 C109 39 127 52 127 84 C121 71 116 61 108 58 C108 67 104 75 98 79 C97 68 92 60 85 57 C82 67 77 75 71 79 C69 68 65 61 59 58 C53 64 49 74 45 84 Z"
      fill="#5C4338"
      stroke="#3B2D26"
      stroke-width="2.5"
      stroke-linejoin="round"
    />
    <path
      d="M63 54 Q75 49 87 52"
      fill="none"
      stroke="#856555"
      stroke-width="2.6"
      stroke-linecap="round"
      opacity="0.7"
    />

    <!-- Signature 3-chip gouache swatch hair clip -->
    <g transform="translate(107 62) rotate(18)">
      <rect
        x="-2"
        y="1"
        width="22"
        height="5"
        rx="2.5"
        fill="#C99D5B"
        stroke="#3B2D26"
        stroke-width="1.5"
      />
      <rect
        x="0"
        y="-1"
        width="5.5"
        height="7"
        rx="1.4"
        fill="#FAF6EE"
        stroke="#3B2D26"
        stroke-width="1.3"
      />
      <rect
        x="6.2"
        y="-1"
        width="5.5"
        height="7"
        rx="1.4"
        fill="#D9A043"
        stroke="#3B2D26"
        stroke-width="1.3"
      />
      <rect
        x="12.4"
        y="-1"
        width="5.5"
        height="7"
        rx="1.4"
        fill="#5C9391"
        stroke="#3B2D26"
        stroke-width="1.3"
      />
    </g>

    <!-- Oatmeal-linen painter's beret -->
    <g transform="translate(86 34) rotate(-8)">
      <path
        d="M-2 -18 Q0 -25 4 -22"
        fill="none"
        stroke="#3B2D26"
        stroke-width="3"
        stroke-linecap="round"
      />
      <path
        d="M-46 10 C-50 -10 -24 -22 6 -20 C34 -18 52 -4 44 12 C28 20 -28 20 -46 10 Z"
        fill="#DBD0BE"
        stroke="#3B2D26"
        stroke-width="2.6"
        stroke-linejoin="round"
      />
      <path
        d="M-40 12 C-18 5 18 5 38 12"
        fill="none"
        stroke="#9F8C74"
        stroke-width="5.5"
        stroke-linecap="round"
      />
      <path
        d="M-40 12 C-18 5 18 5 38 12"
        fill="none"
        stroke="#3B2D26"
        stroke-width="2"
        stroke-linecap="round"
      />
      <circle
        cx="-22"
        cy="-2"
        r="3.4"
        fill="#C99D5B"
        stroke="#3B2D26"
        stroke-width="1.5"
      />
    </g>

    <!-- Expression extras (drawn on top) -->
    <g
      v-if="expression === 'neutral'"
      transform="translate(116 122) rotate(22)"
    >
      <rect
        x="0"
        y="0"
        width="6.5"
        height="36"
        rx="3"
        fill="#B57B4C"
        stroke="#3B2D26"
        stroke-width="2"
      />
      <rect
        x="-0.5"
        y="-8"
        width="7.5"
        height="9"
        rx="1.5"
        fill="#D2A762"
        stroke="#3B2D26"
        stroke-width="1.8"
      />
      <path
        d="M0 -8 Q3.2 -20 6.5 -8 Z"
        fill="#5C7F9C"
        stroke="#3B2D26"
        stroke-width="1.8"
        stroke-linejoin="round"
      />
    </g>
    <g v-else-if="expression === 'happy'">
      <path
        d="M22 46 L25 38 L28 46 L36 49 L28 52 L25 60 L22 52 L14 49 Z"
        fill="#D9A043"
      />
      <path
        d="M144 36 L146 30 L148 36 L154 38 L148 40 L146 46 L144 40 L138 38 Z"
        fill="#D9A043"
      />
      <circle cx="150" cy="60" r="3" fill="#C97B5D" />
      <g transform="translate(120 110) rotate(12)">
        <rect
          x="0"
          y="0"
          width="26"
          height="30"
          rx="5"
          fill="#FAF6EE"
          stroke="#3B2D26"
          stroke-width="2"
        />
        <rect x="3" y="3" width="20" height="17" rx="3" fill="#7D9B6A" />
        <circle cx="21" cy="24" r="3" fill="#D9A043" />
      </g>
    </g>
    <g v-else-if="expression === 'surprised'">
      <path
        d="M133 66 Q139 76 133 81 Q127 76 133 66 Z"
        fill="#9EC3D6"
        stroke="#44647A"
        stroke-width="1.8"
      />
      <path
        d="M26 62 L34 66 M24 72 L32 73"
        stroke="#A64D2F"
        stroke-width="2.2"
        stroke-linecap="round"
      />
    </g>
    <g v-else>
      <g transform="translate(106 108) rotate(32)">
        <rect
          x="0"
          y="0"
          width="6"
          height="38"
          rx="3"
          fill="#B57B4C"
          stroke="#3B2D26"
          stroke-width="2"
        />
        <circle
          cx="3"
          cy="-2"
          r="3.5"
          fill="#FBE5D3"
          stroke="#3B2D26"
          stroke-width="1.8"
        />
      </g>
      <circle
        cx="136"
        cy="54"
        r="3.5"
        fill="#FAF6EE"
        stroke="#5C5149"
        stroke-width="1.5"
      />
      <circle
        cx="146"
        cy="42"
        r="11"
        fill="#FAF6EE"
        stroke="#5C5149"
        stroke-width="1.6"
      />
      <circle cx="143" cy="40" r="2.6" fill="#C97B5D" />
      <circle cx="149" cy="40" r="2.6" fill="#D9A043" />
      <circle cx="146" cy="45.5" r="2.6" fill="#5C868E" />
    </g>
  </svg>
</template>
