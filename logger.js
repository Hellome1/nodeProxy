const fs = require('fs');
const path = require('path');

// 定义日志文件的路径（可以放在项目根目录下的 logs 文件夹中）
const logFilePath = path.join(__dirname, 'errors.log');

/**
 * 将错误信息追加到日志文件中
 * @param {string} logLevel - 日志级别，如 'ERROR', 'INFO', 'FATAL'
 * @param {string} message - 主要的日志信息
 * @param {object|string} [details=null] - 可选的详细信息对象或字符串
 */
function writeLogToFile(logLevel, message, details = null) {
  const timestamp = new Date().toISOString();
  let logEntry = `[${timestamp}] [${logLevel}] ${message}\n`;

  if (details) {
    // 如果 details 是对象，就格式化为 JSON 字符串
    if (typeof details === 'object') {
      logEntry += `${JSON.stringify(details, null, 2)}\n`;
    } else {
      logEntry += `${details}\n`;
    }
  }

  // 添加分隔线，让不同的错误日志更清晰
  logEntry += '----------------------------------------\n';

  // 使用 'a' (append) 标志来追加内容，而不是覆盖文件
  fs.appendFile(logFilePath, logEntry, (err) => {
    if (err) {
      // 如果写入日志失败，就在控制台打印出来
      console.error('写入日志文件失败:', err);
    }
  });
}

// 为了方便，我们可以导出这个函数
module.exports = { writeLogToFile };
