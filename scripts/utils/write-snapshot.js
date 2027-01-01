const fs = require('fs');
const { isDeepStrictEqual } = require('util');

// lastUpdated describes a change to this dataset, not the time CI ran.
function writeSnapshot(file, data) {
  let previous;
  try {
    previous = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    // A missing or malformed generated file can be rebuilt from the categories.
    if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error;
  }

  const { lastUpdated, ...content } = previous || {};
  const unchanged = typeof lastUpdated === 'string' &&
    Number.isFinite(Date.parse(lastUpdated)) && isDeepStrictEqual(content, data);
  const snapshot = { lastUpdated: unchanged ? lastUpdated : new Date().toISOString(), ...data };
  fs.writeFileSync(file, JSON.stringify(snapshot, null, 2));
  return snapshot;
}

module.exports = { writeSnapshot };
