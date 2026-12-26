'use strict';

const fs = require('node:fs');
const { validateDictionary } = require('./dictionary');

const file = process.argv[2];

if (!file) {
  console.error('Usage: node src/cli.js dictionary.json');
  process.exitCode = 2;
} else {
  try {
    const dictionary = JSON.parse(fs.readFileSync(file, 'utf8'));
    const result = validateDictionary(dictionary);

    console.log(JSON.stringify(result, null, 2));

    if (!result.valid) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
