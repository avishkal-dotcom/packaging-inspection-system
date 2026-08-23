// frontend/src/utils/imageUrl.js

// Converts a backend-stored Windows path like "uploads\raw\xxx.jpg"
// into a working browser URL: http://127.0.0.1:8000/uploads/raw/xxx.jpg
export function getImageUrl(imagePath) {
  if (!imagePath) return null
  const normalized = imagePath.replace(/\\/g, '/')
  return `http://127.0.0.1:8000/${normalized}`
}