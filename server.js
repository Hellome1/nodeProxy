const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const fs = require('fs');
const { writeLogToFile } = require('./logger'); //引入我们的日志函数

const app = express();

// 1. 启动时错误处理：读取配置文件
let config;
try {
  config = readJson('./config.json');
  console.log('[INFO] 成功加载配置文件:', config);
} catch (err) {
  const errorMsg = '无法读取或解析 config.json 文件！';
  console.error('[FATAL]', errorMsg);
  console.error('错误详情:', err.message);

  // 将启动时的致命错误写入文件
  writeLogToFile('FATAL', errorMsg, { stack: err.stack });
  // 如果配置文件出错，直接退出程序，因为无法继续运行
  process.exit(1); 
}

const { proxyIP, port } = config;
console.log(`[INFO] 配置读取成功 - 代理目标: ${proxyIP}, 监听端口: ${port}`);

// 2. 请求/响应日志中间件 (放在代理中间件之前)
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.url} -> 代理到: ${proxyIP}`);
  // 将 next 传递给下一个中间件
  next();
});

// 配置代理规则
app.use('/', createProxyMiddleware({
  target: proxyIP,
  changeOrigin: true,
  onProxyRes: function (proxyRes, req, res) {
    // 检查是否存在 'set-cookie' 头部
    if (proxyRes.headers['set-cookie']) {
      // 处理每一个 cookie 字符串
      const updatedCookies = proxyRes.headers['set-cookie'].map(cookie => {
        // 移除 HttpOnly 属性
        cookie = cookie.replace(/;\s*HttpOnly/gi, '');
        // 移除 Secure 属性
        cookie = cookie.replace(/;\s*Secure/gi, '');
        return cookie;
      });
      proxyRes.headers['set-cookie'] = updatedCookies;
      console.log(`[INFO] 已为 ${req.url} 的响应移除了 Cookie 的 HttpOnly/Secure 属性`);
    }
  },
  // 3. 代理过程错误处理 (你已经有了，这里稍作优化)
  onError: (err, req, res) => {
    const logMessage = `代理错误发生`;
    const logDetails = {
      requestUrl: req.url,
      targetUrl: proxyIP,
      errorMessage: err.message,
      stack: err.stack
    };

    // 在控制台打印（方便开发时立即看到）
    console.error(`-- [ERROR] ${logMessage}`);
    console.error(logDetails);
    console.error('-----------------------------------');

    writeLogToFile('ERROR', logMessage, logDetails);

    // 向客户端发送一个自定义的错误响应
    res.writeHead(502, { // 502 Bad Gateway 更能准确反映代理错误
      'Content-Type': 'text/plain; charset=utf-8',
    });
    res.end('代理请求失败，目标服务器不可达。');
  }
}));

// 4. 通用错误处理中间件 (必须放在所有路由和中间件之后)
// 捕获所有传递给 next() 的错误
app.use((err, req, res, next) => {
  const logMessage = `服务器内部错误`;
  const logDetails = {
    requestUrl: req.url,
    errorMessage: err.message,
    stack: err.stack
  };

  // 在控制台打印
  console.error(`--- [FATAL] ${logMessage} ---`);
  console.error(logDetails);
  console.error('------------------------------------');

  writeLogToFile('FATAL', logMessage, logDetails);

  // 避免在客户端已经发送后尝试再次发送响应
  if (res.headersSent) {
    return next(err);
  }

  res.status(500).send('服务器内部发生了一个错误。');
});


// 启动服务器
app.listen(port, () => {
  console.log(`[SUCCESS] 代理服务器已在 http://localhost:${port} 启动`);
});

function readJson(path) {
  return JSON.parse(fs.readFileSync(path, 'utf-8'));
}
