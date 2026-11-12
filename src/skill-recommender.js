/**
 * Skill Recommender - Recommends appropriate skills based on project analysis
 */
class SkillRecommender {
  constructor() {
    // Project type to skill type mapping with priorities
    this.projectTypeMapping = {
      'web-frontend': {
        primary: ['design-ux', 'framework'],
        secondary: ['testing', 'optimization'],
        excluded: []
      },
      'web-backend': {
        primary: ['development-methodology', 'framework'],
        secondary: ['testing', 'utility'],
        excluded: ['design-ux']
      },
      'cli-tool': {
        primary: ['development-methodology', 'utility'],
        secondary: ['testing'],
        excluded: ['design-ux']
      },
      'mobile-app': {
        primary: ['framework', 'development-methodology'],
        secondary: ['testing', 'design-ux'],
        excluded: []
      },
      'data-science': {
        primary: ['specialized', 'utility'],
        secondary: ['framework'],
        excluded: ['design-ux']
      },
      'desktop-app': {
        primary: ['framework', 'development-methodology'],
        secondary: ['testing'],
        excluded: ['design-ux']
      },
      'library-package': {
        primary: ['development-methodology', 'utility'],
        secondary: ['testing'],
        excluded: ['design-ux']
      },
      'unknown': {
        primary: ['framework', 'development-methodology'],
        secondary: ['utility'],
        excluded: []
      }
    };

    // Skill compatibility rules
    this.compatibilityRules = {
      // Skills that work well together
      'compatiblePairs': [
        ['gsd-core', 'agent-skills'],
        ['taste-skill', 'webapp-testing'],
        ['superpowers', 'headroom']
      ],
      
      // Skills that conflict with each other
      'conflictingPairs': [
        // No conflicts in current registry
      ],
      
      // Skill dependencies
      'dependencies': {
        // 'some-skill': ['required-skill-1', 'required-skill-2']
      }
    };

    // Priority scoring weights
    this.scoringWeights = {
      typeMatch: 10,
      triggerMatch: 8,
      agentCompatibility: 5,
      workflowMatch: 3,
      popularity: 1
    };
  }

