const fs = require('fs').promises;
const path = require('path');

/**
 * Skill Registry - Manages the catalog of available AI agent skills
 */
class SkillRegistry {
  constructor() {
    this.skills = new Map();
    this.registryPath = path.join(__dirname, '../config/skill-registry.json');
    this.schemaPath = path.join(__dirname, '../config/skill-schema.json');
  }

  /**
   * Load the skill registry from configuration
   */
  async loadRegistry() {
    try {
      const data = await fs.readFile(this.registryPath, 'utf8');
      const registry = JSON.parse(data);
      
      // Validate registry structure
      if (!registry.skills || !Array.isArray(registry.skills)) {
        throw new Error('Invalid registry format: skills array missing');
      }

      // Load skills into map
      this.skills.clear();
      registry.skills.forEach(skill => {
        this.validateSkill(skill);
        this.skills.set(skill.id, skill);
      });

      console.log(`📚 Registry loaded: ${registry.version} with ${this.skills.size} skills`);
    } catch (error) {
      console.error(`Failed to load skill registry: ${error.message}`);
      throw error;
    }
  }

  /**
   * Validate a skill object against schema
   * @param {Object} skill - Skill object to validate
   */
  validateSkill(skill) {
    // Basic validation
    if (!skill.id || typeof skill.id !== 'string') {
      throw new Error(`Skill missing or invalid id: ${JSON.stringify(skill)}`);
    }

    if (!skill.name || typeof skill.name !== 'string') {
      throw new Error(`Skill ${skill.id} missing name`);
    }

    if (!skill.type || typeof skill.type !== 'string') {
      throw new Error(`Skill ${skill.id} missing type`);
    }

    if (!skill.description || typeof skill.description !== 'string') {
      throw new Error(`Skill ${skill.id} missing description`);
    }

    // Validate ID format (kebab-case)
    const idRegex = /^[a-z0-9]+(-[a-z0-9]+)*$/;
    if (!idRegex.test(skill.id)) {
      throw new Error(`Skill ID ${skill.id} must be in kebab-case format`);
    }

    // Validate skill type
    const validTypes = [
      'development-methodology',
      'design-ux',
      'testing',
      'optimization',
      'utility',
      'specialized',
      'framework'
    ];
    
    if (!validTypes.includes(skill.type)) {
      throw new Error(`Skill ${skill.id} has invalid type: ${skill.type}`);
    }
  }

  /**
   * Get a skill by ID
   * @param {string} skillId - Skill ID
   * @returns {Object|null} Skill object or null if not found
   */
  getSkill(skillId) {
    return this.skills.get(skillId) || null;
  }

  /**
   * Get all skills
   * @returns {Array} Array of all skill objects
   */
  getAllSkills() {
    return Array.from(this.skills.values());
  }

  /**
   * Get skills by type
   * @param {string} type - Skill type
   * @returns {Array} Skills of the specified type
   */
  getSkillsByType(type) {
    return this.getAllSkills().filter(skill => skill.type === type);
  }

  /**
   * Get skills compatible with a specific agent
   * @param {string} agent - Agent name
   * @returns {Array} Compatible skills
   */
  getSkillsByAgent(agent) {
    return this.getAllSkills().filter(skill => {
      if (!skill.compatibility || !skill.compatibility.agents) {
        return false;
      }
      return skill.compatibility.agents.includes(agent);
    });
  }

  /**
   * Get skills for a specific project type
   * @param {string} projectType - Project type
   * @returns {Array} Skills triggered by this project type
   */
  getSkillsForProjectType(projectType) {
    return this.getAllSkills().filter(skill => {
      if (!skill.triggers) return false;
      
      return skill.triggers.some(trigger => {
        if (trigger.type === 'project-type') {
          try {
            const regex = new RegExp(trigger.pattern, 'i');
            return regex.test(projectType);
          } catch (error) {
            // If pattern is not valid regex, do simple string match
            return trigger.pattern.toLowerCase() === projectType.toLowerCase();
          }
        }
        return false;
      });
    });
  }

