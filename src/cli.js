#!/usr/bin/env node

const { Command } = require('commander');
const path = require('path');
const fs = require('fs').promises;
const SkillOrchestrator = require('./index').SkillOrchestrator;

// Create CLI program
const program = new Command();

program
  .name('skill-orchestrator')
  .description('Intelligently select and orchestrate AI agent skills based on project requirements')
  .version('1.0.0');

// Initialize orchestrator
let orchestrator;

// Helper function to initialize
async function initializeOrchestrator() {
  if (!orchestrator) {
    orchestrator = new SkillOrchestrator();
    const initialized = await orchestrator.initialize();
    if (!initialized) {
      console.error('Failed to initialize orchestrator');
      process.exit(1);
    }
  }
  return orchestrator;
}

// Analyze command
program
  .command('analyze')
  .description('Analyze a project and recommend skills')
  .argument('<path>', 'Path to project directory')
  .option('-j, --json', 'Output results as JSON')
  .option('-d, --detailed', 'Show detailed analysis')
  .action(async (projectPath, options) => {
    try {
      await initializeOrchestrator();
      
      // Check if path exists
      const fullPath = path.resolve(projectPath);
      try {
        await fs.access(fullPath);
      } catch {
        console.error(`❌ Project path does not exist: ${fullPath}`);
        process.exit(1);
      }
      
      const results = await orchestrator.analyzeProject(fullPath);
      
      if (options.json) {
        console.log(JSON.stringify(results, null, 2));
      } else {
        displayResults(results, options.detailed);
      }
    } catch (error) {
      console.error(`❌ Error analyzing project: ${error.message}`);
      process.exit(1);
    }
  });

// Skills command
program
  .command('skills')
  .description('Manage and list available skills')
  .addCommand(
    new Command('list')
      .description('List all available skills')
      .option('-t, --type <type>', 'Filter by skill type')
      .option('-a, --agent <agent>', 'Filter by compatible agent')
      .option('-s, --search <query>', 'Search skills')
      .action(async (options) => {
        try {
          await initializeOrchestrator();
          const skills = orchestrator.listSkills();
          
          let filteredSkills = skills;
          
          // Apply filters
          if (options.type) {
            filteredSkills = filteredSkills.filter(skill => skill.type === options.type);
          }
          
          if (options.agent) {
            filteredSkills = filteredSkills.filter(skill => 
              skill.compatibility && 
              skill.compatibility.agents && 
              skill.compatibility.agents.includes(options.agent)
            );
          }
          
          if (options.search) {
            filteredSkills = filteredSkills.filter(skill => {
              const searchLower = options.search.toLowerCase();
              return (
                skill.name.toLowerCase().includes(searchLower) ||
                skill.description.toLowerCase().includes(searchLower) ||
                (skill.tags && skill.tags.some(tag => tag.toLowerCase().includes(searchLower)))
              );
            });
          }
          
          displaySkillsList(filteredSkills);
        } catch (error) {
          console.error(`❌ Error listing skills: ${error.message}`);
          process.exit(1);
        }
      })
  )
  .addCommand(
    new Command('show')
      .description('Show details for a specific skill')
      .argument('<skill-id>', 'Skill ID')
      .action(async (skillId) => {
        try {
          await initializeOrchestrator();
          const skill = orchestrator.getSkill(skillId);
          
          if (!skill) {
            console.error(`❌ Skill not found: ${skillId}`);
            process.exit(1);
          }
          
          displaySkillDetails(skill);
        } catch (error) {
          console.error(`❌ Error showing skill: ${error.message}`);
          process.exit(1);
        }
      })
  );

// Interactive command
program
  .command('interactive')
  .description('Start interactive mode for skill selection')
  .action(async () => {
    try {
      await initializeOrchestrator();
      await orchestrator.interactiveMode();
    } catch (error) {
      console.error(`❌ Error in interactive mode: ${error.message}`);
      process.exit(1);
    }
  });

// Helpers for displaying results
function displayResults(results, detailed = false) {
  const { analysis, recommendations } = results;
  
  console.log('\n📊 PROJECT ANALYSIS');
  console.log('==================');
  console.log(`Project Type: ${analysis.projectType || 'Unknown'}`);
  console.log(`Confidence: ${analysis.confidence || 'N/A'}`);
  console.log(`Detected Files: ${analysis.detectedFiles?.length || 0}`);
  
  if (detailed && analysis.filePatterns) {
    console.log('\nFile Patterns Detected:');
    analysis.filePatterns.forEach(pattern => {
      console.log(`  ✓ ${pattern}`);
    });
  }
  
  console.log('\n🎯 RECOMMENDED SKILLS');
  console.log('====================');
  
  if (!recommendations.skills || recommendations.skills.length === 0) {
    console.log('No skills recommended for this project type.');
  } else {
    recommendations.skills.forEach((skill, index) => {
      console.log(`\n${index + 1}. ${skill.name} (${skill.id})`);
      console.log(`   ${skill.description}`);
      console.log(`   Type: ${skill.type}`);
      console.log(`   Priority: ${skill.priority || 'medium'}`);
      
      if (detailed) {
        console.log(`   Repository: ${skill.repository || 'N/A'}`);
        if (skill.tags && skill.tags.length > 0) {
          console.log(`   Tags: ${skill.tags.join(', ')}`);
        }
      }
    });
  }
  
  if (recommendations.reasoning) {
    console.log('\n🤔 REASONING');
    console.log('===========');
    console.log(recommendations.reasoning);
  }
  
  console.log('\n💡 Next Steps:');
  console.log('   Use "skill-orchestrator skills show <id>" for skill details');
  console.log('   Use "skill-orchestrator interactive" for guided setup\n');
}

