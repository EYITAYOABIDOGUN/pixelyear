import type { Photo } from '../types/models';
import { newId } from './id';

export const MAX_INPUT_BYTES = 25 * 1024 * 1024;
export const MAX_PHOTO_BYTES = 320_000;
export const MAX_PHOTO_DIMENSION = 1600;
export const MAX_PHOTOS_PER_ENTRY = 6;

interface CompressOptions {
  maxDimension?: number;
  maxBytes?: number;
}

function loadBitmap(file: File): Promise<{ width: number; height: number; draw: (context: CanvasRenderingContext2D, width: number, height: number) => void }> {
  if ('createImageBitmap' in window) {
    return createImageBitmap(file, { imageOrientation: 'from-image' }).then((bitmap) => ({
      width: bitmap.width,
      height: bitmap.height,
      draw: (context, width, height) => {
        context.drawImage(bitmap, 0, 0, width, height);
        bitmap.close();
      },
    }));
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve({
        width: image.naturalWidth,
        height: image.naturalHeight,
        draw: (context, width, height) => context.drawImage(image, 0, 0, width, height),
      });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This image could not be opened. Try a JPG or PNG.'));
    };
    image.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('The image could not be compressed.'));
      },
      'image/jpeg',
      quality,
    );
  });
}

/**
 * Downscales and re-encodes a photo before it ever reaches IndexedDB, so a
 * 12 MP phone photo becomes a small thumbnail-sized blob instead of filling
 * storage with one day's memory.
 */
export async function compressPhoto(file: File, options: CompressOptions = {}): Promise<Photo> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file.');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('That photo is larger than 25 MB. Please pick a smaller one.');
  }

  const maxDimension = options.maxDimension ?? MAX_PHOTO_DIMENSION;
  const maxBytes = options.maxBytes ?? MAX_PHOTO_BYTES;
  const bitmap = await loadBitmap(file);
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  let width = Math.max(1, Math.round(bitmap.width * scale));
  let height = Math.max(1, Math.round(bitmap.height * scale));

  let blob: Blob | null = null;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Your browser could not process this image.');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    bitmap.draw(context, width, height);
    blob = await canvasToBlob(canvas, Math.max(0.5, 0.78 - attempt * 0.06));
    if (blob.size <= maxBytes) break;
    width = Math.max(240, Math.round(width * 0.82));
    height = Math.max(240, Math.round(height * 0.82));
  }

  if (!blob) throw new Error('The image could not be compressed.');

  return {
    id: newId(),
    blob,
    width,
    height,
    bytes: blob.size,
    createdAt: new Date().toISOString(),
  };
}