  /**
   * Get skills for file patterns
   * @param {Array} filePaths - Array of file paths
   * @returns {Array} Skills triggered by file patterns
   */
  getSkillsForFiles(filePaths) {
    const matchedSkills = new Set();
    
    filePaths.forEach(filePath => {
      this.getAllSkills().forEach(skill => {
        if (!skill.triggers) return;
        
        skill.triggers.forEach(trigger => {
          if (trigger.type === 'file-pattern' && trigger.pattern) {
            try {
              const regex = new RegExp(trigger.pattern);
              if (regex.test(filePath)) {
                matchedSkills.add(skill);
              }
            } catch (error) {
              // Invalid regex pattern, skip
              console.warn(`Invalid regex pattern in skill ${skill.id}: ${trigger.pattern}`);
            }
          }
        });
      });
    });
    
    return Array.from(matchedSkills);
  }

  /**
   * Get number of skills in registry
   * @returns {number} Skill count
   */
  getSkillCount() {
    return this.skills.size;
  }

  /**
   * Add a new skill to the registry
   * @param {Object} skill - Skill object
   * @returns {boolean} Success status
   */
  async addSkill(skill) {
    try {
      this.validateSkill(skill);
      
      if (this.skills.has(skill.id)) {
        throw new Error(`Skill with ID ${skill.id} already exists`);
      }
      
      this.skills.set(skill.id, skill);
      await this.saveRegistry();
      return true;
    } catch (error) {
      console.error(`Failed to add skill: ${error.message}`);
      return false;
    }
  }

  /**
   * Remove a skill from the registry
   * @param {string} skillId - Skill ID to remove
   * @returns {boolean} Success status
   */
  async removeSkill(skillId) {
    if (!this.skills.has(skillId)) {
      console.warn(`Skill ${skillId} not found in registry`);
      return false;
    }
    
    this.skills.delete(skillId);
    await this.saveRegistry();
    return true;
  }

  /**
   * Update an existing skill
   * @param {string} skillId - Skill ID
   * @param {Object} updates - Skill updates
   * @returns {boolean} Success status
   */
  async updateSkill(skillId, updates) {
    if (!this.skills.has(skillId)) {
      throw new Error(`Skill ${skillId} not found in registry`);
    }
    
    const existingSkill = this.skills.get(skillId);
    const updatedSkill = { ...existingSkill, ...updates, id: skillId };
    
    this.validateSkill(updatedSkill);
    this.skills.set(skillId, updatedSkill);
    await this.saveRegistry();
    
    return true;
  }

  /**
   * Save the registry to disk
   */
  async saveRegistry() {
    try {
      const registry = {
        version: '1.0.0',
        skills: this.getAllSkills(),
        lastUpdated: new Date().toISOString()
      };
      
      await fs.writeFile(
        this.registryPath,
        JSON.stringify(registry, null, 2),
        'utf8'
      );
      
      console.log(`✅ Registry saved with ${this.skills.size} skills`);
    } catch (error) {
      console.error(`Failed to save registry: ${error.message}`);
      throw error;
    }
  }

  /**
   * Search skills by query
   * @param {string} query - Search query
   * @returns {Array} Matching skills
   */
  searchSkills(query) {
    const lowercaseQuery = query.toLowerCase();
    
    return this.getAllSkills().filter(skill => {
      // Search in name, description, and tags
      if (skill.name.toLowerCase().includes(lowercaseQuery)) return true;
      if (skill.description.toLowerCase().includes(lowercaseQuery)) return true;
      if (skill.tags && skill.tags.some(tag => tag.toLowerCase().includes(lowercaseQuery))) return true;
      return false;
    });
  }

  /**
   * Get skill dependencies
   * @param {string} skillId - Skill ID
   * @returns {Array} Dependency skill IDs
   */
  getSkillDependencies(skillId) {
    const skill = this.getSkill(skillId);
    if (!skill) return [];
    
    return skill.dependencies || [];
  }

  /**
   * Get skill conflicts
   * @param {string} skillId - Skill ID
   * @returns {Array} Conflicting skill IDs
   */
  getSkillConflicts(skillId) {
    const skill = this.getSkill(skillId);
    if (!skill) return [];
    
    return skill.conflicts || [];
  }
}

module.exports = SkillRegistry;