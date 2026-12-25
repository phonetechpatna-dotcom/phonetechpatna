import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import cloudinary from '@/lib/cloudinary';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    // Check Supabase configuration

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !key) {
      return NextResponse.json(
        { error: 'Supabase is not configured.' },
        { status: 503 }
      );
    }

    // Verify authentication

    const token = request.headers
      .get('authorization')
      ?.match(/^Bearer (\S+)$/i)?.[1];

    if (!token) {
      return NextResponse.json(
        { error: 'Please sign in first.' },
        { status: 401 }
      );
    }

    const db = createClient(url, key, {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    const {
      data: { user },
      error: authError,
    } = await db.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Invalid or expired session.' },
        { status: 401 }
      );
    }

    // Verify admin permission

    const { data: role, error: roleError } =
      await db.rpc('admin_role');

    if (
      roleError ||
      !['owner', 'catalog'].includes(role)
    ) {
      return NextResponse.json(
        { error: 'You do not have upload permission.' },
        { status: 403 }
      );
    }

    // Get uploaded image

    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || typeof file.arrayBuffer !== 'function') {
      return NextResponse.json(
        { error: 'Please select an image.' },
        { status: 400 }
      );
    }

    // Validate image type

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/avif',
    ];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid image format.' },
        { status: 400 }
      );
    }

    // Maximum image size: 5 MB

    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Select an image under 5 MB.' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(
      await file.arrayBuffer()
    );

    // Upload image to Cloudinary

    const uploadedImage = await new Promise(
      (resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'phonetech/products',
            resource_type: 'image',
            allowed_formats: [
              'jpg',
              'jpeg',
              'png',
              'webp',
              'avif',
            ],
            unique_filename: true,
            overwrite: false,
          },
          (error, result) => {
            if (error) {
              reject(error);
            } else {
              resolve(result);
            }
          }
        );

        stream.end(buffer);
      }
    );

    // Return Cloudinary image URL

    return NextResponse.json({
      success: true,
      url: uploadedImage.secure_url,
      public_id: uploadedImage.public_id,
    });

  } catch (error) {
    console.error(
      'Cloudinary upload error:',
      error.message
    );

    return NextResponse.json(
      { error: 'Image upload failed. Check server logs.' },
      { status: 500 }
    );
  }
}