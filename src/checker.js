/**
 * Image attachment checker for AntiGrottosBot_3000
 * - Uses looks-same to compare the first attachment of a message to a reference image to determine if it's spam
 * - If the attachment is the same as the reference image, it will return true, indicating that the message is spam
 * - If the attachment is different from the reference image, it will return false, indicating that the message is not spam
 * - If there are no attachments, it will return false, indicating that the message is not spam
 */

import looksSame from 'looks-same';
import path from 'node:path';
import fs from 'node:fs/promises';
import sharp from 'sharp';

const __dirname = import.meta.dirname;
const REFERENCE_IMAGE_PATH = path.join(__dirname, 'references', 'mrbeast_scam_profile.jpg');
const REFERENCE_IMAGES_DIR = path.join(__dirname, 'references');
const FETCH_TIMEOUT_MS = 8000;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB
const RATIO_TOLERANCE = 30; // 30% difference tolerance for looks-same
const LOOKS_SAME_TOLERANCE = 4; // Tolerance for looks-same library, expressed as a number (0-255). A lower value means stricter comparison.

const referenceImages = await fs.readdir(REFERENCE_IMAGES_DIR)
  .then(files => files.filter(file => /\.(jpe?g|png|gif)$/i.test(file)))
  .then(files => files.map(file => path.join(REFERENCE_IMAGES_DIR, file)));

function isImageContentType(contentType) {
  if (!contentType) {
    return false;
  }

  return contentType.toLowerCase().startsWith('image/');
}

async function readResponseBodyWithCap(response, maxBytes) {
  if (!response.body) {
    throw new Error('Response has no body');
  }

  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    const chunk = Buffer.from(value);
    total += chunk.length;

    if (total > maxBytes) {
      await reader.cancel('Image exceeds max byte size');
      throw new Error(`Image is too large: received ${total} bytes, max ${maxBytes}`);
    }

    chunks.push(chunk);
  }

  return Buffer.concat(chunks, total);
}

async function readImageSource(source) {
  if (/^https?:\/\//i.test(source)) {
    const timeoutSignal = AbortSignal.timeout(FETCH_TIMEOUT_MS);
    const response = await fetch(source, { signal: timeoutSignal });
    if (!response.ok) {
      throw new Error(`Failed to download image: ${response.status} ${response.statusText}`);
    }

    const contentType = response.headers.get('content-type');
    if (!isImageContentType(contentType)) {
      throw new Error(`Invalid content-type for image: ${contentType ?? 'missing'}`);
    }

    const contentLengthHeader = response.headers.get('content-length');
    if (contentLengthHeader) {
      const contentLength = Number(contentLengthHeader);
      if (Number.isFinite(contentLength) && contentLength > MAX_IMAGE_BYTES) {
        throw new Error(`Image is too large: content-length ${contentLength} exceeds max ${MAX_IMAGE_BYTES}`);
      }
    }

    return readResponseBodyWithCap(response, MAX_IMAGE_BYTES);
  } else if (source instanceof Buffer) {
    return source;
  }

  return fs.readFile(source);
}

async function normalizeImageToPngBuffer(source) {
  const rawImage = await readImageSource(source);

  // Normalize all input formats into PNG so looks-same can decode consistently.
  return sharp(rawImage, { animated: true, failOn: 'none' })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

async function compareImages(sourceA, sourceB, opts = {}) {
  const [firstPng, secondPng] = await Promise.all([
    normalizeImageToPngBuffer(sourceA),
    normalizeImageToPngBuffer(sourceB)
  ]);

  // First check if the images are exactly the same (byte-for-byte). If they are, we can skip the more expensive looks-same comparison.
  // Plus, looks-same has a bug where it can return false positives for images that are byte-for-byte identical.
  if (firstPng.equals(secondPng)) {
    return {
      equal: true,
      differentPixels: 0,
      totalPixels: firstPng.length // This is not the actual pixel count, but it's a placeholder since we know they are identical
    };
  }

  opts.tolerance = opts.tolerance ?? LOOKS_SAME_TOLERANCE;

  const result = await looksSame(firstPng, secondPng, opts);

  // If createDiffImage is true, we won't rely on the return value of looksSame, but instead a difference to total pixel check
  if (opts.createDiffImage) {
    const ratio = result.differentPixels / result.totalPixels; // Calculate the ratio of different pixels to total pixels
    return {
      equal: ratio <= RATIO_TOLERANCE / 100,
      differentPixels: result.differentPixels,
      totalPixels: result.totalPixels
    };
  }

  return result;
}

/**
 * Compares an image attachment from a Discord message to all reference images to determine if it's a spam image.
 * @param {string} attachmentUrl 
 * @returns {Promise<boolean>} - Returns true if the attachment is a spam image, false otherwise
 */
export async function checkAttachmentAgainstReferences(attachmentUrl) {
  const imageBuffer = await normalizeImageToPngBuffer(attachmentUrl); // Normalize the attachment to PNG buffer

  for (const referenceImage of referenceImages) {
    try {
      const referenceBuffer = await normalizeImageToPngBuffer(referenceImage); // Normalize the reference image to PNG buffer
      const result = await compareImages(imageBuffer, referenceBuffer, { createDiffImage: true });
      
      if (result.equal) {
        return true; // Attachment matches a reference image, indicating spam
      }
    } catch (error) {
      console.error(`Error comparing attachment to reference image ${referenceImage}: ${error.message}`);
    }
  }

  return false; // No matches found with any reference images
}

/**
 * @param {import('discord.js').Message} message
 * @returns {Promise<boolean>} - Returns true if the message contains a spam image, false otherwise
 */
export async function checkImageAttachment(message) {
  if (message.attachments.size === 0) {
    return false; // No attachments to check
  }

  const attachment = message.attachments.first();

  // If Discord already identified this as a non-image, skip it.
  // Otherwise, let the fetch + decode pipeline validate the actual response content-type.
  if (attachment.contentType && !attachment.contentType.startsWith('image/')) {
    return false; // Not an image attachment
  }

  try {
    // const result = await compareImages(attachment.url, REFERENCE_IMAGE_PATH, { createDiffImage: true });
    // return result.equal; // Return true if the images are similar enough to be considered the same
    return await checkAttachmentAgainstReferences(attachment.url);;
  } catch (error) {
    console.error(`Error comparing images: ${error.message}`);
    return false; // In case of error, treat as not the same
  }
}

export async function localTest(filePath) {
  try {
    // const result = await compareImages(filePath, REFERENCE_IMAGE_PATH, { createDiffImage: true });
    // console.log('Local test result for', filePath, result);
    // return result.equal; // Return true if the images are similar enough to be considered the same
    const results = await Promise.all(referenceImages.map(refImage => compareImages(filePath, refImage, { createDiffImage: true })));
    console.log('Local test result for', filePath, results);
    return results.some(result => result.equal); // Return true if any reference image is similar enough to be considered the same
  } catch (error) {
    console.error(`Error comparing local images: ${error.message}`);
    return false; // In case of error, treat as not the same
  }
}