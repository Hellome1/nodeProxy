const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const fs = require('fs');

const app = express();

const config = readJson('./config.json');
console.log('config', config);
const { proxyIP, port } = config;
console.log('proxyIP', proxyIP, 'port', port);

// 配置代理规则
app.use('/', createProxyMiddleware({
  target: proxyIP, // 替换为你的目标网站
  changeOrigin: true, // 修改请求头中的Host值为目标地址，用于应对虚拟主机等场景
  pathRewrite: {
    // '^/api': '', // 重写路径：移除请求路径中的/api前缀
  },
  // 可以在这里添加更多配置，例如修改请求头
  onProxyRes: function (proxyRes, req, res) {
    // 检查是否存在 'set-cookie' 头部
    if (proxyRes.headers['set-cookie']) {
      // 处理每一个 cookie 字符串
      const updatedCookies = proxyRes.headers['set-cookie'].map(cookie => {
        // 移除 HttpOnly 属性
        cookie = cookie.replace(/;\s*HttpOnly/gi, '');
        // 移除 Secure 属性
        cookie = cookie.replace(/;\s*Secure/gi, '');

        // 如果需要，你也可以在这里进行其他修改，例如域名
        // cookie = cookie.replace(/Domain=\.veevasfa\.cn;?/i, ''); // 示例：移除特定Domain

        return cookie;
      });

      // 将修改后的 cookie 数组赋值回响应头
      proxyRes.headers['set-cookie'] = updatedCookies;
    }
  },
  onError: (err, req, res) => {
    // err: 错误对象
    // req: 原始的请求对象
    // res: 响应对象，你可以自定义错误响应

    console.error('--- 代理错误发生 ---');
    console.error('请求 URL:', req.url);
    console.error('代理目标:', targetUrl);
    console.error('错误信息:', err.message); // 打印核心错误信息
    console.error('错误堆栈:', err.stack);   // 打印详细的错误堆栈，非常有用
    console.error('---------------------');

    // 可选：向客户端发送一个自定义的错误响应
    res.writeHead(500, {
      'Content-Type': 'text/plain',
    });
    res.end('代理请求失败，请检查服务器状态。');
  }
}));

// 启动服务器
app.listen(port, () => {
  console.log(`代理服务器已在 http://localhost:${port} 启动`);
});

function readJson(path) {
  return JSON.parse(fs.readFileSync(path, 'utf-8'));
}