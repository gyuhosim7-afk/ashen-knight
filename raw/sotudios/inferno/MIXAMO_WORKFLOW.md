# Mixamo rigging workflow

The Mixamo-ready OBJ files intentionally contain no textures. They are clean rigging uploads; the matching textures are applied after the skinned character has been exported.

## 1. Upload the Mixamo-ready character

Choose the matching ZIP from `mixamo-ready/` and upload that ZIP to Mixamo. Do not upload the textured source FBX for the rigging step.

## 2. Place the rig markers

Confirm the character faces forward, then place Mixamo's chin, wrist, elbow, knee and groin markers. Complete the auto-rig and preview the skeleton with an animation.

## 3. Export with skin

Download the rigged character as FBX and make sure **With Skin** is selected. An export without skin does not contain the skinned character mesh needed for this workflow.

## 4. Apply the textures after export

Import the downloaded skinned FBX into Blender or your engine. Apply the four matching maps from `characters/<character>/textures/` to the character material:

- `<character>_basecolor.png` — Base Color, sRGB.
- `<character>_normal.png` — Normal Map, Non-Color.
- `<character>_roughness.png` — Roughness, Non-Color.
- `<character>_metallic.png` — Metallic, Non-Color.

The Mixamo upload geometry and textured FBX source share the same character surface and UV layout. Keep the downloaded FBX skeleton and skin, then rebuild or update its material with the supplied maps.

Mixamo is an Adobe service. This pack is prepared for the Mixamo workflow but is not affiliated with or endorsed by Adobe.
