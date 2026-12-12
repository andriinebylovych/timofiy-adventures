'use strict';

const { load } = require('./project');

try {
  const story = load(process.argv[2]);
  console.log('Сценарій валідний: ' + story.id);
} catch (error) {
  console.error('Помилка сценарію: ' + error.message);
  process.exitCode = 1;
}
