const { spawn } = require('child_process');
const path = require('path');

/**
 * ProcessManagerService - Business Logic for Process Management
 * Single Responsibility: Manage external process execution and logging
 */
class ProcessManagerService {
  constructor() {
    this.logBuffers = new Map();
  }

  /**
   * Generate unique job ID
   * @returns {string} Job ID
   */
  generateJobId() {
    return `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Add log to buffer
   * @param {string} jobId - Job ID
   * @param {string} message - Log message
   * @param {string} type - Log type ('info', 'error', 'success')
   */
  addLog(jobId, message, type = 'info') {
    if (!this.logBuffers.has(jobId)) {
      this.logBuffers.set(jobId, {
        logs: [],
        status: 'running',
        startTime: new Date()
      });
    }
    
    const buffer = this.logBuffers.get(jobId);
    const timestamp = new Date().toLocaleTimeString('vi-VN');
    buffer.logs.push({
      timestamp,
      message: message.toString().trim(),
      type
    });
    
    // Keep only last 1000 logs per job
    if (buffer.logs.length > 1000) {
      buffer.logs.shift();
    }
  }

  /**
   * Set job status
   * @param {string} jobId - Job ID
   * @param {string} status - Job status ('running', 'completed', 'error')
   */
  setJobStatus(jobId, status) {
    if (this.logBuffers.has(jobId)) {
      this.logBuffers.get(jobId).status = status;
    }
  }

  /**
   * Get log buffer for a job
   * @param {string} jobId - Job ID
   * @returns {Object|null} Log buffer object or null
   */
  getLogBuffer(jobId) {
    return this.logBuffers.get(jobId) || null;
  }

  /**
   * Initialize log buffer for a job
   * @param {string} jobId - Job ID
   */
  initializeLogBuffer(jobId) {
    if (!this.logBuffers.has(jobId)) {
      this.logBuffers.set(jobId, {
        logs: [],
        status: 'running',
        startTime: new Date()
      });
    }
  }

  /**
   * Delete log buffer after delay
   * @param {string} jobId - Job ID
   * @param {number} delayMs - Delay in milliseconds (default: 1 hour)
   */
  scheduleBufferDeletion(jobId, delayMs = 3600000) {
    setTimeout(() => {
      this.logBuffers.delete(jobId);
    }, delayMs);
  }

  /**
   * Execute a scraper script
   * @param {string} scriptName - Script name (e.g., 'unitCollector.js')
   * @param {Array<string>} args - Additional arguments
   * @param {string} jobId - Job ID
   * @param {Function} onComplete - Callback when process completes
   * @returns {Object} Process object
   */
  executeScript(scriptName, args = [], jobId, onComplete) {
    const scriptPath = path.join(__dirname, '../scrapers', scriptName);
    const process = spawn('node', [scriptPath, ...args]);
    
    let output = '';
    let errorOutput = '';
    
    process.stdout.on('data', (data) => {
      const text = data.toString();
      output += text;
      console.log(text);
      
      const lines = text.split('\n').filter(line => line.trim());
      lines.forEach(line => {
        this.addLog(jobId, line, 'info');
      });
    });
    
    process.stderr.on('data', (data) => {
      const text = data.toString();
      errorOutput += text;
      console.error(text);
      
      const lines = text.split('\n').filter(line => line.trim());
      lines.forEach(line => {
        this.addLog(jobId, line, 'error');
      });
    });
    
    process.on('close', (code) => {
      if (code === 0) {
        this.setJobStatus(jobId, 'completed');
        if (onComplete) {
          onComplete(true, jobId, null);
        }
      } else {
        this.setJobStatus(jobId, 'error');
        if (errorOutput) {
          this.addLog(jobId, errorOutput, 'error');
        }
        if (onComplete) {
          onComplete(false, jobId, errorOutput);
        }
      }
    });

    return process;
  }
}

module.exports = ProcessManagerService;

