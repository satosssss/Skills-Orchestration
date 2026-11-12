#!/usr/bin/env node

/**
 * Setup script for Skill Orchestration Framework
 * Makes the system ready for production use
 */

const fs = require('fs').promises;
const path = require('path');
const { execSync } = require('child_process');

console.log('⚙️  Setting up Skill Orchestration Framework for production...');
console.log('===========================================================\n');

async function setup() {
  try {
    // 1. Verify dependencies are installed
    console.log('1. Checking dependencies...');
    try {
      execSync('npm list', { stdio: 'pipe' });
      console.log('✅ Dependencies installed\n');
    } catch {
      console.log('⚠️  Installing dependencies...');
      execSync('npm install', { stdio: 'inherit' });
      console.log('✅ Dependencies installed\n');
    }

    // 2. Create global symlink for CLI
    console.log('2. Setting up CLI...');
    try {
      execSync('npm link', { stdio: 'pipe' });
      console.log('✅ CLI installed globally as "skill-orchestrator"\n');
    } catch (error) {
      console.log('⚠️  CLI setup warning (may need admin):', error.message);
      console.log('   You can still use: node src/cli-entry.js\n');
    }

    // 3. Verify configuration files
    console.log('3. Verifying configuration...');
    const configFiles = [
      'config/skill-registry.json',
      'config/skill-schema.json',
      'package.json'
    ];
    
    for (const file of configFiles) {
      try {
        await fs.access(path.join(__dirname, file));
        console.log(`   ✓ ${file}`);
      } catch {
        console.log(`   ✗ ${file} - MISSING`);
        process.exit(1);
      }
    }
    console.log('✅ Configuration verified\n');

    // 4. Test the system
    console.log('4. Running system tests...');
    try {
      const { SkillOrchestrator } = require('./src/index');
      const orchestrator = new SkillOrchestrator();
      const initialized = await orchestrator.initialize();
      
      if (!initialized) {
        throw new Error('Failed to initialize orchestrator');
      }
      
      console.log(`   ✓ System initialized with ${orchestrator.skillRegistry.getSkillCount()} skills`);
      
      // Quick test
      const skills = orchestrator.listSkills();
      if (skills.length > 0) {
        console.log(`   ✓ Skill registry loaded: ${skills.length} skills`);
      } else {
        throw new Error('No skills loaded');
      }
      
      console.log('✅ System tests passed\n');
    } catch (error) {
      console.error(`❌ System test failed: ${error.message}`);
      console.error(error.stack);
      process.exit(1);
    }

    // 5. Create example projects if they don't exist
    console.log('5. Setting up examples...');
    const examplesDir = path.join(__dirname, 'examples');
    try {
      await fs.access(examplesDir);
      console.log('   ✓ Examples directory exists');
    } catch {
      console.log('   ⚠️ Creating examples directory...');
      await fs.mkdir(examplesDir, { recursive: true });
    }
    
    // Create web project example
    const webProjectDir = path.join(examplesDir, 'web-project');
    try {
      await fs.access(webProjectDir);
      console.log('   ✓ Web project example exists');
    } catch {
      console.log('   ⚠️ Creating web project example...');
      await fs.mkdir(webProjectDir, { recursive: true });
      
      await fs.writeFile(
        path.join(webProjectDir, 'package.json'),
        JSON.stringify({
          name: "example-web-app",
          version: "1.0.0",
          dependencies: {
            "react": "^18.0.0"
          }
        }, null, 2)
      );
      
      await fs.writeFile(
        path.join(webProjectDir, 'index.html'),
        '<!DOCTYPE html><html><head><title>Example App</title></head><body><div id="root"></div></body></html>'
      );
      
      await fs.writeFile(
        path.join(webProjectDir, 'app.js'),
        'console.log("Hello World");'
      );
    }
    
    console.log('✅ Examples ready\n');

    // 6. Show usage instructions
    console.log('🎉 SETUP COMPLETED SUCCESSFULLY!\n');
    console.log('USAGE INSTRUCTIONS:');
    console.log('===================');
    console.log('\n1. Global CLI (if linked successfully):');
    console.log('   skill-orchestrator analyze ./your-project');
    console.log('   skill-orchestrator skills list');
    console.log('   skill-orchestrator skills show taste-skill');
    
    console.log('\n2. Local usage:');
    console.log('   node src/cli-entry.js analyze ./your-project');
    console.log('   npm run cli -- analyze ./your-project');
    
    console.log('\n3. Programmatic usage:');
    console.log('   const { SkillOrchestrator } = require("./src/index");');
    console.log('   const orchestrator = new SkillOrchestrator();');
    console.log('   await orchestrator.initialize();');
    console.log('   const results = await orchestrator.analyzeProject("./your-project");');
    
    console.log('\n4. Quick test:');
    console.log('   npm run demo');
    
    console.log('\n5. Add your own skills:');
    console.log('   Edit config/skill-registry.json to add new skills');
    console.log('   Follow schema in config/skill-schema.json');
    
    console.log('\n📚 Supported skills include:');
    console.log('   • GSD Core (framework)');
    console.log('   • Taste Skill (design-ux)');
    console.log('   • Superpowers (development-methodology)');
    console.log('   • Headroom (optimization)');
    console.log('   • Agent Skills (development-methodology)');
    console.log('   • Webapp Testing (testing)');
    
    console.log('\n🚀 Ready for your official project!');

  } catch (error) {
    console.error(`❌ Setup failed: ${error.message}`);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run setup
if (require.main === module) {
  setup();
}

module.exports = { setup };