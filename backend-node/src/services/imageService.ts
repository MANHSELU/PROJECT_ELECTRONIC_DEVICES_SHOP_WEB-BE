import { v2 as cloudinary } from 'cloudinary'
import type { UploadApiResponse } from 'cloudinary'
import { config } from '../config.ts'
import { findOne, insert } from '../db.ts'
import { AppException } from '../errors/AppException.ts'

cloudinary.config({
  cloud_name: config.cloudinary.cloudName,
  api_key: config.cloudinary.apiKey,
  api_secret: config.cloudinary.apiSecret,
  secure: true,
})

let testImageCount = 0

export async function getFirstImageUrl(productId: number | null): Promise<string | null> {
  if (productId === null) {
    return null
  }
  const image = await findOne('SELECT img_url FROM images WHERE product_id = ? ORDER BY image_id ASC LIMIT 1', [productId])
  return image === null ? null : image.img_url
}

async function uploadToCloudinary(content: Buffer): Promise<{ url: string; publicId: string }> {
  if (config.isTest) {
    testImageCount++
    return { url: 'https://test.local/image-' + testImageCount + '.png', publicId: 'test-image-' + testImageCount }
  }
  const result = await new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({}, (error, response) => {
      if (error || response === undefined) {
        reject(error)
        return
      }
      resolve(response)
    })
    stream.end(content)
  })
  return { url: result.secure_url, publicId: result.public_id }
}

export async function deleteFromCloudinary(publicId: string | null): Promise<void> {
  if (publicId === null || config.isTest) {
    return
  }
  try {
    await cloudinary.uploader.destroy(publicId)
  } catch (error) {
    console.error(error)
  }
}

export async function uploadImagesOrFail(files: Express.Multer.File[], productId: number): Promise<void> {
  const uploadedIds: string[] = []
  for (const file of files) {
    try {
      const image = await uploadToCloudinary(file.buffer)
      uploadedIds.push(image.publicId)
      await insert('images', { img_url: image.url, public_image_url: image.publicId, product_id: productId })
    } catch (error) {
      console.error(error)
      for (const publicId of uploadedIds) {
        await deleteFromCloudinary(publicId)
      }
      throw new AppException('PRODUCT_IMAGE_UPLOAD_FAILED')
    }
  }
}