function displaySkillsList(skills) {
  if (skills.length === 0) {
    console.log('No skills found.');
    return;
  }
  
  console.log(`\n📚 Available Skills (${skills.length})`);
  console.log('===================================\n');
  
  skills.forEach((skill, index) => {
    console.log(`${index + 1}. ${skill.name} (${skill.id})`);
    console.log(`   ${skill.description}`);
    console.log(`   Type: ${skill.type} | Version: ${skill.version || 'latest'}`);
    
    if (skill.tags && skill.tags.length > 0) {
      console.log(`   Tags: ${skill.tags.slice(0, 3).join(', ')}${skill.tags.length > 3 ? '...' : ''}`);
    }
    console.log('');
  });
}

function displaySkillDetails(skill) {
  console.log('\n🔍 SKILL DETAILS');
  console.log('===============\n');
  
  console.log(`Name: ${skill.name}`);
  console.log(`ID: ${skill.id}`);
  console.log(`Version: ${skill.version || 'latest'}`);
  console.log(`Type: ${skill.type}`);
  console.log(`Description: ${skill.description}`);
  
  if (skill.repository) {
    console.log(`Repository: ${skill.repository}`);
  }
  
  if (skill.homepage) {
    console.log(`Homepage: ${skill.homepage}`);
  }
  
  console.log('\n📦 Installation:');
  if (skill.installation) {
    console.log(`  Method: ${skill.installation.method}`);
    if (skill.installation.command) {
      console.log(`  Command: ${skill.installation.command}`);
    }
    if (skill.installation.requirements && skill.installation.requirements.length > 0) {
      console.log(`  Requirements: ${skill.installation.requirements.join(', ')}`);
    }
  }
  
  console.log('\n🔄 Compatibility:');
  if (skill.compatibility) {
    if (skill.compatibility.agents && skill.compatibility.agents.length > 0) {
      console.log(`  Agents: ${skill.compatibility.agents.join(', ')}`);
    }
    if (skill.compatibility.platforms && skill.compatibility.platforms.length > 0) {
      console.log(`  Platforms: ${skill.compatibility.platforms.join(', ')}`);
    }
    if (skill.compatibility.nodeVersion) {
      console.log(`  Node.js: ${skill.compatibility.nodeVersion}`);
    }
  }
  
  console.log('\n🎯 Triggers:');
  if (skill.triggers && skill.triggers.length > 0) {
    skill.triggers.forEach(trigger => {
      console.log(`  • ${trigger.type}: ${trigger.pattern || 'always'}`);
    });
  } else {
    console.log('  None specified');
  }
  
  console.log('\n🔗 Dependencies:');
  if (skill.dependencies && skill.dependencies.length > 0) {
    skill.dependencies.forEach(dep => console.log(`  • ${dep}`));
  } else {
    console.log('  None');
  }
  
  console.log('\n🚫 Conflicts:');
  if (skill.conflicts && skill.conflicts.length > 0) {
    skill.conflicts.forEach(conflict => console.log(`  • ${conflict}`));
  } else {
    console.log('  None');
  }
  
  console.log('\n🏗️  Workflows:');
  if (skill.workflows && skill.workflows.length > 0) {
    skill.workflows.forEach(workflow => console.log(`  • ${workflow}`));
  } else {
    console.log('  None specified');
  }
  
  console.log('\n🏷️  Tags:');
  if (skill.tags && skill.tags.length > 0) {
    console.log(`  ${skill.tags.join(', ')}`);
  } else {
    console.log('  None');
  }
  
  console.log('');
}

// Add some help text
program.addHelpText('after', `
Examples:
  $ skill-orchestrator analyze ./my-project
  $ skill-orchestrator skills list --type design-ux
  $ skill-orchestrator skills show taste-skill
  $ skill-orchestrator interactive

Supported Skill Types:
  • development-methodology - Development frameworks and methodologies
  • design-ux              - Design and user experience skills
  • testing                - Testing and quality assurance skills
  • optimization           - Performance and optimization skills
  • utility                - General utility skills
  • specialized           - Domain-specific specialized skills
  • framework             - Comprehensive development frameworks
`);

module.exports = { program };