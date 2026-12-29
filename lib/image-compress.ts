import { MAX_PHOTO_BINARY_BYTES, MAX_PHOTO_DIMENSION } from './constants';

export interface CompressedPhoto {
  dataUrl: string;
  mimeType: 'image/jpeg' | 'image/webp';
  sizeBytes: number;
  width: number;
  height: number;
}

function estimateBase64Bytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('تعذّر قراءة ملف الصورة.'));
    };
    img.src = objectUrl;
  });
}

function supportsWebP(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    return false;
  }
}

/**
 * Compresses an uploaded image entirely in the browser so its binary payload
 * is strictly under 480 KB (comfortably below 500 KB and Firestore's 1 MiB document cap).
 * Each compressed photo is then persisted in its own Firestore document.
 */
export async function compressImageInBrowser(file: File): Promise<CompressedPhoto> {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('صيغة الصورة غير مدعومة. استخدم JPG أو PNG أو WebP.');
  }

  if (file.size > 20 * 1024 * 1024) {
    throw new Error('حجم الصورة الأصلي كبير جداً (الحد الأقصى 20 ميجابايت قبل الضغط).');
  }

  const img = await loadImage(file);
  const targetMime: 'image/webp' | 'image/jpeg' = supportsWebP() ? 'image/webp' : 'image/jpeg';

  let maxDim = MAX_PHOTO_DIMENSION;
  let quality = 0.86;

  for (let pass = 0; pass < 10; pass++) {
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('تعذّر تهيئة محرّك ضغط الصور في المتصفح.');
    }

    if (targetMime === 'image/jpeg') {
      ctx.fillStyle = '#141311';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL(targetMime, quality);
    const sizeBytes = estimateBase64Bytes(dataUrl);

    if (sizeBytes <= MAX_PHOTO_BINARY_BYTES && dataUrl.length <= 680000) {
      return { dataUrl, mimeType: targetMime, sizeBytes, width, height };
    }

    if (quality > 0.56) {
      quality = Math.max(0.5, quality - 0.1);
    } else {
      maxDim = Math.round(maxDim * 0.82);
      quality = 0.78;
    }
  }

  throw new Error('لم نتمكن من ضغط الصورة لأقل من 500 كيلوبايت. يرجى اختيار صورة أصغر.');
}
