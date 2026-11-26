# 远程 SSH / Remote SSH

在 Windows 上通过 SSH 连接 Ubuntu 或 Linux 服务器，浏览远端目录，在选定目录中执行开发命令，并把服务器上的端口映射到本机。

## 在哪里使用

插件在左侧边栏新增 **远程 SSH** 入口，选中后打开整页工作区。该页面是全局页面，不会创建或切换会话。

对话中的 Agent 也会获得 `remote_ssh` 工具，但它只能使用你在页面里保存的连接配置，因此凭据始终在界面中配置，不由模型请求提供。

## 环境要求

- Windows 10/11 自带的 OpenSSH 客户端（`ssh.exe`）。也可以用 `DSH_REMOTE_SSH_EXECUTABLE` 指定其他安装位置。
- 远端是带 `bash`、`coreutils`（`timeout`）和 GNU `find`（`-printf`）的 POSIX 服务器。Ubuntu 等主流发行版默认满足。
- 认证方式：私钥文件、密码，或 SSH Agent / 默认密钥。跳板机默认通过 SSH config、SSH Agent 或默认私钥认证，也可以单独指定跳板机私钥文件和它的口令。

## 使用步骤

1. 打开侧边栏的 **远程 SSH**。
2. 选择 **新建连接**，填写服务器地址、端口、用户名和认证信息。私钥方式可以留空私钥路径，改用 SSH Agent 和默认密钥；也可以点 **浏览…** 打开 Windows 的文件选择窗口挑选私钥文件，或直接输入、粘贴路径。
3. 需要跳板机时在 **通过跳板机（可选）** 中填写跳板机地址、端口和用户名。跳板机默认用 SSH config、SSH Agent 或默认私钥认证；要换成专用密钥时填写 **跳板机私钥文件**（同样支持 **浏览…**），加密密钥再填 **跳板机私钥口令**。目标机和跳板机可以用不同的密钥，互不影响。
4. 选择 **保存**，再选择 **连接**。首次连接会校验服务器并让 OpenSSH 接受首次出现的主机密钥；已变化的主机密钥会被拒绝，除非你显式改成更宽松的策略。
5. 浏览远端目录：路径面包屑、**上一级**、**主目录** 和路径输入框都可以导航；**设为工作目录** 决定任务执行所在目录。
6. 在 **开发任务** 中输入命令并选择 **执行**（或按 Ctrl+Enter）。命令通过 `bash -lc` 在工作目录执行，可按需设置超时；输出实时显示，超过上限时保留最新一段。
7. 在 **SSH 隧道** 中填写远端端口，本机端口可留空由 Host 选择空闲端口。返回的 `http://127.0.0.1:<端口>` 指向服务器上的服务；转发只监听本机回环地址。

页面切换标签不会丢失已输入的命令和隧道表单；切换连接配置会清空当前任务和历史视图，但配置本身保存在凭据存储中。

## 服务器工作区

侧边栏的 **服务器工作区** 把服务器上的一个目录做成一个独立入口，让你不必离开桌面就能在远端项目里工作。

1. 最省事的方式：在 **远程 SSH → 文件** 里浏览到目标目录，直接点 **在工作区打开**。同一个目录会复用已有工作区（名称取目录名），不需要先建条目，点一次就起服务、建隧道、开窗口。
2. 或者在 **服务器工作区** 点 **新建工作区**：弹出一个目录选择器，直接停在远端主目录，点目录进入、面包屑回退，到目标目录后点 **在这里打开**。名称按目录名自动生成，不需要填表单。
2. 点 **打开**：Host 会在这个目录里启动 `dsh --profile web --no-open --port <端口>`，把端口经 SSH 转发到本机同名端口，并用无边框窗口（Edge/Chrome 的 `--app`）打开它。
3. 窗口里的 agent 运行在服务器上，读写文件和执行命令都是服务器的。关闭窗口只是收起界面，服务器上的进程仍在；点 **停止** 才会结束它并断开转发。

端口在首次打开时分配（3080–3199 中本机和服务器都空闲的一个）并记下来，之后重启 Host 会复用同一个端口和远端实例，不会堆积进程。本机端口必须等于远端端口，因为登录 cookie 绑定的 authority 是 `127.0.0.1:<端口>`。

**这是服务器工作区，不是本地工作区**：DSH 的工作区是本地目录，本地 agent 的 `read`/`write`/`glob`/`grep`/`bash` 都跑在这台 Windows 机器上，无法直接操作远端文件。所以这个入口打开的是服务器上那套 dsh，它的会话列表、插件和模型配置也都在服务器上，不与你桌面这台的会话混合。要让本地 agent 直接操作远端路径，需要 DSH 本体支持远端 workspace（VS Code Remote / ZCode 那种「本地 UI + 远端 server 进程」的架构），插件层做不到。

