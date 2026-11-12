/**
 * Main exports for Skill Orchestration Framework
 */

const SkillRegistry = require('./skill-registry');
const ProjectAnalyzer = require('./project-analyzer');
const SkillRecommender = require('./skill-recommender');

/**
 * Skill Orchestrator class
 */
class SkillOrchestrator {
  constructor() {
    this.skillRegistry = new SkillRegistry();
    this.projectAnalyzer = new ProjectAnalyzer();
    this.skillRecommender = new SkillRecommender();
  }

  /**
   * Initialize the orchestrator
   */
  async initialize() {
    try {
      await this.skillRegistry.loadRegistry();
      return true;
    } catch (error) {
      console.error(`❌ Failed to initialize: ${error.message}`);
      return false;
    }
  }

  /**
   * Analyze a project and recommend skills
   */
  async analyzeProject(projectPath) {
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
   */
  listSkills() {
    return this.skillRegistry.getAllSkills();
  }

  /**
   * Get skill by ID
   */
  getSkill(skillId) {
    return this.skillRegistry.getSkill(skillId);
  }

  /**
   * Interactive mode for skill selection
   */
  async interactiveMode() {
    console.log('🤖 Interactive mode coming soon!');
    // TODO: Implement interactive prompts
    return { status: 'coming-soon' };
  }
}

// Export for programmatic use
module.exports = {
  SkillOrchestrator,
  SkillRegistry,
  ProjectAnalyzer,
  SkillRecommender
};