const { v2: cloudinary } = require("cloudinary");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

async function testConnection() {
  try {
    const result = await cloudinary.api.ping();

    console.log("Cloudinary connected successfully!");
    console.log(result);
  } catch (error) {
    console.error("Cloudinary connection failed!");
    console.error(error.message);
  }
}

testConnection();