## 反馈与错误

页面按钮和提示跟随界面语言，OpenSSH、服务器返回的诊断信息保留原文作为次要说明。失败的操作会在页面顶部显示一条提示，并只在确实可以重试时提供 **重试**；其余情况提供 **关闭**。连接配置弹窗支持 Esc 关闭、Tab 焦点约束，并会把焦点还给打开它的按钮。

## 实现说明与限制

- 需要 Windows，因为插件驱动 Windows 的 OpenSSH 客户端。
- 跳板机填写了私钥文件时，跳板机连接由一条嵌套的 `ssh -W` 命令（`ProxyCommand`）建立，因此跳板机和目标机各自使用自己的密钥；没填私钥时仍走 `ssh -J`，由 SSH config、Agent 或默认密钥认证。跳板机只支持公钥认证，不支持跳板机密码，也不会把目标机的密码用于跳板机。
- 保存的密码和私钥口令（目标机和跳板机各一个）存放在 Harness 凭据存储中，不会回传给浏览器。认证时写入短期的 OpenSSH askpass 辅助文件，由同一个辅助脚本按提示中的密钥路径区分目标机与跳板机的口令，认证完成后立即删除。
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

Requirements: the Windows OpenSSH client (set `DSH_REMOTE_SSH_EXECUTABLE` to use another copy) and a POSIX server with `bash`, `coreutils`, and GNU `find`. Authentication works with a private key, a password, or the SSH agent and default keys. A jump host uses SSH config, the SSH agent, or default keys unless you give it its own key file and passphrase.

Use it by opening **Remote SSH**, choosing **New connection**, saving, and connecting. A key profile can leave the key path blank to use the SSH agent and default keys, or use **Browse…** to open the Windows file dialog and pick the key file. When a jump host is needed, fill in its address, port, and username under **Through a jump host (optional)**; the jump host can keep its own key file (also with **Browse…**) and passphrase, so both hops may use different keys. Browse folders with the breadcrumbs, **Up**, **Home**, or the path field; **Use as working directory** chooses where commands run. In **Development tasks**, type a command and press **Run** (or Ctrl+Enter); output streams and the newest part is kept when it exceeds the Host cap. In **SSH tunnels**, give a remote port and optionally a local port; the returned `http://127.0.0.1:<port>` reaches the server's service and the forward listens on this machine only.

The **Browse…** dialog is shown by the Host on the Windows desktop, so a Web GUI opened from another machine sees the dialog on the Host machine. If the dialog cannot open, the page asks for the path to be typed instead.

## Server workspaces

**Server workspaces** in the sidebar turns one directory on a server into its own entry, so a remote project is reachable without leaving the desktop.

1. The shortest path: in **Remote SSH → Files**, browse to the directory and choose **Open in workspace**. The same directory reuses its existing workspace (named after the directory), so one click starts the instance, forwards the port, and opens the window.
2. Or choose **New workspace** under **Server workspaces**: a directory picker opens at the remote home, folders are entered by click and the breadcrumb walks back, and **Open here** adopts the current directory. The name comes from the directory, so there is no form to fill in.
2. Choose **Open**: the Host starts `dsh --profile web --no-open --port <port>` in that directory, forwards the port to the same local port over SSH, and opens it in a chromeless app window (Edge/Chrome `--app`).
3. The agent in that window runs on the server; files and commands are the server's. Closing the window only hides the UI — choose **Stop** to end the process and drop the forward.

The port is allocated on first open (the first one free on both sides between 3080 and 3199) and remembered, so restarting the Host reuses the same remote instance instead of piling up processes. The local port must equal the remote port because the session cookie is bound to the `127.0.0.1:<port>` authority.

This is a **server** workspace, not a local one: a DSH workspace is a local directory, and the local agent's `read`/`write`/`glob`/`grep`/`bash` all run on this Windows machine, so it cannot operate on remote paths directly. The entry opens the dsh running on that server, and its sessions, plugins, and model settings belong to the server. Making the local agent work on remote paths needs remote-workspace support in DSH itself (the VS Code Remote / ZCode model of a local UI over a remote server process), which a plugin cannot provide.

A keyed jump host is reached through a nested `ssh -W` ProxyCommand, so each hop keeps its own identity; a keyless jump host keeps using `ssh -J`. Jump hosts accept public-key authentication only: the target password is never offered to the jump host. Saved passwords and key passphrases (one for the target, one for the jump host) stay in the Harness credential store and are never returned to the browser; short-lived askpass files route each prompt to the matching secret and are deleted once authentication finishes. Commands are non-interactive, so full-screen programs and interactive prompts are unsupported. Tunnels are local forwards only (no reverse forwarding, SOCKS proxy, or reconnect). Disconnecting a profile stops its running tasks and tunnels. The page API requires the authenticated Web GUI.
