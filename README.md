# Skill Orchestration Framework

A unified system that intelligently selects and orchestrates multiple AI agent skills based on project requirements, allowing skills to work together in coordinated workflows.

## Features

- **AI-assisted project analysis** with rule-based fallback
- **Hybrid skill loading** (core + dynamic project-specific)
- **Orchestrated workflows** with skill coordination
- **Skill combination support** for complementary functionality
- **Interactive prompt-based** user interface
- **Support for skills** from diverse GitHub repositories

## Architecture

```mermaid
graph TD
    A[New Project] --> B[Project Analyzer]
    B --> C{File Patterns Detected?}
    C -->|Yes| D[Rule-Based Classification]
    C -->|No/Ambiguous| E[AI Assistant Analysis]
    D --> F[Skill Recommendation]
    E --> F
    F --> G[Skill Loader]
    G --> H[Core Skills<br/>Always Loaded]
    G --> I[Project-Specific Skills<br/>Loaded Dynamically]
    H --> J[Workflow Orchestrator]
    I --> J
    J --> K[Skill Composition Engine]
    K --> L[Execute Coordinated Pipeline]
    L --> M[Project Output]
```

## Installation

```bash
npm install -g skill-orchestrator
```

Or clone and install locally:

```bash
git clone <repository-url>
cd skill-orchestrator
npm install
npm link
```

## Quick Start

```bash
# Analyze a project and get skill recommendations
skill-orchestrator analyze ./my-project

# Start interactive mode
skill-orchestrator interactive

# List available skills
skill-orchestrator skills list

# Load skills for a project
skill-orchestrator load ./my-project
```

## Supported Skill Sources

- **npx-based skills** (e.g., `npx skills add addyosmani/agent-skills`)
- **GitHub repositories** (git clone installation)
- **Local skill directories**
- **Plugin marketplaces** (Claude Code, Codex, etc.)

## Configuration

Create `config/settings.json` to customize:

```json
{
  "coreSkills": ["project-analysis", "skill-management"],
  "skillRepositories": [
    "https://github.com/addyosmani/agent-skills",
    "https://github.com/Leonxlnx/taste-skill"
  ],
  "workflowTemplates": {
    "web-app": ["design", "frontend", "testing", "deployment"],
    "cli-tool": ["cli-design", "testing", "packaging"]
  }
}
```

## Development Tasks

This project follows the implementation plan with 10 tasks:

1. **Skill Registry & Metadata System** - Complete ✓
2. **Project Analyzer with Rule-Based Detection** - In progress
3. **AI-Assisted Classification Module** - Planned
4. **Skill Recommendation Engine** - Planned
5. **Dynamic Skill Loader** - Planned
6. **Workflow Orchestration Engine** - Planned
7. **Skill Composition System** - Planned
8. **Interactive User Interface** - Planned
9. **Integration with Existing Skills** - Planned
10. **End-to-End Testing & Documentation** - Planned

## License

MIT