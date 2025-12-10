const express = require('express');
const router = express.Router();
const AuthMiddleware = require('../middleware/AuthMiddleware');
const ProcessManagerService = require('../services/ProcessManagerService');

const processManagerService = new ProcessManagerService();

/**
 * GET /admin - Admin dashboard
 */
router.get('/', AuthMiddleware.requireAdmin(), (req, res) => {
  res.render('admin', {
    status: req.query.status || null,
    message: req.query.message || null
  });
});

/**
 * GET /admin/logs/:jobId - SSE endpoint for streaming logs
 */
router.get('/logs/:jobId', AuthMiddleware.requireAdmin(), (req, res) => {
  const { jobId } = req.params;
  
  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering
  
  // Send initial connection message
  res.write(`data: ${JSON.stringify({ type: 'connected', jobId })}\n\n`);
  
  // Initialize buffer if not exists
  processManagerService.initializeLogBuffer(jobId);
  
  // Send existing logs
  const buffer = processManagerService.getLogBuffer(jobId);
  buffer.logs.forEach(log => {
    res.write(`data: ${JSON.stringify(log)}\n\n`);
  });
  
  // Send status update
  res.write(`data: ${JSON.stringify({ type: 'status', status: buffer.status })}\n\n`);
  
  // Poll for new logs every 500ms
  let lastLogCount = buffer.logs.length;
  const interval = setInterval(() => {
    const currentBuffer = processManagerService.getLogBuffer(jobId);
    if (!currentBuffer) {
      clearInterval(interval);
      res.write(`data: ${JSON.stringify({ type: 'error', message: 'Job not found' })}\n\n`);
      res.end();
      return;
    }
    
    // Send new logs
    if (currentBuffer.logs.length > lastLogCount) {
      const newLogs = currentBuffer.logs.slice(lastLogCount);
      newLogs.forEach(log => {
        res.write(`data: ${JSON.stringify(log)}\n\n`);
      });
      lastLogCount = currentBuffer.logs.length;
    }
    
    // Send status updates
    if (currentBuffer.status !== 'running') {
      res.write(`data: ${JSON.stringify({ type: 'status', status: currentBuffer.status })}\n\n`);
      if (currentBuffer.status === 'completed' || currentBuffer.status === 'error') {
        clearInterval(interval);
        res.write(`data: ${JSON.stringify({ type: 'finished' })}\n\n`);
        res.end();
      }
    }
  }, 500);
  
  // Cleanup on client disconnect
  req.on('close', () => {
    clearInterval(interval);
    processManagerService.scheduleBufferDeletion(jobId);
  });
});

/**
 * POST /admin/scrape-units - Run unit scraper
 */
router.post('/scrape-units', AuthMiddleware.requireAdmin(), (req, res) => {
  const jobId = processManagerService.generateJobId();
  processManagerService.addLog(jobId, ' Bắt đầu crawl nhân vật...', 'info');
  
  processManagerService.executeScript('unitCollector.js', [], jobId, (success, jobId, errorOutput) => {
    if (success) {
      processManagerService.addLog(jobId, ' Hoàn thành crawl nhân vật thành công!', 'success');
      res.json({ success: true, jobId, message: 'Đã crawl nhân vật thành công!' });
    } else {
      processManagerService.addLog(jobId, ` Lỗi khi crawl nhân vật (exit code: non-zero)`, 'error');
      res.json({ success: false, jobId, message: 'Lỗi khi crawl nhân vật: ' + (errorOutput || 'Unknown error') });
    }
  });
});

/**
 * POST /admin/scrape-equipment - Run equipment scraper
 */
router.post('/scrape-equipment', AuthMiddleware.requireAdmin(), (req, res) => {
  const jobId = processManagerService.generateJobId();
  processManagerService.addLog(jobId, ' Bắt đầu crawl trang bị...', 'info');
  
  processManagerService.executeScript('equipmentCollector.js', [], jobId, (success, jobId, errorOutput) => {
    if (success) {
      processManagerService.addLog(jobId, ' Hoàn thành crawl trang bị thành công!', 'success');
      res.json({ success: true, jobId, message: 'Đã crawl trang bị thành công!' });
    } else {
      processManagerService.addLog(jobId, ` Lỗi khi crawl trang bị (exit code: non-zero)`, 'error');
      res.json({ success: false, jobId, message: 'Lỗi khi crawl trang bị: ' + (errorOutput || 'Unknown error') });
    }
  });
});

/**
 * POST /admin/translate-units - Run unit translator
 */
router.post('/translate-units', AuthMiddleware.requireAdmin(), (req, res) => {
  const jobId = processManagerService.generateJobId();
  processManagerService.addLog(jobId, ' Bắt đầu dịch nhân vật...', 'info');
  
  processManagerService.executeScript('translator.js', ['--units'], jobId, (success, jobId, errorOutput) => {
    if (success) {
      processManagerService.addLog(jobId, ' Hoàn thành dịch nhân vật thành công!', 'success');
      res.json({ success: true, jobId, message: 'Đã dịch nhân vật thành công!' });
    } else {
      processManagerService.addLog(jobId, ` Lỗi khi dịch nhân vật (exit code: non-zero)`, 'error');
      res.json({ success: false, jobId, message: 'Lỗi khi dịch nhân vật: ' + (errorOutput || 'Unknown error') });
    }
  });
});

/**
 * POST /admin/translate-equipment - Run equipment translator
 */
router.post('/translate-equipment', AuthMiddleware.requireAdmin(), (req, res) => {
  const jobId = processManagerService.generateJobId();
  processManagerService.addLog(jobId, ' Bắt đầu dịch trang bị...', 'info');
  
  processManagerService.executeScript('translator.js', ['--equipment'], jobId, (success, jobId, errorOutput) => {
    if (success) {
      processManagerService.addLog(jobId, ' Hoàn thành dịch trang bị thành công!', 'success');
      res.json({ success: true, jobId, message: 'Đã dịch trang bị thành công!' });
    } else {
      processManagerService.addLog(jobId, ` Lỗi khi dịch trang bị (exit code: non-zero)`, 'error');
      res.json({ success: false, jobId, message: 'Lỗi khi dịch trang bị: ' + (errorOutput || 'Unknown error') });
    }
  });
});

module.exports = router;
