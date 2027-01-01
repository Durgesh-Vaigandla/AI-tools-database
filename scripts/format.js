const fs = require('fs');
const path = require('path');
const { writeSnapshot } = require('./utils/write-snapshot');
const {
  readCategoryData,
  readCategoryTools,
  writeCategoryTools
} = require('./utils/category-tools');
const { updateReadmeStats, updateWebStats } = require('./utils/readme-stats');

function formatJSONFiles() {
  const toolsDir = path.join(__dirname, '../data/tools');
  const categories = fs.readdirSync(toolsDir)
    .filter(file => file.endsWith('.json'))
    .map(file => file.replace('.json', ''));

  console.log('🔧 Formatting JSON files...\n');

  let totalFiles = 0;
  let totalTools = 0;

  categories.forEach(category => {
    const filePath = path.join(toolsDir, `${category}.json`);

    if (fs.existsSync(filePath)) {
      try {
        const parsedData = readCategoryData(filePath);
        const tools = readCategoryTools(filePath);

        // Sort tools by name
        tools.sort((a, b) => a.name.localeCompare(b.name));

        // Preserve source shape while writing sorted tools
        writeCategoryTools(filePath, parsedData, tools);

        totalFiles++;
        totalTools += tools.length;

        console.log(`✅ ${category}.json: ${tools.length} tools formatted`);

      } catch (error) {
        console.error(`❌ Error formatting ${category}.json:`, error.message);
      }
    }
  });

  // Build the current catalog before generateStats copies it to web/ and docs/.
  const { aggregateTools } = require('./aggregate');
  aggregateTools();

  console.log(`\n📊 Formatting Summary:`);
  console.log(`   Files formatted: ${totalFiles}`);
  console.log(`   Total tools: ${totalTools}`);
  console.log('\n🎉 Formatting completed!');
}

function generateStats() {
  const toolsDir = path.join(__dirname, '../data/tools');
  const stats = {
    totalTools: 0,
    totalCategories: 0,
    categories: {},
    featured: 0,
    popular: 0,
    new: 0,
    pricing: {
      Free: 0,
      Freemium: 0,
      Paid: 0,
      Subscription: 0
    }
  };

  if (fs.existsSync(toolsDir)) {
    const categoryFiles = fs.readdirSync(toolsDir)
      .filter(file => file.endsWith('.json'));

    categoryFiles.forEach(file => {
      const category = file.replace('.json', '');
      const filePath = path.join(toolsDir, file);

      try {
        const tools = readCategoryTools(filePath);
        stats.categories[category] = tools.length;
        stats.totalTools += tools.length;

        tools.forEach(tool => {
          if (tool.featured) stats.featured++;
          if (tool.popular) stats.popular++;
          if (tool.new) stats.new++;
          if (stats.pricing[tool.pricing] !== undefined) {
            stats.pricing[tool.pricing]++;
          }
        });
      } catch (error) {
        console.error(`Error reading ${file}:`, error.message);
      }
    });
  }

  stats.totalCategories = Object.keys(stats.categories).length;

  const statsPath = path.join(__dirname, '../data/stats.json');
  const snapshot = writeSnapshot(statsPath, stats);
  updateReadmeStats(snapshot);
  updateWebStats(snapshot);

  console.log('📊 Stats generated:', snapshot);
  return snapshot;
}

// CLI usage
if (require.main === module) {
  const command = process.argv[2];

  if (command === 'stats') {
    generateStats();
  } else {
    formatJSONFiles();
    generateStats();
  }
}

module.exports = { formatJSONFiles, generateStats };