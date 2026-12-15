// Photos from the phone, made small on the phone before they go anywhere. Browser only (canvas).

const MAX_PHOTO = 700_000; // characters of the data URL; Photo in lib/chat.ts takes up to 750 kB

function draw(img: ImageBitmap, side: number) {
  const k = Math.min(1, side / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/** A photo for the AI, small enough for a Server Action but sharp enough to read: vision models look at about 1,600 px
 * anyway. null if it won't get small enough. */
export async function shrink(file: File) {
  const img = await createImageBitmap(file);
  try {
    for (const [side, quality] of [[1600, 0.7], [1200, 0.6], [900, 0.5]] as const) {
      const url = draw(img, side).toDataURL("image/jpeg", quality);
      if (url.length <= MAX_PHOTO) return url;
    }
    return null;
  } finally {
    img.close();
  }
}

/** A small JPEG to keep with a meal counted as eaten, a few dozen kB (the meal-photos bucket takes up to 200 kB). */
export async function thumbnail(file: File) {
  const img = await createImageBitmap(file);
  try {
    return await new Promise<Blob | null>((done) => draw(img, 320).toBlob(done, "image/jpeg", 0.7));
  } finally {
    img.close();
  }
}
