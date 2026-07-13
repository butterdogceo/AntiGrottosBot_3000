/**
 * Test script for the spam image checker.
 */

import { checkAttachmentAgainstReferences } from '../checker.js';
import path from 'path';
import fs from 'fs';

const TEST_IMAGES_PATH = path.join(import.meta.dirname, '..', 'test_images');

const testImages = await fs.promises.readdir(TEST_IMAGES_PATH)
  .then(files => files.filter(file => /\.(jpe?g|png|gif)$/i.test(file)))
  .then(files => files.map(file => path.join(TEST_IMAGES_PATH, file)));
const intendedResults = {
  'mrbeast_scam_profile.jpg': true,
  'mrbeast_scam_split_profile_success.jpg': true,
  'mrbeast_profile_normal.png': false,
  'mr_stark.jpg': false // if this returns true then the checker is broken
};

let results = {
  passed: 0,
  failed: 0,
  errors: 0
};

/**
 * Runs the tests for the spam image checker.
 * @returns {Promise<{passed: number, failed: number, errors: number}>} Summary of test results
 */
export async function runTests() {
  for (const testImage of testImages) {
    try {
      const result = await checkAttachmentAgainstReferences(testImage);
      const expected = intendedResults[path.basename(testImage)];
      if (result === expected) {
        console.log(`Test passed for ${testImage}: expected ${expected}, got ${result}`);
        results.passed++;
      } else {
        console.error(`Test failed for ${testImage}: expected ${expected}, got ${result}`);
        results.failed++;
      }
    } catch (error) {
      console.error(`Error testing image ${testImage}:`, error);
      results.errors++;
    }
  }

  console.log(`\nTest Summary: ${results.passed} passed, ${results.failed} failed, ${results.errors} error${results.errors !== 1 ? 's' : ''}.`);
  return results;
}