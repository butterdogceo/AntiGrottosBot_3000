/**
 * Test handler for spam image checker bot.
 */

import fs from 'fs';
import path from 'path';

const __dirname = import.meta.dirname;
const TEST_SCRIPTS_DIR = path.join(__dirname, 'tests');

const testScripts = await fs.promises.readdir(TEST_SCRIPTS_DIR)
  .then(files => files.filter(file => file.endsWith('.js')))
  .then(files => files.map(file => path.join(TEST_SCRIPTS_DIR, file)));

for (const testScript of testScripts) {
  try {
    const absoluteTestScriptPath = path.resolve(testScript);
    const testModule = await import(`file://${absoluteTestScriptPath}`);
    if (typeof testModule.runTests === 'function') {
      console.log(`Running tests in ${testScript}...`);
      /**
       * @type {{passed: number, failed: number, errors: number}}
       */
      const results = await testModule.runTests();
      if (results.failed > 0 || results.errors > 0) {
        console.error(`Some tests failed or had errors in ${testScript}. Results: ${results.passed} passed, ${results.failed} failed, ${results.errors} error${results.errors !== 1 ? 's' : ''}.`);
        process.exit(1); // Exit with error code if any test script fails
      } else {
        console.log(`All tests passed in ${testScript}.`);
      }
    }
  } catch (error) {
    console.error(`Error running tests in ${testScript}:`, error);
    process.exit(1); // Exit with error code if any test script fails
  }
}