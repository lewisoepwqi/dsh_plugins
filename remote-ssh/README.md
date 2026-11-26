# 远程 SSH / Remote SSH

在 Windows 上通过 SSH 连接 Ubuntu 或 Linux 服务器，浏览远端目录，在选定目录中执行开发命令，并把服务器上的端口映射到本机。

## 在哪里使用

插件在左侧边栏新增 **远程 SSH** 入口，选中后打开整页工作区。该页面是全局页面，不会创建或切换会话。

对话中的 Agent 也会获得 `remote_ssh` 工具，但它只能使用你在页面里保存的连接配置，因此凭据始终在界面中配置，不由模型请求提供。

## 环境要求

- Windows 10/11 自带的 OpenSSH 客户端（`ssh.exe`）。也可以用 `DSH_REMOTE_SSH_EXECUTABLE` 指定其他安装位置。
- 远端是带 `bash`、`coreutils`（`timeout`）和 GNU `find`（`-printf`）的 POSIX 服务器。Ubuntu 等主流发行版默认满足。
- 认证方式：私钥文件、密码，或 SSH Agent / 默认密钥。跳板机通过 SSH config、SSH Agent 或默认私钥认证。

## 使用步骤

1. 打开侧边栏的 **远程 SSH**。
2. 选择 **新建连接**，填写服务器地址、端口、用户名和认证信息。私钥方式可以留空私钥路径，改用 SSH Agent 和默认密钥；也可以点 **浏览…** 打开 Windows 的文件选择窗口挑选私钥文件，或直接输入、粘贴路径。
3. 选择 **保存**，再选择 **连接**。首次连接会校验服务器并让 OpenSSH 接受首次出现的主机密钥；已变化的主机密钥会被拒绝，除非你显式改成更宽松的策略。
4. 浏览远端目录：路径面包屑、**上一级**、**主目录** 和路径输入框都可以导航；**设为工作目录** 决定任务执行所在目录。
5. 在 **开发任务** 中输入命令并选择 **执行**（或按 Ctrl+Enter）。命令通过 `bash -lc` 在工作目录执行，可按需设置超时；输出实时显示，超过上限时保留最新一段。
6. 在 **SSH 隧道** 中填写远端端口，本机端口可留空由 Host 选择空闲端口。返回的 `http://127.0.0.1:<端口>` 指向服务器上的服务；转发只监听本机回环地址。

页面切换标签不会丢失已输入的命令和隧道表单；切换连接配置会清空当前任务和历史视图，但配置本身保存在凭据存储中。

## 反馈与错误

页面按钮和提示跟随界面语言，OpenSSH、服务器返回的诊断信息保留原文作为次要说明。失败的操作会在页面顶部显示一条提示，并只在确实可以重试时提供 **重试**；其余情况提供 **关闭**。连接配置弹窗支持 Esc 关闭、Tab 焦点约束，并会把焦点还给打开它的按钮。

## 实现说明与限制

- 需要 Windows，因为插件驱动 Windows 的 OpenSSH 客户端。
- 保存的密码和私钥口令存放在 Harness 凭据存储中，不会回传给浏览器。密码认证使用短期的 OpenSSH askpass 辅助文件，认证完成后立即删除。
- 命令以非交互方式运行，不支持全屏 TUI、交互式提示和长驻 shell；这些场景请使用终端工具。
- 隧道只支持本机转发（`-L`），没有反向转发、动态 SOCKS 代理或自动重连。
- 断开配置会停止它的运行中任务和隧道；ssh 进程结束后服务器上仍存活的远端命令可能需要手动处理。
- Agent 工具返回的 output 有上限，较长日志请在页面查看。
- 页面 API 需要已认证的 Web GUI，因此要在当前 Web 页面中使用，而不是 `file://` 桌面外壳。
- **浏览…** 由 Host 在 Windows 桌面弹出系统文件选择窗口；如果从另一台机器访问 Host 的 Web GUI，窗口会出现在 Host 那台机器上。窗口打不开时，页面会提示改为手动输入路径。
- 连接弹窗打开期间页面仍每 5 秒刷新连接状态；弹窗内的输入与焦点保持不变。

## 安全注意

- 页面接口要求已认证的所有者连接，并且从不返回已保存的密码或口令。
- 主机密钥检查默认使用首次信任（`accept-new`）并拒绝已变化的密钥；配置可以改成 `strict` 或 `insecure`。
- 本机转发只绑定 `127.0.0.1`，不会暴露到局域网。
- 命令权限等同 SSH 用户；插件本身不执行本地 shell 命令。

## English

Connect this Windows machine to an Ubuntu or Linux server over SSH, browse remote folders, run development commands in a chosen folder, and open localhost port forwards for services on the server.

The plugin adds a **Remote SSH** entry to the left sidebar; it opens a full-page, global workspace. Agents also receive a `remote_ssh` tool, which can use only profiles saved in the page, so credentials stay configured in the UI.

Requirements: the Windows OpenSSH client (set `DSH_REMOTE_SSH_EXECUTABLE` to use another copy) and a POSIX server with `bash`, `coreutils`, and GNU `find`. Authentication works with a private key, a password, or the SSH agent and default keys.

Use it by opening **Remote SSH**, choosing **New connection**, saving, and connecting. A key profile can leave the key path blank to use the SSH agent and default keys, or use **Browse…** to open the Windows file dialog and pick the key file. Browse folders with the breadcrumbs, **Up**, **Home**, or the path field; **Use as working directory** chooses where commands run. In **Development tasks**, type a command and press **Run** (or Ctrl+Enter); output streams and the newest part is kept when it exceeds the Host cap. In **SSH tunnels**, give a remote port and optionally a local port; the returned `http://127.0.0.1:<port>` reaches the server's service and the forward listens on this machine only.

The **Browse…** dialog is shown by the Host on the Windows desktop, so a Web GUI opened from another machine sees the dialog on the Host machine. If the dialog cannot open, the page asks for the path to be typed instead.

Saved passwords and key passphrases stay in the Harness credential store and are never returned to the browser; password authentication uses a short-lived askpass helper. Commands are non-interactive, so full-screen programs and interactive prompts are unsupported. Tunnels are local forwards only (no reverse forwarding, SOCKS proxy, or reconnect). Disconnecting a profile stops its running tasks and tunnels. The page API requires the authenticated Web GUI.
