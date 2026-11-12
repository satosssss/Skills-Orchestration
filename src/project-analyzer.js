const fs = require('fs').promises;
const path = require('path');
const { glob } = require('glob');

/**
 * Project Analyzer - Detects project type using file patterns and rules
 */
class ProjectAnalyzer {
  constructor() {
    // Define project type patterns
    this.projectPatterns = {
      'web-frontend': {
        name: 'Web Frontend',
        description: 'Frontend web application',
        patterns: [
          'package.json',
          '*.html',
          '*.css',
          '*.js',
          '*.ts',
          '*.jsx',
          '*.tsx',
          'vite.config.*',
          'webpack.config.*',
          'next.config.*',
          'nuxt.config.*'
        ],
        confidence: 0.8
      },
      'web-backend': {
        name: 'Web Backend',
        description: 'Backend/API server',
        patterns: [
          'package.json',
          'server.js',
          'app.js',
          'index.js',
          '*.py',
          'requirements.txt',
          'go.mod',
          'Cargo.toml',
          'pom.xml',
          'build.gradle',
          '*.java'
        ],
        confidence: 0.8
      },
      'cli-tool': {
        name: 'CLI Tool',
        description: 'Command-line interface application',
        patterns: [
          'package.json',
          'bin/**',
          'cli.js',
          '*.py',
          'Cargo.toml',
          'go.mod',
          'setup.py',
          'pyproject.toml'
        ],
        confidence: 0.7
      },
      'mobile-app': {
        name: 'Mobile App',
        description: 'Mobile application',
        patterns: [
          'package.json',
          'ios/**',
          'android/**',
          '*.swift',
          '*.kt',
          '*.java',
          'pubspec.yaml',
          'react-native.config.js'
        ],
        confidence: 0.9
      },
      'data-science': {
        name: 'Data Science',
        description: 'Data science/ML project',
        patterns: [
          '*.ipynb',
          '*.py',
          'requirements.txt',
          'environment.yml',
          'Dockerfile',
          '*.R',
          '*.r',
          'Rakefile'
        ],
        confidence: 0.85
      },
      'desktop-app': {
        name: 'Desktop App',
        description: 'Desktop application',
        patterns: [
          'package.json',
          '*.cs',
          '*.cpp',
          '*.h',
          'CMakeLists.txt',
          '*.sln',
          '*.vcxproj'
        ],
        confidence: 0.7
      },
      'library-package': {
        name: 'Library/Package',
        description: 'Library or package for distribution',
        patterns: [
          'package.json',
          'setup.py',
          'pyproject.toml',
          'Cargo.toml',
          'go.mod',
          '*.gemspec',
          '*.csproj'
        ],
        confidence: 0.75
      }
    };

    // File type mapping for quick detection
    this.fileTypeMapping = {
      '.html': 'web',
      '.css': 'web',
      '.js': 'web',
      '.ts': 'web',
      '.jsx': 'web',
      '.tsx': 'web',
      '.py': 'python',
      '.java': 'java',
      '.cpp': 'cpp',
      '.cs': 'csharp',
      '.go': 'go',
      '.rs': 'rust',
      '.rb': 'ruby',
      '.php': 'php',
      '.swift': 'swift',
      '.kt': 'kotlin',
      '.r': 'r',
      '.ipynb': 'jupyter'
    };
  }

