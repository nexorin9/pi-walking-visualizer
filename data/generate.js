/**
 * Data generation script for mathematical constants
 * Usage: node data/generate.js --digits=10000 --output=data
 */

import { getConstantDigits } from '../src/constants.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Parse command line arguments
 */
function parseArgs(args) {
  const result = {
    digits: 10000,
    output: path.join(__dirname, '..'),
    dataDir: path.join(__dirname),
  };

  args.forEach(arg => {
    if (arg.startsWith('--digits=')) {
      result.digits = parseInt(arg.split('=')[1], 10);
    } else if (arg.startsWith('--output=')) {
      result.output = arg.split('=')[1];
    } else if (arg === '--help' || arg === '-h') {
      console.log(`
Usage: node data/generate.js [options]

Options:
  --digits=N    Number of digits to generate (default: 10000)
  --output=DIR  Output directory (default: current directory)
  --help, -h    Show this help message
`);
      process.exit(0);
    }
  });

  return result;
}

/**
 * Generate and save constant data
 */
async function generateConstants(options) {
  const constants = [
    { name: 'pi', key: 'pi' },
    { name: 'e', key: 'e' },
    { name: 'sqrt2', key: 'sqrt2' },
    { name: 'phi', key: 'phi' },
  ];

  console.log(`Generating mathematical constants with ${options.digits} digits...`);
  console.log(`Output directory: ${options.output}\n`);

  // Ensure output directory exists
  if (!fs.existsSync(options.output)) {
    fs.mkdirSync(options.output, { recursive: true });
  }

  for (const constant of constants) {
    console.log(`Generating ${constant.name}...`);
    const startTime = Date.now();

    try {
      const digits = getConstantDigits(constant.name, options.digits);
      const elapsed = Date.now() - startTime;

      // Save as JSON array in data directory
      const outputPath = path.join(options.dataDir, `${constant.key}.json`);
      fs.writeFileSync(outputPath, JSON.stringify(digits), 'utf8');

      console.log(`  Generated ${digits.length} digits in ${elapsed}ms`);
      console.log(`  Saved to: ${outputPath}\n`);
    } catch (error) {
      console.error(`  Error generating ${constant.name}: ${error.message}\n`);
    }
  }

  console.log('Done!');
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('generate.js')) {
  const options = parseArgs(process.argv.slice(2));
  generateConstants(options).catch(console.error);
}

// Export for module usage
export { generateConstants, parseArgs };
