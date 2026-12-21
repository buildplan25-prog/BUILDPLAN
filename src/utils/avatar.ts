export const MAX_AVATAR_DATA_URL_LENGTH = 120000;
export const MAX_AVATAR_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB source cap before client resize

const SAFE_AVATAR_DATA_URL_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export function isSafeAvatarDataUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (value.length === 0 || value.length > MAX_AVATAR_DATA_URL_LENGTH) return false;
  return SAFE_AVATAR_DATA_URL_RE.test(value);
}

/**
 * Resizes and center-crops a selected image file into a compact 160x160 data URL
 * so it persists safely in both localStorage and Firestore.
 */
export function resizeImageToAvatarDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      reject(new Error('Please choose a PNG, JPG, or WebP image.'));
      return;
    }
    if (file.size > MAX_AVATAR_UPLOAD_BYTES) {
      reject(new Error('Image is too large. Please pick a photo under 5 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that image file.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Could not load that image file.'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('That file could not be decoded as an image.'));
      img.onload = () => {
        try {
          const size = 160;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Image resizing is unavailable in this browser.'));
            return;
          }

          const srcW = img.naturalWidth || img.width;
          const srcH = img.naturalHeight || img.height;
          if (srcW <= 0 || srcH <= 0) {
            reject(new Error('Invalid image dimensions.'));
            return;
          }

          const side = Math.min(srcW, srcH);
          const sx = Math.max(0, (srcW - side) / 2);
          const sy = Math.max(0, (srcH - side) / 2);
          ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);

          let dataUrl = canvas.toDataURL('image/webp', 0.82);
          if (!isSafeAvatarDataUrl(dataUrl)) {
            dataUrl = canvas.toDataURL('image/jpeg', 0.8);
          }
          if (!isSafeAvatarDataUrl(dataUrl)) {
            dataUrl = canvas.toDataURL('image/jpeg', 0.62);
          }
          if (!isSafeAvatarDataUrl(dataUrl)) {
            reject(new Error('Could not compress that photo enough to save. Please try another image.'));
            return;
          }
          resolve(dataUrl);
        } catch {
          reject(new Error('Could not process that photo.'));
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}
