<!--
  Inline stroke icons (24x24). Tiles reference them by name from
  config/tiles.yaml (`icon:`). Add a case below to add an icon.
-->
<script lang="ts">
  let { name, size = 20, class: className = '' }: { name: string; size?: number; class?: string } =
    $props();
</script>

<svg
  class={className}
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.8"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  {#if name === 'snowflake'}
    <path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7" />
    <path d="m9.5 3.8 2.5 2.4 2.5-2.4M9.5 20.2l2.5-2.4 2.5 2.4" />
    <path d="m4.4 10.6 3.3-1-.8-3.3M19.6 13.4l-3.3 1 .8 3.3" />
    <path d="m6.9 17.7.8-3.3-3.3-1M17.1 6.3l-.8 3.3 3.3 1" />
  {:else if name === 'mountain'}
    <path d="M2.5 20 9 8.5l3.6 6.1 2.2-3.4L21.5 20Z" />
    <path d="m7.1 11.9 1.9 1.3 1.6-1.6" />
  {:else if name === 'piste'}
    <path d="M6 21c3.5-5 5.2-10.5 5.8-18" />
    <path d="M12.5 21c2.8-4.6 4.3-9.6 4.8-18" />
    <path d="M4 7.5h3.5M17.5 11H21" />
  {:else if name === 'chevron'}
    <path d="m6 9 6 6 6-6" />
  {:else if name === 'calendar'}
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  {:else if name === 'compass'}
    <circle cx="12" cy="12" r="9" />
    <path d="m15.6 8.4-2.1 5.1-5.1 2.1 2.1-5.1Z" />
  {:else if name === 'locate'}
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
  {:else if name === 'pin'}
    <path d="M12 21s-6.5-5.7-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 15.3 12 21 12 21Z" />
    <circle cx="12" cy="9.8" r="2.3" />
  {:else if name === 'info'}
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5.5M12 7.5v.01" />
  {:else if name === 'menu'}
    <path d="M4 7h16M4 12h16M4 17h10" />
  {:else if name === 'close'}
    <path d="M6 6l12 12M18 6 6 18" />
  {:else if name === 'check'}
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  {:else if name === 'share'}
    <path d="M12 3v12" />
    <path d="m7.5 7.5 4.5-4.5 4.5 4.5" />
    <path d="M6 11H5a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 5 21h14a1.5 1.5 0 0 0 1.5-1.5v-7A1.5 1.5 0 0 0 19 11h-1" />
  {:else if name === 'frame-post'}
    <rect x="6.5" y="4" width="11" height="14" rx="2" />
    <path d="m8.8 15 2.5-3.2 1.9 1.9 2.2-3.1" />
  {:else if name === 'frame-story'}
    <rect x="8" y="2.5" width="8" height="19" rx="2" />
    <path d="m9.6 17 1.9-2.6 1.4 1.5 1.5-2.4" />
  {:else if name === 'sparkle'}
    <path d="M12 3.5c.6 3.9 2.6 5.9 6.5 6.5-3.9.6-5.9 2.6-6.5 6.5-.6-3.9-2.6-5.9-6.5-6.5 3.9-.6 5.9-2.6 6.5-6.5Z" />
    <path d="M18.5 15.5c.3 1.5 1 2.2 2.5 2.5-1.5.3-2.2 1-2.5 2.5-.3-1.5-1-2.2-2.5-2.5 1.5-.3 2.2-1 2.5-2.5Z" />
  {:else if name === 'glass'}
    <path d="M7.4 3h9.2l-.5 5.4a4.1 4.1 0 0 1-8.2 0Z" />
    <path d="M7.8 7.2h8.4M12 12.6V20.5M8.5 21h7" />
  {:else if name === 'globe'}
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9S14.5 18.4 12 21c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3Z" />
  {:else if name === 'clock'}
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5V12l3 2" />
  {:else if name === 'star'}
    <!-- A five-pointed star (favourites). -->
    <path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" />
  {:else if name === 'doc'}
    <!-- A page with a folded corner and lines (the docs of the Menu). -->
    <path d="M6 3h8l4 4v14H6z" />
    <path d="M14 3v4h4M9 12h6M9 16h6" />
  {:else if name === 'shield'}
    <!-- A shield with a tick (nothing collected). -->
    <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />
    <path d="m9 12 2 2 4-4" />
  {:else if name === 'device'}
    <!-- A phone (settings kept on the device). -->
    <rect x="7" y="2.5" width="10" height="19" rx="2" />
    <path d="M11 18h2" />
  {:else if name === 'stats'}
    <path d="M4 20h16" />
    <path d="M7 16v-4M12 16V6M17 16v-7" />
  {:else if name === 'trash'}
    <!-- A bin (delete the stored settings). -->
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
  {:else if name === 'avalanche'}
    <!-- A slope with snow blocks breaking off its top (alert family). -->
    <path d="M2.5 20 9 8.5l4 5.8 2.8-3.6 5.7 9.3Z" />
    <circle cx="15.5" cy="4.6" r="1.3" />
    <circle cx="19" cy="7.2" r="1" />
    <circle cx="12" cy="3.6" r="0.9" />
  {:else if name === 'alert'}
    <path d="M12 3.5 21.5 20h-19Z" />
    <path d="M12 10v4.5M12 17.5v.01" />
  {:else if name === 'refresh'}
    <path d="M20 11a8 8 0 1 0-2.3 5.7" />
    <path d="M20 4v7h-7" />
  {:else if name === 'fog'}
    <path d="M4 8h12M7 12h13M4 16h11M8 20h8" />
    <path d="M17.5 4.5a3 3 0 0 0-5.6-1" />
  {:else if name === 'sun-moon'}
    <!-- Appearance "System": a sun and a moon split by a slash. -->
    <circle cx="7.5" cy="7.5" r="2.4" />
    <path d="M7.5 2.6v1.2M7.5 11.2v1.2M2.6 7.5h1.2M11.2 7.5h1.2M4.05 4.05l.85.85M10.1 4.9l.85-.85M4.05 10.95l.85-.85" />
    <path d="M18.5 5.5 5.5 18.5" />
    <path d="M21.51 18.16A4.3 4.3 0 1 1 16.44 13.09A3.6 3.6 0 0 0 21.51 18.16Z" />
  {:else if name === 'sun'}
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
  {:else if name === 'sunset'}
    <path d="M3 18h18M7 18a5 5 0 0 1 10 0" />
    <path d="M12 6.5V9M5.6 10.6l1.4 1.4M18.4 10.6 17 12M3 21.5h18" />
  {:else if name === 'sunrise'}
    <!-- Time badge, tone `morning`: the sun rising over the horizon. -->
    <path d="M3 19h18M7 19a5 5 0 0 1 10 0" />
    <path d="M12 4v6M9.5 6.5 12 4l2.5 2.5" />
  {:else if name === 'sun-high'}
    <!-- Time badge, tone `midday`: the sun high above the horizon. -->
    <circle cx="12" cy="9" r="3.5" />
    <path d="M12 2.5V4M5.5 9H4M20 9h-1.5M7.4 4.4l1 1M16.6 4.4l-1 1M3 19h18" />
  {:else if name === 'sun-low'}
    <!-- Time badge, tone `afternoon`: the sun going down to the west. -->
    <circle cx="15" cy="12.5" r="3.5" />
    <path d="M15 5v1.5M21.5 12.5H20M19.6 7.9l-1 1M10.4 7.9l1 1M3 19h18" />
  {:else if name === 'sundown'}
    <!-- Time badge, tone `evening`: the sun setting under the horizon. -->
    <path d="M3 19h18M7 19a5 5 0 0 1 10 0" />
    <path d="M12 3v6M9.5 6.5 12 9l2.5-2.5" />
  {:else if name === 'moon'}
    <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />
  {:else if name === 'thermometer'}
    <path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0Z" />
    <path d="M12 11v6" />
  {:else if name === 'car'}
    <path d="M5 16.5v2M19 16.5v2M3.5 16.5h17v-4l-2-5h-13l-2 5Z" />
    <path d="M3.5 12.5h17M7 14.5h.01M17 14.5h.01" />
  {:else if name === 'wind'}
    <path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h7" />
  {:else if name === 'webcam'}
    <circle cx="12" cy="10" r="6.5" />
    <circle cx="12" cy="10" r="2.5" />
    <path d="M8.5 16 7 21h10l-1.5-5" />
  {:else if name === 'external'}
    <path d="M14 4h6v6M20 4l-9 9" />
    <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  {:else if name === 'rewind'}
    <path d="M11.5 6 5 12l6.5 6M19.5 6 13 12l6.5 6" />
  {:else if name === 'github'}
    <!-- GitHub mark (Octicons, MIT), filled, scaled from its 16px grid. -->
    <path
      transform="scale(1.5)"
      fill="currentColor"
      stroke="none"
      d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
    />
  {:else if name === 'search'}
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="m15.5 15.5 5 5" />
  {:else if name === 'help'}
    <circle cx="12" cy="12" r="9" />
    <path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.8M12 17v.01" />
  {:else if name === 'arrow-up'}
    <path d="M12 19V5M6.5 10.5 12 5l5.5 5.5" />
  {:else if name === 'arrow-down'}
    <path d="M12 5v14M6.5 13.5 12 19l5.5-5.5" />
  {:else if name === 'chevron-left'}
    <path d="m15 6-6 6 6 6" />
  {:else if name === 'chevron-right'}
    <path d="m9 6 6 6-6 6" />
  {:else if name === 'chevrons-left'}
    <path d="m12 6-6 6 6 6M18 6l-6 6 6 6" />
  {:else if name === 'chevrons-right'}
    <path d="m6 6 6 6-6 6M12 6l6 6-6 6" />
  {:else if name === 'podium'}
    <path d="M3.5 20v-7h5v7M9.5 20V8h5v12M15.5 20v-5h5v5M2.5 20h19" />
  {:else if name === 'panel-left'}
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <path d="M9 4v16" />
  {:else}
    <circle cx="12" cy="12" r="3" />
  {/if}
</svg>
