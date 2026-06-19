// Cloudinary configuration
// Provides values for Cloudinary API. If secrets are missing in .env,
// the application will fallback elegantly to local directory uploads.

export const hasCloudinary = !!(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

export const cloudinaryConfig = {
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || '',
  api_key: process.env.CLOUDINARY_API_KEY || '',
  api_secret: process.env.CLOUDINARY_API_SECRET || '',
};

if (hasCloudinary) {
  console.log('Cloudinary: Credentials found. Remote secure image uploads are enabled.');
} else {
  console.log('Cloudinary: Credentials missing. System will default to Local Disk uploads (/uploads).');
}
