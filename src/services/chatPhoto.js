import { Bytes } from "firebase/firestore";

export async function preparePhoto(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a JPEG, PNG or WebP photo.");
  }
  if (file.size > 20 * 1024 * 1024) throw new Error("Choose a photo under 20 MB.");

  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    for (const edge of [1440, 1080, 800, 600]) {
      const scale = Math.min(1, edge / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      context.fillStyle = "white";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.82));
      if (blob && blob.size <= 350000) {
        return Bytes.fromUint8Array(new Uint8Array(await blob.arrayBuffer()));
      }
    }
    throw new Error("This photo is too large. Choose a smaller one.");
  } finally {
    image.close();
  }
}
