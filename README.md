# NURA — skin & hair care, guided by your face

A clinical-feeling skincare companion for people who take their skin seriously.
NURA scans your face, identifies your skin's weak points with on-device AI, and
builds a focused routine matched to what your skin actually needs.

**Your face never leaves your device.** The camera frame is analyzed entirely in
the browser and discarded — there is no upload, no server, and no database.

🔗 **Live site:** _(deployed on Vercel — see below)_

![NURA hero](https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=1200&q=80)

## How the analysis works

Everything runs client-side in [`src/lib/analyze.ts`](src/lib/analyze.ts). No
pixel is transmitted off the device, and no model is downloaded.

The hard problem in webcam skin scoring is that raw brightness describes your
lamp far better than your skin. The pipeline is built around that:

1. **Capture** — five frames from the webcam (one frame for an uploaded photo).
2. **White balance** the whole frame (shades-of-grey, Minkowski p=6) to
   neutralise the room's colour cast.
3. **Locate the face** by skin-chroma segmentation in YCbCr. The platform
   `FaceDetector` API is used only if present — it is unavailable in every
   mainstream browser, so it cannot be depended on.
4. **Resample the face to a fixed size**, so texture readings don't change when
   you sit closer or switch to a sharper camera.
5. **Flat-field the illumination** — divide out a heavily blurred copy of the
   lightness, which removes window and overhead gradients across the face.
6. **Score six metrics relatively**, in CIELAB:
   - **Calmness** — cheek/nose redness (a\*) against this face's own forehead
     and chin, so a warm lamp cancels instead of reading as inflammation
   - **Tone evenness** — colour spread across zones + under-eye shadowing
   - **Pore clarity** — T-zone specular shine *relative to the cheeks*
   - **Texture** — detail energy as a percentage of local mean
   - **Hydration** — fine-scale flaking on the cheeks
   - **Radiance** — saturation-based vitality blended with evenness and texture
7. **Median across frames**, so a blink or flicker can't swing the result.
8. **Match a routine** from the catalog ([`src/lib/products.ts`](src/lib/products.ts))
   to your weakest scores, always finishing with SPF.

Every reading carries a **confidence** value. Blown-out, too-dark, or
face-not-found frames are reported as low confidence rather than dressed up as
a precise result.

### Honest limits

This is computer vision on a webcam frame, not a dermatology model. It measures
surface optics — redness, shine, detail energy, tone spread. It does **not**
identify acne lesions, moles, or any medical condition, and it cannot replace a
dermatologist. Scans are most comparable when taken in similar lighting.

## Tech

- **Vite + React + TypeScript**
- **Framer Motion** for scroll reveals, the scanning animation, and the
  animated score ring / metric bars
- On-device image analysis via the Canvas API (no model download, no backend)
- Fully static — deploys anywhere

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
```

```bash
npm run build    # production build to dist/
npm run preview  # preview the production build
```

> Camera access requires a secure context (`https://` or `localhost`).

## Deploy

This is a static Vite app. On Vercel, import the repo and it auto-detects the
framework — build command `npm run build`, output directory `dist`. No
environment variables are required.

## Disclaimer

NURA provides cosmetic guidance only. It is **not a medical device** and does
not diagnose or treat any condition. For medical concerns, see a dermatologist.
