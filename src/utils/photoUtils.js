// Turns an uploaded photo into a passport-style (7:9) JPEG so it fits the police-form photo box exactly.
const WIDTH = 420;
const HEIGHT = 540;

export async function preparePhoto(file) {
  if (!file || !file.type.startsWith("image/")) throw new Error("Please choose an image file (JPG or PNG).");
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH; canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  // "cover" crop: fill the whole box, centred, without stretching the face
  const scale = Math.max(WIDTH / bitmap.width, HEIGHT / bitmap.height);
  const w = bitmap.width * scale, h = bitmap.height * scale;
  ctx.drawImage(bitmap, (WIDTH - w) / 2, (HEIGHT - h) / 3, w, h);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
  return { bytes: new Uint8Array(await blob.arrayBuffer()), type: "jpeg", url: URL.createObjectURL(blob), name: file.name };
}
