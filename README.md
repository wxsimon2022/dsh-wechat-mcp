<img src="./logo.png" width="96" alt="微信公众号发布助手">

# 微信公众号发布助手 · MetaOntic

在 DeepSeek Harness 插件详情页点击「一键授权」，在本机浏览器确认后返回 DSH。每次授权自动创建一个有效期 30 天的 MCP 密钥，由 DSH 凭据服务保存。无需手动填写 MCP 密钥。

## 安装

```sh
dsh plugin --profile desktop add dsh-wechat-mcp
```

重启并启用插件。要求 DSH 具备 MCP Manager、MCP Accounts、Credentials 和本机浏览器回调支持。仅在从自己电脑发起连接后确认授权。退出会删除本机凭据，服务端可单独撤销，过期后重新授权。

## 微信 IP 白名单

在本机 DSH 中完成一键授权后，打开插件详情页，点击「获取出口 IP」，再点击「复制」。宿主仅使用本插件已保存的授权调用固定的出口 IP 工具，页面不会收到 MCP 密钥。无需输入公众号凭据。多出口环境请以微信实际识别的 IP 为准。

## 工具

- `wechat_get_egress_ip` 无需参数，查询服务端出口公网 IP，供微信白名单配置参考。
- `wechat_get_access_token` 验证自己的公众号 appid 和 secret，仅返回有效期。
- `wechat_publish_article` 传入 appid、secret 和 article。article 包含 title、HTML 格式的 content 和永久素材 thumb_media_id，可选 author、digest。调用会立即创建草稿并提交公开发布，提交前请确认公众号、封面和正文。超时先核对后台，避免重复发文。
- `wechat_publish_status` 用 appid、secret 和 publish_id 查询最终结果和链接。

授权只建立 MCP 连接，不会登录微信或自动发布。微信凭据须由使用者提供。请勿在公开聊天或日志中粘贴密钥。工具参数可能进入 DSH 的对话、模型和历史记录。仅在可信环境使用。工具调用通过 HTTPS 将凭据和文章发给 https://mcp.hadloop.com/mcp 并转发到微信。服务端不保存微信密钥或正文，记录调用状态和密钥标识。微信报 40164 且错误未提供出口地址时服务端通过 checkip.amazonaws.com 查询公网 IP，不发送微信凭据。

[接口说明](https://mcp.hadloop.com/docs)
