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
    target: 'https://www.baidu.com', // 替换为你的目标网站
    changeOrigin: true, // 修改请求头中的Host值为目标地址，用于应对虚拟主机等场景
    pathRewrite: {
        '^/api': '', // 重写路径：移除请求路径中的/api前缀
    },
    // 可以在这里添加更多配置，例如修改请求头
}));

// 启动服务器
app.listen(3000, () => {
    console.log('代理服务器已在 http://localhost:3000 启动');
});

function readJson(path) {
  return JSON.parse(fs.readFileSync(path, 'utf-8'));
}