  /**
   * Analyze a project directory
   * @param {string} projectPath - Path to project directory
   * @returns {Promise<Object>} Analysis results
   */
  async analyze(projectPath) {
    try {
      // Check if path exists and is a directory
      const stats = await fs.stat(projectPath);
      if (!stats.isDirectory()) {
        throw new Error(`Path is not a directory: ${projectPath}`);
      }

      console.log(`📂 Analyzing project at: ${projectPath}`);

      // Get all files in the project
      const files = await this.scanProjectFiles(projectPath);
      
      // Detect project type based on files
      const typeDetection = await this.detectProjectType(files, projectPath);
      
      // Analyze file patterns for additional context
      const filePatterns = this.analyzeFilePatterns(files);
      
      // Calculate confidence score
      const confidence = this.calculateConfidence(typeDetection, filePatterns);

      return {
        projectPath,
        projectType: typeDetection.type,
        projectTypeName: typeDetection.name,
        description: typeDetection.description,
        confidence,
        detectedFiles: files.length,
        filePatterns,
        fileTypes: this.getFileTypeDistribution(files),
        hasConfigFiles: this.hasConfigFiles(files),
        hasTestFiles: this.hasTestFiles(files),
        hasDocumentation: this.hasDocumentation(files),
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error(`❌ Project analysis failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Scan project files (limited depth for performance)
   * @param {string} projectPath - Project directory path
   * @returns {Promise<Array>} Array of file paths
   */
  async scanProjectFiles(projectPath) {
    try {
      // Use glob to find files (exclude node_modules, .git, etc.)
      const patterns = [
        '**/*',
        '!**/node_modules/**',
        '!**/.git/**',
        '!**/.DS_Store',
        '!**/Thumbs.db'
      ];
      
      const files = await glob(patterns, {
        cwd: projectPath,
        nodir: true,
        ignore: ['node_modules/**', '.git/**'],
        maxDepth: 3 // Limit depth for performance
      });
      
      return files;
    } catch (error) {
      console.warn(`⚠️ File scanning limited: ${error.message}`);
      // Fallback to basic directory reading
      return await this.scanFilesBasic(projectPath);
    }
  }

  /**
   * Basic file scanning (fallback)
   */
  async scanFilesBasic(projectPath) {
    const files = [];
    
    async function scanDir(dir, depth = 0) {
      if (depth > 3) return; // Limit depth
      
      try {
        const entries = await fs.readdir(dir, { withFileTypes: true });
        
        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name);
          const relativePath = path.relative(projectPath, fullPath);
          
          // Skip common directories
          if (entry.isDirectory()) {
            if (entry.name === 'node_modules' || entry.name === '.git') {
              continue;
            }
            await scanDir(fullPath, depth + 1);
          } else {
            files.push(relativePath);
          }
        }
      } catch (error) {
        // Ignore permission errors
        console.warn(`⚠️ Could not read directory: ${dir}`);
      }
    }
    
    await scanDir(projectPath);
    return files;
  }

  /**
   * Detect project type based on files
   * @param {Array} files - Array of file paths
   * @param {string} projectPath - Project directory path
   * @returns {Object} Detection results
   */
  async detectProjectType(files, projectPath) {
    const scores = {};
    let maxScore = 0;
    let detectedType = 'unknown';
    let detectedName = 'Unknown';
    let detectedDescription = 'Could not determine project type';

    // Check each project pattern
    for (const [typeId, pattern] of Object.entries(this.projectPatterns)) {
      let score = 0;
      let matchedPatterns = [];

      for (const filePattern of pattern.patterns) {
        // Check if any file matches this pattern
        const matched = files.some(file => {
          // Simple pattern matching (can be enhanced with minimatch)
          if (filePattern.includes('*')) {
            const regex = this.patternToRegex(filePattern);
            return regex.test(file);
          }
          return file === filePattern || file.endsWith(`/${filePattern}`);
        });

        if (matched) {
          score += pattern.confidence * 10;
          matchedPatterns.push(filePattern);
        }
      }

      // Bonus for key files
      if (await this.hasKeyFile(projectPath, typeId)) {
        score += 20;
      }

      scores[typeId] = { score, matchedPatterns };

      if (score > maxScore) {
        maxScore = score;
        detectedType = typeId;
        detectedName = pattern.name;
        detectedDescription = pattern.description;
      }
    }

    // If no clear detection, try to infer from file extensions
    if (maxScore < 10) {
      const inferred = this.inferFromFileExtensions(files);
      if (inferred) {
        detectedType = inferred.type;
        detectedName = inferred.name;
        detectedDescription = inferred.description;
      }
    }

    return {
      type: detectedType,
      name: detectedName,
      description: detectedDescription,
      score: maxScore,
      scores // All scores for debugging
    };
  }

  /**
   * Check for key configuration files
   */
  async hasKeyFile(projectPath, projectType) {
    const keyFiles = {
      'web-frontend': ['package.json', 'index.html'],
      'web-backend': ['package.json', 'server.js', 'app.py'],
      'cli-tool': ['package.json', 'cli.js', 'setup.py'],
      'mobile-app': ['package.json', 'pubspec.yaml'],
      'data-science': ['requirements.txt', 'environment.yml'],
      'library-package': ['package.json', 'setup.py', 'Cargo.toml']
    };

    const files = keyFiles[projectType] || [];
    
    for (const file of files) {
      try {
        await fs.access(path.join(projectPath, file));
        return true;
      } catch {
        continue;
      }
    }
    
    return false;
  }

  /**
   * Convert pattern to regex
   */
  patternToRegex(pattern) {
    const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regexStr = escaped.replace(/\\\*/g, '.*');
    return new RegExp(`^${regexStr}$`);
  }

  /**
   * Infer project type from file extensions
   */
  inferFromFileExtensions(files) {
    const extensionCounts = {};
    
    files.forEach(file => {
      const ext = path.extname(file).toLowerCase();
      if (ext && this.fileTypeMapping[ext]) {
        extensionCounts[ext] = (extensionCounts[ext] || 0) + 1;
      }
    });

    // Find most common extension
    let maxCount = 0;
    let mainExt = '';
    
    for (const [ext, count] of Object.entries(extensionCounts)) {
      if (count > maxCount) {
        maxCount = count;
        mainExt = ext;
      }
    }

    if (!mainExt) return null;

    // Map extension to project type
    const extensionMapping = {
      '.html': { type: 'web-frontend', name: 'Web Frontend', description: 'HTML-based web application' },
      '.js': { type: 'web-frontend', name: 'Web Frontend', description: 'JavaScript web application' },
      '.ts': { type: 'web-frontend', name: 'Web Frontend', description: 'TypeScript web application' },
      '.py': { type: 'data-science', name: 'Python Project', description: 'Python application or data science project' },
      '.java': { type: 'web-backend', name: 'Java Backend', description: 'Java-based backend application' },
      '.cpp': { type: 'desktop-app', name: 'C++ Application', description: 'C++ desktop application' },
      '.cs': { type: 'desktop-app', name: 'C# Application', description: 'C# desktop application' }
    };

    return extensionMapping[mainExt] || { type: 'unknown', name: 'Unknown', description: 'Could not determine from file extensions' };
  }

  /**
   * Analyze file patterns for additional context
   */
  analyzeFilePatterns(files) {
    const patterns = [];
    
    // Check for common patterns
    const commonPatterns = {
      'Test Files': file => /\.(test|spec)\.(js|ts|jsx|tsx|py|java)$/i.test(file),
      'Configuration': file => /\.(json|yml|yaml|toml|ini|cfg|conf)$/i.test(file),
      'Documentation': file => /^(README|CHANGELOG|LICENSE|CONTRIBUTING)/i.test(file) || /\.(md|txt)$/i.test(file),
      'Build Scripts': file => /^(Makefile|Dockerfile|docker-compose|package\.json|requirements\.txt)/i.test(file),
      'Source Code': file => /\.(js|ts|jsx|tsx|py|java|cpp|cs|go|rs|rb|php|swift)$/i.test(file),
      'Assets': file => /\.(png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot)$/i.test(file)
    };

    for (const [patternName, testFn] of Object.entries(commonPatterns)) {
      if (files.some(testFn)) {
        patterns.push(patternName);
      }
    }

    return patterns;
  }

  /**
   * Get file type distribution
   */
  getFileTypeDistribution(files) {
    const distribution = {};
    
    files.forEach(file => {
      const ext = path.extname(file).toLowerCase();
      if (ext) {
        distribution[ext] = (distribution[ext] || 0) + 1;
      } else {
        distribution['no-extension'] = (distribution['no-extension'] || 0) + 1;
      }
    });

    return distribution;
  }

  /**
   * Check for configuration files
   */
  hasConfigFiles(files) {
    const configPatterns = [
      /package\.json$/i,
      /\.config\.(js|ts|json)$/i,
      /^(webpack|vite|next|nuxt|rollup)\.config\./i,
      /\.env/,
      /\.toml$/,
      /\.yml$/,
      /\.yaml$/
    ];
    
    return files.some(file => configPatterns.some(pattern => pattern.test(file)));
  }

  /**
   * Check for test files
   */
  hasTestFiles(files) {
    const testPatterns = [
      /\.(test|spec)\.(js|ts|jsx|tsx|py|java)$/i,
      /^test_/,
      /_test\./,
      /\/tests?\//,
      /\/__tests__\//
    ];
    
    return files.some(file => testPatterns.some(pattern => pattern.test(file)));
  }

  /**
   * Check for documentation
   */
  hasDocumentation(files) {
    const docPatterns = [
      /^README/i,
      /^CHANGELOG/i,
      /^LICENSE/i,
      /^CONTRIBUTING/i,
      /\.md$/i,
      /\.txt$/i
    ];
    
    return files.some(file => docPatterns.some(pattern => pattern.test(file)));
  }

  /**
   * Calculate confidence score
   */
  calculateConfidence(typeDetection, filePatterns) {
    let confidence = typeDetection.score / 100; // Normalize score
    
    // Boost confidence based on file patterns
    if (filePatterns.length >= 3) confidence += 0.1;
    if (filePatterns.includes('Configuration')) confidence += 0.05;
    if (filePatterns.includes('Source Code')) confidence += 0.05;
    
    // Cap at 0.95 (always leave room for uncertainty)
    return Math.min(0.95, Math.max(0.1, confidence));
  }
}

module.exports = ProjectAnalyzer;