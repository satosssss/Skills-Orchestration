#!/usr/bin/env node

const { program } = require('./cli');
const SkillRegistry = require('./skill-registry');
const ProjectAnalyzer = require('./project-analyzer');
const SkillRecommender = require('./skill-recommender');

/**
 * Skill Orchestrator class (standalone version for CLI)
 */
class SkillOrchestrator {
  constructor() {
    this.skillRegistry = new SkillRegistry();
    this.projectAnalyzer = new ProjectAnalyzer();
    this.skillRecommender = new SkillRecommender();
    
    console.log('🎭 Skill Orchestration Framework v1.0.0');
    console.log('========================================');
  }

  /**
   * Initialize the orchestrator
   */
  async initialize() {
    try {
      await this.skillRegistry.loadRegistry();
      console.log(`✅ Loaded ${this.skillRegistry.getSkillCount()} skills`);
      return true;
    } catch (error) {
      console.error(`❌ Failed to initialize: ${error.message}`);
      return false;
    }
  }

  /**
   * Analyze a project and recommend skills
   * @param {string} projectPath - Path to the project
   * @returns {Object} Analysis results
   */
  async analyzeProject(projectPath) {
    console.log(`🔍 Analyzing project: ${projectPath}`);
    
    const analysis = await this.projectAnalyzer.analyze(projectPath);
    const recommendations = await this.skillRecommender.recommend(
      analysis,
      this.skillRegistry
    );

    return {
      analysis,
      recommendations,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * List all available skills
   * @returns {Array} List of skills
   */
  listSkills() {
    return this.skillRegistry.getAllSkills();
  }

  /**
   * Get skill by ID
   * @param {string} skillId - Skill ID
   * @returns {Object|null} Skill object or null
   */
  getSkill(skillId) {
    return this.skillRegistry.getSkill(skillId);
  }

  /**
   * Interactive mode for skill selection
   */
  async interactiveMode() {
    console.log('🤖 Starting interactive mode...');
    console.log('This will guide you through project analysis and skill selection.');
    
    // TODO: Implement interactive prompts
    console.log('Interactive mode coming soon!');
  }
}

// Main CLI entry point
async function main() {
  const orchestrator = new SkillOrchestrator();
  const initialized = await orchestrator.initialize();
  
  if (!initialized) {
    console.error('Failed to initialize orchestrator');
    process.exit(1);
  }
  
  program.parse(process.argv);
}

// Run if this file is executed directly
if (require.main === module) {
  main().catch(error => {
    console.error(`Fatal error: ${error.message}`);
    console.error(error.stack);
    process.exit(1);
  });
}

module.exports = { SkillOrchestrator, main };