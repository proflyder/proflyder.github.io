# Design

World: a rainy night city seen from street level. Neon signage over a deep indigo ground, not black.

## Color (full palette, 4 roles)
- Ground `#0c0824`, raised `#140d33`, rules `#1c1342`, unlit tube `#3a2f63`.
- Ink `#ece6ff`, secondary `#b3a9dc`, tertiary `#8a80b8`.
- Magenta `#ff3ea5`: name sign, primary identity, pipeline current.
- Cyan `#2de2e6`: links, focus, interactive, contact sign.
- Amber `#ffb347`: street lamps, hobbies, Proxmox host.
- Acid `#b6ff3b`: live data (repo stats, language dots, "open 24/7").

## Type
- Display: Unbounded 500/700/900 (Cyrillic). Body: Onest 400/500/700. Data only: JetBrains Mono.

## Signature
- Hero canvas ("sky" composition): skyline in the lower third, text floats in the empty sky above it. Static layer is baked once: sky, clouds, two distant hazy layers of tall thin towers with tiny lights and red spire beacons, then three rows of buildings with a side face toward the centre, six facade tints and seven window systems (grid, wide, slits, small, sparse, ribbon, glass curtain wall), pilasters; silhouette mix (slim towers, mid-rise blocks, low wide halls) with roof styles (setbacks, pointed crowns with needles, slanted roofs, domes, rooftop billboards), cornice rim light, street glow and rooftop clutter; blade signs on brackets and cornice tubes that spill coloured light onto their wall; an embankment with railing and warm lamps between the city and the water; per frame only flicker windows, landmark tower billboard cycling stack words with a glitch, two searchlights, three air-traffic lanes (higher = smaller, dimmer, slower) with cars, taxis, buses, police strobes, bikes, drones and cargo haulers respawning with random type, a plain blimp towing a rippling LED banner (scrolling ticker, colour changes every pass; on wide screens it crosses only the sky right of the text and fades out before the title), umbrella pedestrians on the promenade, and rain. Live wet-street reflection is a WebGL fragment shader over a half-res copy of the rows above the waterline (ripple + vertical smear); baked fallback without WebGL. 30 fps cap, pauses offscreen and on hidden tabs, static under reduced motion.
- Name ignites letter by letter from an unlit tube (visible default); contact sign switches on when scrolled into view.
- Glow is the subject's material: text-shadow only on signs and hover states.

## Components
- Stack: one "street" row per category, pill tags tinted by category color, fill on hover.
- Monorepo: animated dashed pipeline (horizontal, vertical under 820px), host rack, parts list.
- Repos: storefront rows separated by rules, with loading, empty and error states.