  /**
   * Recommend skills based on project analysis
   * @param {Object} analysis - Project analysis results
   * @param {SkillRegistry} skillRegistry - Skill registry instance
   * @returns {Promise<Object>} Recommendation results
   */
  async recommend(analysis, skillRegistry) {
    try {
      console.log(`🎯 Generating skill recommendations for: ${analysis.projectTypeName}`);
      
      // Get all available skills
      const allSkills = skillRegistry.getAllSkills();
      
      // Get project-specific mapping
      const mapping = this.projectTypeMapping[analysis.projectType] || this.projectTypeMapping.unknown;
      
      // Filter and score skills
      const scoredSkills = await this.scoreSkills(
        allSkills,
        analysis,
        mapping,
        skillRegistry
      );
      
      // Apply compatibility rules
      const compatibleSkills = this.applyCompatibilityRules(scoredSkills, skillRegistry);
      
      // Sort by score and select top recommendations
      const recommendations = this.selectTopRecommendations(compatibleSkills);
      
      // Generate reasoning
      const reasoning = this.generateReasoning(recommendations, analysis, mapping);
      
      return {
        skills: recommendations,
        reasoning,
        mapping,
        totalConsidered: scoredSkills.length,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error(`❌ Skill recommendation failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Score skills based on project analysis
   */
  async scoreSkills(allSkills, analysis, mapping, skillRegistry) {
    const scoredSkills = [];
    
    for (const skill of allSkills) {
      let score = 0;
      const reasons = [];
      
      // 1. Type matching (primary importance)
      if (mapping.primary.includes(skill.type)) {
        score += this.scoringWeights.typeMatch * 2;
        reasons.push(`Primary type match (${skill.type})`);
      } else if (mapping.secondary.includes(skill.type)) {
        score += this.scoringWeights.typeMatch;
        reasons.push(`Secondary type match (${skill.type})`);
      } else if (mapping.excluded.includes(skill.type)) {
        score -= this.scoringWeights.typeMatch * 3;
        reasons.push(`Excluded type (${skill.type})`);
      }
      
      // 2. Trigger matching
      if (skill.triggers) {
        const triggerMatches = this.checkTriggers(skill.triggers, analysis);
        if (triggerMatches > 0) {
          score += this.scoringWeights.triggerMatch * triggerMatches;
          reasons.push(`Matched ${triggerMatches} trigger(s)`);
        }
      }
      
      // 3. File pattern matching (if available)
      if (analysis.filePatterns && skill.triggers) {
        const fileTriggers = skill.triggers.filter(t => t.type === 'file-pattern');
        if (fileTriggers.length > 0) {
          // Check if any file patterns match
          // This is simplified - would need actual file checking
          reasons.push(`Has file pattern triggers`);
        }
      }
      
      // 4. Workflow matching
      if (skill.workflows && analysis.filePatterns) {
        // Simple workflow matching based on file patterns
        const workflowMatch = this.checkWorkflowMatch(skill.workflows, analysis.filePatterns);
        if (workflowMatch) {
          score += this.scoringWeights.workflowMatch;
          reasons.push(`Workflow compatible`);
        }
      }
      
      // 5. Basic popularity/version scoring
      if (skill.version && skill.version !== 'latest') {
        score += this.scoringWeights.popularity;
        reasons.push(`Has specific version (${skill.version})`);
      }
      
      // Ensure minimum score
      score = Math.max(1, score);
      
      // Determine priority
      const priority = this.scoreToPriority(score);
      
      scoredSkills.push({
        ...skill,
        score,
        priority,
        reasons,
        rawScore: score
      });
    }
    
    return scoredSkills;
  }

  /**
   * Check skill triggers against analysis
   */
  checkTriggers(triggers, analysis) {
    let matches = 0;
    
    for (const trigger of triggers) {
      if (trigger.type === 'project-type' && trigger.pattern) {
        try {
          const regex = new RegExp(trigger.pattern, 'i');
          if (regex.test(analysis.projectType) || regex.test(analysis.projectTypeName)) {
            matches++;
          }
        } catch {
          // If pattern is not valid regex, do simple string match
          if (analysis.projectType.toLowerCase().includes(trigger.pattern.toLowerCase()) ||
              analysis.projectTypeName.toLowerCase().includes(trigger.pattern.toLowerCase())) {
            matches++;
          }
        }
      }
    }
    
    return matches;
  }

  /**
   * Check workflow compatibility
   */
  checkWorkflowMatch(skillWorkflows, filePatterns) {
    // Simple matching based on common patterns
    const workflowMapping = {
      'web-development': ['Configuration', 'Source Code', 'Assets'],
      'testing-pipeline': ['Test Files'],
      'design-system': ['Assets', 'Source Code'],
      'deployment': ['Build Scripts', 'Configuration']
    };
    
    for (const workflow of skillWorkflows) {
      const requiredPatterns = workflowMapping[workflow];
      if (requiredPatterns) {
        const hasAllPatterns = requiredPatterns.every(pattern => 
          filePatterns.includes(pattern)
        );
        if (hasAllPatterns) {
          return true;
        }
      }
    }
    
    return false;
  }

  /**
   * Convert score to priority level
   */
  scoreToPriority(score) {
    if (score >= 20) return 'high';
    if (score >= 10) return 'medium';
    return 'low';
  }

  /**
   * Apply compatibility rules to scored skills
   */
  applyCompatibilityRules(scoredSkills, skillRegistry) {
    const compatibleSkills = [...scoredSkills];
    
    // Check for compatible pairs
    for (const [skillId1, skillId2] of this.compatibilityRules.compatiblePairs) {
      const skill1 = compatibleSkills.find(s => s.id === skillId1);
      const skill2 = compatibleSkills.find(s => s.id === skillId2);
      
      if (skill1 && skill2) {
        // Boost scores for compatible pairs
        skill1.score += 5;
        skill2.score += 5;
        skill1.reasons.push(`Compatible with ${skill2.name}`);
        skill2.reasons.push(`Compatible with ${skill1.name}`);
      }
    }
    
    // Check for conflicting pairs
    for (const [skillId1, skillId2] of this.compatibilityRules.conflictingPairs) {
      const skill1 = compatibleSkills.find(s => s.id === skillId1);
      const skill2 = compatibleSkills.find(s => s.id === skillId2);
      
      if (skill1 && skill2) {
        // Lower scores for conflicting pairs
        skill1.score -= 10;
        skill2.score -= 10;
        skill1.reasons.push(`Conflicts with ${skill2.name}`);
        skill2.reasons.push(`Conflicts with ${skill1.name}`);
      }
    }
    
    // Check skill dependencies
    for (const skill of compatibleSkills) {
      const dependencies = skillRegistry.getSkillDependencies(skill.id);
      if (dependencies.length > 0) {
        // Check if dependencies are available
        const missingDeps = dependencies.filter(depId => 
          !compatibleSkills.some(s => s.id === depId)
        );
        
        if (missingDeps.length > 0) {
          // Lower score for missing dependencies
          skill.score -= missingDeps.length * 3;
          skill.reasons.push(`Missing dependencies: ${missingDeps.join(', ')}`);
        } else {
          // Boost score for having all dependencies
          skill.score += 2;
          skill.reasons.push(`All dependencies available`);
        }
      }
    }
    
    return compatibleSkills;
  }

  /**
   * Select top recommendations
   */
  selectTopRecommendations(scoredSkills) {
    // Filter out skills with negative scores
    const positiveSkills = scoredSkills.filter(skill => skill.score > 0);
    
    // Sort by score (descending)
    positiveSkills.sort((a, b) => b.score - a.score);
    
    // Select top skills (limit to 5 for now)
    const topSkills = positiveSkills.slice(0, 5);
    
    // Normalize scores for display
    const maxScore = Math.max(...topSkills.map(s => s.score));
    
    return topSkills.map(skill => ({
      id: skill.id,
      name: skill.name,
      description: skill.description,
      type: skill.type,
      priority: skill.priority,
      score: skill.score,
      normalizedScore: maxScore > 0 ? Math.round((skill.score / maxScore) * 100) : 0,
      reasons: skill.reasons,
      repository: skill.repository,
      tags: skill.tags || []
    }));
  }

  /**
   * Generate reasoning for recommendations
   */
  generateReasoning(recommendations, analysis, mapping) {
    if (recommendations.length === 0) {
      return `No suitable skills found for ${analysis.projectTypeName} project.`;
    }
    
    const primaryTypes = mapping.primary.join(', ');
    const secondaryTypes = mapping.secondary.join(', ') || 'none';
    
    let reasoning = `Based on your ${analysis.projectTypeName} project (${analysis.projectType}), `;
    reasoning += `we recommend skills focused on ${primaryTypes}. `;
    
    if (secondaryTypes !== 'none') {
      reasoning += `Secondary considerations include ${secondaryTypes}. `;
    }
    
    if (analysis.confidence < 0.5) {
      reasoning += `Note: Project type detection had low confidence (${Math.round(analysis.confidence * 100)}%), `;
      reasoning += `so recommendations may need adjustment.`;
    }
    
    reasoning += `\n\nTop recommendations:\n`;
    
    recommendations.forEach((skill, index) => {
      reasoning += `\n${index + 1}. ${skill.name} (${skill.normalizedScore}% match): ${skill.description}\n`;
      reasoning += `   Why: ${skill.reasons.slice(0, 2).join('; ')}`;
    });
    
    return reasoning;
  }

  /**
   * Get recommended skill combinations
   */
  getSkillCombinations(recommendations, skillRegistry) {
    const combinations = [];
    
    if (recommendations.length < 2) {
      return combinations;
    }
    
    // Try to find complementary skill pairs
    for (let i = 0; i < recommendations.length; i++) {
      for (let j = i + 1; j < recommendations.length; j++) {
        const skill1 = recommendations[i];
        const skill2 = recommendations[j];
        
        // Check if skills are complementary (different types)
        if (skill1.type !== skill2.type) {
          // Check for conflicts
          const conflicts1 = skillRegistry.getSkillConflicts(skill1.id);
          const conflicts2 = skillRegistry.getSkillConflicts(skill2.id);
          
          if (!conflicts1.includes(skill2.id) && !conflicts2.includes(skill1.id)) {
            combinations.push({
              skills: [skill1, skill2],
              description: `Combines ${skill1.type} with ${skill2.type}`,
              compatibility: 'good'
            });
          }
        }
      }
    }
    
    return combinations;
  }
}

module.exports = SkillRecommender;