#!/usr/bin/env node

const { SkillOrchestrator } = require('../src/index');

/**
 * Demonstration script for Skill Orchestration Framework
 */
async function runDemo() {
  console.log('🎭 SKILL ORCHESTRATION FRAMEWORK DEMO');
  console.log('=====================================\n');
  
  try {
    // Initialize orchestrator
    console.log('1. Initializing Skill Orchestrator...');
    const orchestrator = new SkillOrchestrator();
    const initialized = await orchestrator.initialize();
    
    if (!initialized) {
      console.error('❌ Failed to initialize orchestrator');
      return;
    }
    
    console.log('✅ Skill orchestrator initialized successfully\n');
    
    // List all skills
    console.log('2. Listing available skills...');
    const skills = orchestrator.listSkills();
    console.log(`   Total skills: ${skills.length}`);
    
    // Show skill categories
    const skillTypes = {};
    skills.forEach(skill => {
      skillTypes[skill.type] = (skillTypes[skill.type] || 0) + 1;
    });
    
    console.log('   Skill categories:');
    Object.entries(skillTypes).forEach(([type, count]) => {
      console.log(`     • ${type}: ${count} skill(s)`);
    });
    
    // Analyze web project
    console.log('\n3. Analyzing web project example...');
    const webProjectPath = './examples/web-project';
    const webAnalysis = await orchestrator.analyzeProject(webProjectPath);
    
    console.log(`   Project Type: ${webAnalysis.analysis.projectTypeName}`);
    console.log(`   Confidence: ${Math.round(webAnalysis.analysis.confidence * 100)}%`);
    console.log(`   Recommended Skills: ${webAnalysis.recommendations.skills.length}`);
    
    webAnalysis.recommendations.skills.forEach((skill, index) => {
      console.log(`     ${index + 1}. ${skill.name} (${skill.priority})`);
    });
    
    // Analyze CLI project
    console.log('\n4. Analyzing CLI project example...');
    const cliProjectPath = './examples/cli-project';
    const cliAnalysis = await orchestrator.analyzeProject(cliProjectPath);
    
    console.log(`   Project Type: ${cliAnalysis.analysis.projectTypeName}`);
    console.log(`   Confidence: ${Math.round(cliAnalysis.analysis.confidence * 100)}%`);
    console.log(`   Recommended Skills: ${cliAnalysis.recommendations.skills.length}`);
    
    cliAnalysis.recommendations.skills.forEach((skill, index) => {
      console.log(`     ${index + 1}. ${skill.name} (${skill.priority})`);
    });
    
    // Show skill details example
    console.log('\n5. Example skill details...');
    const tasteSkill = orchestrator.getSkill('taste-skill');
    if (tasteSkill) {
      console.log(`   Skill: ${tasteSkill.name}`);
      console.log(`   Type: ${tasteSkill.type}`);
      console.log(`   Description: ${tasteSkill.description.substring(0, 80)}...`);
      console.log(`   Triggers: ${tasteSkill.triggers?.length || 0} trigger(s)`);
    }
    
    console.log('\n🎉 DEMO COMPLETED SUCCESSFULLY!');
    console.log('\nNext steps:');
    console.log('  • Run "node src/index.js analyze ./examples/web-project" for detailed analysis');
    console.log('  • Run "node src/index.js skills list" to see all available skills');
    console.log('  • Run "node src/index.js skills show taste-skill" for skill details');
    console.log('  • Run "node src/index.js interactive" for guided setup (coming soon)');
    
  } catch (error) {
    console.error(`❌ Demo failed: ${error.message}`);
    console.error(error.stack);
  }
}

// Run demo if this file is executed directly
if (require.main === module) {
  runDemo();
}

module.exports = { runDemo };