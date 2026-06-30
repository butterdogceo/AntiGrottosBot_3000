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
const FETCH_TIMEOUT_MS = 8000;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB
const TOLERANCE = 60; // 40% tolerance for image comparison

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

  return looksSame(firstPng, secondPng, opts);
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

  // Check if the attachment is an image
  if (!attachment.contentType || !attachment.contentType.startsWith('image/')) {
    return false; // Not an image attachment
  }

  try {
    const result = await compareImages(attachment.url, REFERENCE_IMAGE_PATH, { createDiffImage: true });
    const ratio = result.differentPixels / result.totalPixels;
    return ratio <= TOLERANCE / 100; // Return true if the images are similar enough to be considered the same
  } catch (error) {
    console.error(`Error comparing images: ${error.message}`);
    return false; // In case of error, treat as not the same
  }
}

export async function localTest(filePath) {
  try {
    const result = await compareImages(filePath, REFERENCE_IMAGE_PATH, { createDiffImage: true });
    console.log('Local test result for', filePath, result);
    const ratio = result.differentPixels / result.totalPixels;
    return ratio <= TOLERANCE / 100; // Return true if the images are similar enough to be considered the same
  } catch (error) {
    console.error(`Error comparing local images: ${error.message}`);
    return false; // In case of error, treat as not the same
  }
}