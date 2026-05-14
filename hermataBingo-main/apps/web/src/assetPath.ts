// src/renderer/assetPath.ts
/**
 * Get the correct asset path for both development and production
 * @param relativePath - Path relative to public folder (e.g., 'images/trophy.svg' or '/images/trophy.svg')
 * @returns Correct path for the current environment
 */
export function getAssetPath(relativePath: string): string {
  // Remove leading slash if present
  const cleanPath = relativePath.startsWith('/') ? relativePath.slice(1) : relativePath;
  
  // In development, Vite serves from /public with absolute paths
  if (import.meta.env?.DEV) {
    return `/${cleanPath}`;
  }
  
  // In production, use relative paths for file:// protocol compatibility
  // When using loadFile(), relative paths resolve correctly from the HTML file location
  return `./assets/${cleanPath}`;
}

/**
 * Get audio file path
 * @param fileName - Audio file name (e.g., '_1.mp3', 'b_.mp3')
 * @param folder - 'amharic' or 'common'
 * @returns Full path to audio file
 */
export function getAudioPath(fileName: string, folder: 'amharic' | 'common'): string {
  return getAssetPath(`audio/${folder}/${fileName}`);
}

/**
 * Get image file path
 * @param fileName - Image file name (e.g., 'trophy.svg', 'win1.gif')
 * @returns Full path to image file
 */
export function getImagePath(fileName: string): string {
  return getAssetPath(`images/${fileName}`);
}

