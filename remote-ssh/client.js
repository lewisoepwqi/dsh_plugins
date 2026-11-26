window.__ModuleLoader__.load({
  id: '@local/remote-ssh',
  factory(require) {
    const React = require('react')
    const { useState, useEffect, useRef, useCallback } = React
    const el = React.createElement

    const NS = 'remoteSsh'

    const zh = {
      'panel.label': '远程 SSH',
      'page.title': '远程 SSH',
      'page.subtitle': '从 Windows 通过 SSH 连接 Ubuntu / Linux 服务器，浏览远端目录、执行开发命令，并把远端端口映射到本机。',
      'common.retry': '重试',
      'common.refresh': '刷新',
      'common.loading': '正在加载…',
      'common.cancel': '取消',
      'common.copy': '复制',
      'common.copied': '已复制',
      'common.copyFailed': '复制失败，请手动选择地址复制。',
      'common.dismiss': '关闭',
      'errors.authFailed': 'SSH 认证失败：请检查用户名、私钥或密码，以及服务器允许的认证方式。',
      'errors.hostKey': '主机密钥校验失败：服务器密钥未知或已变化，请先核对指纹再更新 known_hosts。',
      'errors.unreachable': '无法连接服务器：请检查地址、端口、网络和防火墙。',
      'errors.profileNotFound': '找不到这个连接配置，它可能已被删除。',
      'errors.profileRequired': '请先选择或保存一个连接配置。',
      'errors.invalidProfile': '连接配置填写不完整或格式不正确。',
      'errors.duplicateProfile': '已有同名的连接配置，请换一个名称。',
      'errors.sshUnavailable': '无法启动 Windows OpenSSH 客户端，请确认已安装 ssh.exe。',
      'errors.tunnelPortBusy': '本机端口已被其他隧道占用，请换一个端口。',
      'errors.tunnelTimeout': '隧道启动超时，服务器可能拒绝了端口转发。',
      'errors.notDirectory': '目标不是目录。',
      'errors.notAccessible': '无法打开这个目录，请检查权限。',
      'errors.dialogUnavailable': '无法打开 Windows 文件选择窗口，请手动输入私钥路径。',
      'errors.generic': '操作失败。',
      'profiles.title': '连接配置',
      'profiles.new': '新建连接',
      'profiles.empty': '还没有 SSH 连接配置。新建一个配置，填写服务器地址和认证方式。',
      'profiles.connected': '已连接',
      'profiles.disconnected': '未连接',
      'profiles.connect': '连接',
      'profiles.disconnect': '断开',
      'profiles.edit': '编辑',
      'profiles.delete': '删除',
      'profiles.deleteConfirm': '删除这个连接配置？',
      'profiles.jumpVia': '跳板机',
      'profiles.home': '远端主目录',
      'profile.form.titleNew': '新建 SSH 连接',
      'profile.form.titleEdit': '编辑 SSH 连接',
      'profile.form.name': '名称',
      'profile.form.namePlaceholder': '例如：开发服务器',
      'profile.form.host': '服务器地址',
      'profile.form.hostPlaceholder': '域名、IP 或 SSH config 别名',
      'profile.form.port': '端口',
      'profile.form.username': '用户名',
      'profile.form.auth': '认证方式',
      'profile.form.authKey': '私钥文件',
      'profile.form.authPassword': '密码',
      'profile.form.authAgent': 'SSH Agent / 默认密钥',
      'profile.form.keyPath': '私钥文件',
      'profile.form.keyPathHint': 'Windows 本机路径；留空则使用 SSH Agent 和默认密钥。',
      'profile.form.browse': '浏览…',
      'profile.form.picking': '等待选择…',
      'profile.form.passphrase': '私钥口令',
      'profile.form.password': '密码',
      'profile.form.secretSaved': '已保存；留空保持不变。',
      'profile.form.secretKeepHint': '留空则保留已保存的密钥口令或密码。',
      'profile.form.defaultDir': '默认远端目录',
      'profile.form.defaultDirHint': '绝对路径或 ~；留空使用远端主目录。',
      'profile.form.hostKey': '主机密钥检查',
      'profile.form.hostKeyAcceptNew': '首次连接自动信任（推荐）',
      'profile.form.hostKeyStrict': '严格（必须已存在于 known_hosts）',
      'profile.form.hostKeyInsecure': '不检查（不推荐）',
      'profile.form.jumpTitle': '通过跳板机（可选）',
      'profile.form.jumpHost': '跳板机地址',
      'profile.form.jumpPort': '跳板机端口',
      'profile.form.jumpUsername': '跳板机用户名',
      'profile.form.jumpKeyPath': '跳板机私钥文件',
      'profile.form.jumpKeyPathHint': '留空则跳板机使用 SSH config、SSH Agent 或默认密钥；填写后用这个密钥单独连接跳板机。',
      'profile.form.jumpPassphrase': '跳板机私钥口令',
      'profile.form.jumpHint': '跳板机默认使用 SSH config、SSH Agent 或默认密钥；目标机的密码不会用于跳板机。',
      'profile.form.save': '保存',
      'profile.form.saving': '正在保存…',
      'profile.form.required': '请填写名称、服务器地址和用户名。',
      'profile.form.portError': '端口必须是 1 到 65535 之间的整数。',
      'profile.form.passwordRequired': '密码认证需要填写密码。',
      'profile.form.connectedHint': '修改已连接的配置会先断开该连接。',
      'connection.title': '连接',
      'connection.hint': '连接后即可浏览远端目录、执行命令和创建隧道。',
      'connection.connect': '连接服务器',
      'connection.connecting': '正在连接…',
      'files.title': '远端目录',
      'files.up': '上一级',
      'files.home': '主目录',
      'files.refresh': '刷新目录',
      'files.pathPlaceholder': '输入远端绝对路径',
      'files.go': '前往',
      'files.useFolder': '设为工作目录',
      'files.openWorkspace': '在工作区打开',
      'files.currentFolder': '当前工作目录',
      'files.empty': '这个目录是空的。',
      'files.truncated': '目录条目过多，只显示前 4000 项。',
      'files.dir': '目录',
      'files.file': '文件',
      'files.link': '链接',
      'files.other': '其他',
      'files.notConnected': '连接后才能浏览目录。',
      'tasks.title': '开发任务',
      'tasks.command': '命令',
      'tasks.commandPlaceholder': '例如：npm test、git status、make build',
      'tasks.commandRequired': '请先输入要执行的命令。',
      'tasks.run': '执行',
      'tasks.running': '正在执行…',
      'tasks.cancel': '停止',
      'tasks.output': '输出',
      'tasks.noOutput': '（没有输出）',
      'tasks.empty': '执行一条远端命令后，输出会显示在这里。命令通过 bash 非交互式运行。',
      'tasks.history': '最近任务',
      'tasks.timeout': '超时（秒）',
      'tasks.workingDir': '工作目录',
      'tasks.truncated': '输出过长，显示的是最新的一段。',
      'tasks.statusRunning': '运行中',
      'tasks.statusDone': '完成',
      'tasks.statusFailed': '失败',
      'tasks.statusTimeout': '超时',
      'tasks.statusCancelled': '已停止',
      'tasks.exitCode': '退出码',
      'tunnels.title': 'SSH 隧道',
      'tunnels.subtitle': '把服务器上的服务映射到本机 127.0.0.1（仅本机可访问）。',
      'tunnels.localPort': '本机端口',
      'tunnels.localPortHint': '留空自动选择空闲端口',
      'tunnels.localPortAuto': '自动',
      'tunnels.localPortError': '本机端口必须是 1–65535 之间的整数。',
      'tunnels.remoteHost': '远端地址',
      'tunnels.remotePort': '远端端口',
      'tunnels.start': '创建隧道',
      'tunnels.stop': '停止',
      'tunnels.empty': '还没有活动隧道。',
      'tunnels.active': '活动隧道',
      'tunnels.copy': '复制地址',
      'tunnels.statusRunning': '运行中',
      'tunnels.statusStopped': '已停止',
      'tunnels.statusFailed': '失败',
      'tunnels.formError': '请填写有效的远端端口（1–65535）。',
      'tunnels.remoteHostHint': '默认 127.0.0.1，即服务器本机。',
      'errors.workspaceDirMissing': '远端目录不存在，请重新选择。',
      'errors.workspaceStartTimeout': '远端 dsh 启动超时，请查看服务器上的 ~/.dsh/remote-web-<端口>.log。',
      'errors.workspaceStartFailed': '远端 dsh 启动失败。',
      'errors.workspacePortBusy': '本机端口已被占用，请关掉占用它的程序后再打开。',
      'errors.workspaceNoPort': '3080–3199 没有可用端口。',
      'errors.workspaceNotFound': '这个工作区已不存在。',
      'errors.duplicateWorkspace': '已有同名的工作区。',
      'errors.invalidWorkspace': '工作区填写不完整。',
      'errors.hostOutdated': 'Host 侧还没加载这个功能——插件代码更新后需要重启 DSH。',
      'workspaces.label': '服务器工作区',
      'workspaces.title': '服务器工作区',
      'workspaces.subtitle': '把服务器上的一个目录做成独立入口。打开后由服务器上的 dsh 在该目录里运行 agent，本机只负责端口转发和窗口。',
      'workspaces.new': '新建工作区',
      'workspaces.empty': '还没有服务器工作区。新建一个，选择连接和远端目录。',
      'workspaces.name': '名称',
      'workspaces.profile': '连接',
      'workspaces.dir': '远端目录',
      'workspaces.dirHint': '绝对路径或 ~，例如 /home/lewis/project。',
      'workspaces.open': '打开',
      'workspaces.opening': '正在启动…',
      'workspaces.stop': '停止',
      'workspaces.delete': '删除',
      'workspaces.deleteConfirm': '删除这个工作区？服务器上的 dsh 进程会被停止。',
      'workspaces.running': '运行中',
      'workspaces.idle': '未运行',
      'workspaces.port': '端口',
      'workspaces.agentHint': '该窗口里的 agent 在服务器上运行，读写文件和执行命令都在服务器。',
      'workspaces.windowBlocked': '已就绪，但没能自动打开窗口。手动打开这个地址：',
      'workspaces.browse': '浏览目录',
      'workspaces.useFolder': '选用此目录',
      'workspaces.formTitle': '新建服务器工作区',
      'workspaces.pickTitle': '添加服务器工作区',
      'workspaces.pickHint': '进入目标目录，点「在这里打开」即可。名称按目录名自动生成。',
      'workspaces.openHere': '在这里打开',
      'workspaces.editTitle': '编辑服务器工作区',
      'workspaces.formHint': '打开时会在这个目录启动 dsh web，并把端口转发到本机。',
      'workspaces.save': '保存',
      'workspaces.saveAndOpen': '保存并打开',
      'workspaces.saving': '正在保存…',
      'workspaces.dirRequired': '请选择或填写远端目录。',
      'workspaces.profileRequired': '请选择连接。',
      'workspaces.needConnect': '先连接这个 SSH 配置，才能浏览远端目录。',
    }

    const en = {
      'panel.label': 'Remote SSH',
      'page.title': 'Remote SSH',
      'page.subtitle': 'Connect from Windows to an Ubuntu or Linux server over SSH, browse remote folders, run development commands, and expose remote ports on this machine.',
      'common.retry': 'Retry',
      'common.refresh': 'Refresh',
      'common.loading': 'Loading…',
      'common.cancel': 'Cancel',
      'common.copy': 'Copy',
      'common.copied': 'Copied',
      'common.copyFailed': 'Could not copy; select the address and copy it manually.',
      'common.dismiss': 'Dismiss',
      'errors.authFailed': 'SSH authentication failed. Check the username, private key or password, and the authentication methods the server allows.',
      'errors.hostKey': 'Host key verification failed. The server key is unknown or changed; compare its fingerprint before updating known_hosts.',
      'errors.unreachable': 'Could not reach the server. Check the host, port, network, and firewall.',
      'errors.profileNotFound': 'That connection profile no longer exists.',
      'errors.profileRequired': 'Choose or save a connection profile first.',
      'errors.invalidProfile': 'The connection profile is incomplete or malformed.',
      'errors.duplicateProfile': 'A connection profile already uses that name.',
      'errors.sshUnavailable': 'The Windows OpenSSH client could not start. Confirm that ssh.exe is installed.',
      'errors.tunnelPortBusy': 'Another tunnel already uses that local port; choose a different one.',
      'errors.tunnelTimeout': 'The tunnel did not start in time; the server may refuse port forwarding.',
      'errors.notDirectory': 'That target is not a directory.',
      'errors.notAccessible': 'That directory could not be opened; check its permissions.',
      'errors.dialogUnavailable': 'The Windows file dialog could not open; type the private key path instead.',
      'errors.generic': 'The operation failed.',
      'profiles.title': 'Connections',
      'profiles.new': 'New connection',
      'profiles.empty': 'No SSH connections yet. Add one with the server address and authentication details.',
      'profiles.connected': 'Connected',
      'profiles.disconnected': 'Disconnected',
      'profiles.connect': 'Connect',
      'profiles.disconnect': 'Disconnect',
      'profiles.edit': 'Edit',
      'profiles.delete': 'Delete',
      'profiles.deleteConfirm': 'Delete this connection profile?',
      'profiles.jumpVia': 'jump',
      'profiles.home': 'Remote home',
      'profile.form.titleNew': 'New SSH connection',
      'profile.form.titleEdit': 'Edit SSH connection',
      'profile.form.name': 'Name',
      'profile.form.namePlaceholder': 'For example: Dev server',
      'profile.form.host': 'Server',
      'profile.form.hostPlaceholder': 'Hostname, IP, or SSH config alias',
      'profile.form.port': 'Port',
      'profile.form.username': 'Username',
      'profile.form.auth': 'Authentication',
      'profile.form.authKey': 'Private key file',
      'profile.form.authPassword': 'Password',
      'profile.form.authAgent': 'SSH agent / default keys',
      'profile.form.keyPath': 'Private key file',
      'profile.form.keyPathHint': 'A path on this Windows machine; leave blank to use the SSH agent and default keys.',
      'profile.form.browse': 'Browse…',
      'profile.form.picking': 'Waiting…',
      'profile.form.passphrase': 'Key passphrase',
      'profile.form.password': 'Password',
      'profile.form.secretSaved': 'Saved; leave blank to keep it.',
      'profile.form.secretKeepHint': 'Leave blank to keep the saved passphrase or password.',
      'profile.form.defaultDir': 'Default remote directory',
      'profile.form.defaultDirHint': 'An absolute path or ~; leaves blank to use the remote home.',
      'profile.form.hostKey': 'Host key checking',
      'profile.form.hostKeyAcceptNew': 'Trust on first use (recommended)',
      'profile.form.hostKeyStrict': 'Strict (must already be in known_hosts)',
      'profile.form.hostKeyInsecure': 'Do not check (not recommended)',
      'profile.form.jumpTitle': 'Through a jump host (optional)',
      'profile.form.jumpHost': 'Jump host',
      'profile.form.jumpPort': 'Jump port',
      'profile.form.jumpUsername': 'Jump username',
      'profile.form.jumpKeyPath': 'Jump host private key',
      'profile.form.jumpKeyPathHint': 'Leave blank to let the jump host use SSH config, the SSH agent, or default keys; a file here connects to the jump host with that key alone.',
      'profile.form.jumpPassphrase': 'Jump key passphrase',
      'profile.form.jumpHint': 'The jump host uses SSH config, the SSH agent, or default keys by default; the target password is never used for the jump host.',
      'profile.form.save': 'Save',
      'profile.form.saving': 'Saving…',
      'profile.form.required': 'Name, server, and username are required.',
      'profile.form.portError': 'Port must be an integer from 1 to 65535.',
      'profile.form.passwordRequired': 'Password authentication requires a password.',
      'profile.form.connectedHint': 'Editing a connected profile disconnects it first.',
      'connection.title': 'Connection',
      'connection.hint': 'Connect to browse remote folders, run commands, and create tunnels.',
      'connection.connect': 'Connect to server',
      'connection.connecting': 'Connecting…',
      'files.title': 'Remote files',
      'files.up': 'Up',
      'files.home': 'Home',
      'files.refresh': 'Refresh directory',
      'files.pathPlaceholder': 'Enter an absolute remote path',
      'files.go': 'Go',
      'files.useFolder': 'Use as working directory',
      'files.openWorkspace': 'Open in workspace',
      'files.currentFolder': 'Working directory',
      'files.empty': 'This directory is empty.',
      'files.truncated': 'Too many entries; the first 4000 are shown.',
      'files.dir': 'Directory',
      'files.file': 'File',
      'files.link': 'Link',
      'files.other': 'Other',
      'files.notConnected': 'Connect first to browse remote files.',
      'tasks.title': 'Development tasks',
      'tasks.command': 'Command',
      'tasks.commandPlaceholder': 'For example: npm test, git status, make build',
      'tasks.commandRequired': 'Enter a command to run first.',
      'tasks.run': 'Run',
      'tasks.running': 'Running…',
      'tasks.cancel': 'Stop',
      'tasks.output': 'Output',
      'tasks.noOutput': '(no output)',
      'tasks.empty': 'Run a remote command and its output appears here. Commands run non-interactively through bash.',
      'tasks.history': 'Recent tasks',
      'tasks.timeout': 'Timeout (seconds)',
      'tasks.workingDir': 'Working directory',
      'tasks.truncated': 'The output is long; only the newest part is shown.',
      'tasks.statusRunning': 'Running',
      'tasks.statusDone': 'Done',
      'tasks.statusFailed': 'Failed',
      'tasks.statusTimeout': 'Timed out',
      'tasks.statusCancelled': 'Stopped',
      'tasks.exitCode': 'exit code',
      'tunnels.title': 'SSH tunnels',
      'tunnels.subtitle': 'Map a service on the server to this machine at 127.0.0.1; only this machine can reach it.',
      'tunnels.localPort': 'Local port',
      'tunnels.localPortHint': 'Leave blank to choose a free port',
      'tunnels.localPortAuto': 'Auto',
      'tunnels.localPortError': 'The local port must be an integer from 1 to 65535.',
      'tunnels.remoteHost': 'Remote host',
      'tunnels.remotePort': 'Remote port',
      'tunnels.start': 'Start tunnel',
      'tunnels.stop': 'Stop',
      'tunnels.empty': 'No active tunnels yet.',
      'tunnels.active': 'Active tunnels',
      'tunnels.copy': 'Copy URL',
      'tunnels.statusRunning': 'Running',
      'tunnels.statusStopped': 'Stopped',
      'tunnels.statusFailed': 'Failed',
      'tunnels.formError': 'Enter a valid remote port (1–65535).',
      'tunnels.remoteHostHint': 'Defaults to 127.0.0.1 on the server.',
      'errors.workspaceDirMissing': 'That remote directory does not exist; pick another one.',
      'errors.workspaceStartTimeout': 'The remote dsh did not start in time; read ~/.dsh/remote-web-<port>.log on the server.',
      'errors.workspaceStartFailed': 'The remote dsh could not be started.',
      'errors.workspacePortBusy': 'That local port is already in use; stop whatever owns it and open the workspace again.',
      'errors.workspaceNoPort': 'No free port between 3080 and 3199.',
      'errors.workspaceNotFound': 'That server workspace no longer exists.',
      'errors.duplicateWorkspace': 'A server workspace already uses that name.',
      'errors.invalidWorkspace': 'The server workspace is incomplete.',
      'errors.hostOutdated': 'The Host has not loaded this action yet; updated plugin code needs a DSH restart.',
      'workspaces.label': 'Server workspaces',
      'workspaces.title': 'Server workspaces',
      'workspaces.subtitle': 'Open one directory on a server as its own entry. The dsh running there works in that directory; this machine only forwards the port and opens the window.',
      'workspaces.new': 'New workspace',
      'workspaces.empty': 'No server workspaces yet. Add one with a connection and a remote directory.',
      'workspaces.name': 'Name',
      'workspaces.profile': 'Connection',
      'workspaces.dir': 'Remote directory',
      'workspaces.dirHint': 'An absolute path or ~, for example /home/lewis/project.',
      'workspaces.open': 'Open',
      'workspaces.opening': 'Starting…',
      'workspaces.stop': 'Stop',
      'workspaces.delete': 'Delete',
      'workspaces.deleteConfirm': 'Delete this server workspace? Its dsh process on the server is stopped.',
      'workspaces.running': 'Running',
      'workspaces.idle': 'Not running',
      'workspaces.port': 'Port',
      'workspaces.agentHint': 'The agent in that window runs on the server; files and commands are the server\'s.',
      'workspaces.windowBlocked': 'Ready, but the window could not be opened. Open this address manually:',
      'workspaces.browse': 'Browse',
      'workspaces.useFolder': 'Use this directory',
      'workspaces.formTitle': 'New server workspace',
      'workspaces.pickTitle': 'Add a server workspace',
      'workspaces.pickHint': 'Step into the directory and choose Open here. The name comes from the directory.',
      'workspaces.openHere': 'Open here',
      'workspaces.editTitle': 'Edit server workspace',
      'workspaces.formHint': 'Opening it starts dsh web in this directory and forwards its port to this machine.',
      'workspaces.save': 'Save',
      'workspaces.saveAndOpen': 'Save and open',
      'workspaces.saving': 'Saving…',
      'workspaces.dirRequired': 'Pick or type a remote directory.',
      'workspaces.profileRequired': 'Choose a connection.',
      'workspaces.needConnect': 'Connect this SSH profile first to browse remote directories.',
    }

    async function callApi(action, payload = {}) {
      let response
      try {
        response = await fetch('/remote-ssh/api', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, ...payload }),
        })
      } catch (error) {
        const failure = new Error(`The request could not be sent (${error.message}).`)
        failure.code = 'network'
        throw failure
      }
      let data
      try {
        data = await response.json()
      } catch {
        const failure = new Error(`The Host returned an unreadable response (HTTP ${response.status}).`)
        failure.code = 'invalid-response'
        throw failure
      }
      if (!data || data.ok !== true) {
        const error = new Error(data?.error?.message || `The request failed (HTTP ${response.status}).`)
        error.code = data?.error?.code
        throw error
      }
      return data.value
    }

    /** Localized headline plus the Host's own diagnostic for one failed action. */
    function describeFailure(t, failure) {
      const known = {
        'auth-failed': 'errors.authFailed',
        'host-key': 'errors.hostKey',
        'unreachable': 'errors.unreachable',
        'profile-not-found': 'errors.profileNotFound',
        'profile-required': 'errors.profileRequired',
        'invalid-profile': 'errors.invalidProfile',
        'duplicate-profile': 'errors.duplicateProfile',
        'ssh-unavailable': 'errors.sshUnavailable',
        'tunnel-port-busy': 'errors.tunnelPortBusy',
        'tunnel-timeout': 'errors.tunnelTimeout',
        'dialog-unavailable': 'errors.dialogUnavailable',
        'not-directory': 'errors.notDirectory',
        'not-accessible': 'errors.notAccessible',
        'workspace-dir-missing': 'errors.workspaceDirMissing',
        'workspace-start-timeout': 'errors.workspaceStartTimeout',
        'workspace-start-failed': 'errors.workspaceStartFailed',
        'workspace-port-busy': 'errors.workspacePortBusy',
        'workspace-no-port': 'errors.workspaceNoPort',
        'workspace-not-found': 'errors.workspaceNotFound',
        'duplicate-workspace': 'errors.duplicateWorkspace',
        'invalid-workspace': 'errors.invalidWorkspace',
        'unknown-action': 'errors.hostOutdated',
      }[failure?.code]
      const detail = typeof failure?.message === 'string' ? failure.message : ''
      if (known !== undefined) {
        const headline = t(known)
        return { message: headline, detail: detail === headline ? '' : detail }
      }
      if (detail.length > 0) return { message: detail, detail: '' }
      return { message: t('errors.generic'), detail: '' }
    }

    function Button({ label, variant = 'secondary', small = false, ...rest }) {
      return el('button', {
        type: 'button',
        ...rest,
        className: `rssh-btn rssh-btn-${variant}${small ? ' rssh-btn-sm' : ''}${rest.className ? ` ${rest.className}` : ''}`,
      }, label)
    }

    function Field({ label, hint, children }) {
      return el('label', { className: 'rssh-field' },
        el('span', { className: 'rssh-field-label' }, label),
        children,
        hint ? el('span', { className: 'rssh-field-hint' }, hint) : null,
      )
    }

    function StatusDot({ ok }) {
      return el('span', { className: `rssh-dot${ok ? ' is-on' : ''}`, 'aria-hidden': true })
    }

    function SidebarIcon({ size = 18 }) {
      return el('svg', {
        viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true, focusable: 'false',
        style: { display: 'block' },
      },
      el('rect', {
        x: 2.5, y: 3.5, width: 19, height: 15, rx: 2.5, fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.5,
      }),
      el('path', {
        d: 'M6.5 8l2 2-2 2', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5,
        strokeLinecap: 'round', strokeLinejoin: 'round',
      }),
      el('path', {
        d: 'M11.5 12.5h5', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5,
        strokeLinecap: 'round',
      }),
      el('path', {
        d: 'M8 19.5v2M16 19.5v2', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5,
        strokeLinecap: 'round',
      }),
      )
    }

    function formatBytes(bytes) {
      if (!Number.isFinite(bytes) || bytes < 0) return '—'
      if (bytes < 1024) return `${bytes} B`
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
      if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
      return `${(bytes / 1024 / 1024 / 1024).toFixed(1)} GB`
    }

    function formatTime(seconds) {
      if (!Number.isFinite(seconds) || seconds <= 0) return '—'
      try {
        return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
          .format(new Date(seconds * 1000))
      } catch {
        return '—'
      }
    }

    function parentPath(path) {
      if (!path || path === '/') return '/'
      const parts = path.split('/').filter(Boolean)
      if (parts.length <= 1) return '/'
      return `/${parts.slice(0, -1).join('/')}`
    }

    function pathCrumbs(path) {
      const parts = String(path || '/').split('/').filter(Boolean)
      const items = [{ label: '/', path: '/' }]
      let current = ''
      for (const part of parts) {
        current += `/${part}`
        items.push({ label: part, path: current })
      }
      return items
    }

    function taskStatusLabel(t, status) {
      switch (status) {
        case 'done': return t('tasks.statusDone')
        case 'failed': return t('tasks.statusFailed')
        case 'timeout': return t('tasks.statusTimeout')
        case 'cancelled': return t('tasks.statusCancelled')
        default: return t('tasks.statusRunning')
      }
    }

    function tunnelStatusLabel(t, status) {
      if (status === 'running') return t('tunnels.statusRunning')
      if (status === 'failed') return t('tunnels.statusFailed')
      return t('tunnels.statusStopped')
    }

    function ProfileEditor({ t, profile, serverError, saving, onCancel, onSave, onPickKeyFile }) {
      const initial = {
        id: profile?.id ?? '',
        name: profile?.name ?? '',
        host: profile?.host ?? '',
        port: String(profile?.port ?? 22),
        username: profile?.username ?? '',
        authMethod: profile?.authMethod ?? 'key',
        keyPath: profile?.keyPath ?? '',
        defaultDir: profile?.defaultDir ?? '',
        hostKeyPolicy: profile?.hostKeyPolicy ?? 'accept-new',
        jumpHost: profile?.jump?.host ?? '',
        jumpPort: String(profile?.jump?.port ?? 22),
        jumpUsername: profile?.jump?.username ?? '',
        jumpKeyPath: profile?.jump?.keyPath ?? '',
        jumpPassphrase: '',
        hasJumpPassphrase: Boolean(profile?.jump?.hasPassphrase),
        password: '',
        passphrase: '',
        hasPassword: Boolean(profile?.hasPassword),
        hasPassphrase: Boolean(profile?.hasPassphrase),
      }
      const [draft, setDraft] = useState(initial)
      const [error, setError] = useState('')
      const update = (key, value) => setDraft(current => ({ ...current, [key]: value }))
      const save = () => {
        if (draft.name.trim() === '' || draft.host.trim() === '' || draft.username.trim() === '') {
          setError(t('profile.form.required'))
          return
        }
        const port = Number(draft.port)
        if (!Number.isInteger(port) || port < 1 || port > 65535) {
          setError(t('profile.form.portError'))
          return
        }
        let jump = null
        if (draft.jumpHost.trim() !== '') {
          const jumpPort = Number(draft.jumpPort)
          if (!Number.isInteger(jumpPort) || jumpPort < 1 || jumpPort > 65535) {
            setError(t('profile.form.portError'))
            return
          }
          jump = {
            host: draft.jumpHost.trim(),
            port: jumpPort,
            username: draft.jumpUsername.trim(),
          }
          const jumpKeyPath = draft.jumpKeyPath.trim()
          if (jumpKeyPath !== '') jump.keyPath = jumpKeyPath
          if (jumpKeyPath !== '' && draft.jumpPassphrase !== '') jump.passphrase = draft.jumpPassphrase
        }
        if (draft.authMethod === 'password' && draft.password === '' && !draft.hasPassword) {
          setError(t('profile.form.passwordRequired'))
          return
        }
        const payload = {
          ...draft.id ? { id: draft.id } : {},
          name: draft.name.trim(),
          host: draft.host.trim(),
          port,
          username: draft.username.trim(),
          authMethod: draft.authMethod,
          keyPath: draft.keyPath.trim(),
          defaultDir: draft.defaultDir.trim(),
          hostKeyPolicy: draft.hostKeyPolicy,
          jump,
        }
        if (draft.password !== '') payload.password = draft.password
        if (draft.passphrase !== '') payload.passphrase = draft.passphrase
        setError('')
        onSave(payload)
      }
      const dialogRef = useRef(null)
      const nameRef = useRef(null)
      // The page re-renders on every state poll, so the keydown effect keeps
      // the latest props in refs: re-running it would refocus the first field
      // and pull focus out of whatever the user is typing in.
      const onCancelRef = useRef(onCancel)
      onCancelRef.current = onCancel
      const savingRef = useRef(saving)
      savingRef.current = saving
      useEffect(() => {
        nameRef.current?.focus()
      }, [])
      useEffect(() => {
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            if (!savingRef.current) onCancelRef.current()
            return
          }
          if (event.key !== 'Tab') return
          const root = dialogRef.current
          if (root === null) return
          const focusable = [...root.querySelectorAll('button, input, select, textarea, a[href]')]
            .filter(node => !node.disabled && node.getAttribute('tabindex') !== '-1')
          if (focusable.length === 0) return
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          if (event.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
        }
        document.addEventListener('keydown', onKeyDown, true)
        return () => document.removeEventListener('keydown', onKeyDown, true)
      }, [])
      const [picking, setPicking] = useState('')
      const browseKeyFile = async (field) => {
        setPicking(field)
        try {
          const picked = await onPickKeyFile()
          if (typeof picked === 'string' && picked.length > 0) {
            update(field, picked)
            setError('')
          }
        } catch (failure) {
          const described = describeFailure(t, failure)
          setError(described.message)
        } finally {
          setPicking('')
        }
      }
      return el('div', {
        className: 'rssh-overlay',
        role: 'dialog',
        'aria-modal': true,
        'aria-label': profile ? t('profile.form.titleEdit') : t('profile.form.titleNew'),
      },
      el('div', { className: 'rssh-dialog', ref: dialogRef, tabIndex: -1 },
        el('div', { className: 'rssh-dialog-head' },
          el('div', null,
            el('h2', { className: 'rssh-dialog-title' }, profile ? t('profile.form.titleEdit') : t('profile.form.titleNew')),
            profile?.name ? el('p', { className: 'rssh-dialog-subtitle' }, profile.name) : null,
          ),
          el(Button, { label: t('common.cancel'), variant: 'ghost', small: true, onClick: onCancel, disabled: saving }),
        ),
        el('form', {
          className: 'rssh-form',
          onSubmit: (event) => { event.preventDefault(); save() },
        },
          el('div', { className: 'rssh-form-grid' },
            el(Field, { label: t('profile.form.name') },
              el('input', {
                className: 'rssh-input', value: draft.name, ref: nameRef, maxLength: 80,
                placeholder: t('profile.form.namePlaceholder'),
                onChange: event => update('name', event.target.value),
              }),
            ),
            el(Field, { label: t('profile.form.host') },
              el('input', {
                className: 'rssh-input', value: draft.host, spellCheck: false,
                placeholder: t('profile.form.hostPlaceholder'),
                onChange: event => update('host', event.target.value),
              }),
            ),
            el(Field, { label: t('profile.form.port') },
              el('input', {
                className: 'rssh-input', value: draft.port, inputMode: 'numeric',
                onChange: event => update('port', event.target.value),
              }),
            ),
            el(Field, { label: t('profile.form.username') },
              el('input', {
                className: 'rssh-input', value: draft.username, spellCheck: false,
                onChange: event => update('username', event.target.value),
              }),
            ),
            el(Field, { label: t('profile.form.auth') },
              el('select', {
                className: 'rssh-input', value: draft.authMethod,
                onChange: event => update('authMethod', event.target.value),
              },
              el('option', { value: 'key' }, t('profile.form.authKey')),
              el('option', { value: 'password' }, t('profile.form.authPassword')),
              el('option', { value: 'agent' }, t('profile.form.authAgent')),
              ),
            ),
            el(Field, { label: t('profile.form.hostKey') },
              el('select', {
                className: 'rssh-input', value: draft.hostKeyPolicy,
                onChange: event => update('hostKeyPolicy', event.target.value),
              },
              el('option', { value: 'accept-new' }, t('profile.form.hostKeyAcceptNew')),
              el('option', { value: 'strict' }, t('profile.form.hostKeyStrict')),
              el('option', { value: 'insecure' }, t('profile.form.hostKeyInsecure')),
              ),
            ),
            draft.authMethod === 'key' ? el(Field, {
              label: t('profile.form.keyPath'),
              hint: t('profile.form.keyPathHint'),
            },
            el('div', { className: 'rssh-input-with-action' },
              el('input', {
                className: 'rssh-input', value: draft.keyPath, spellCheck: false,
                placeholder: 'C:\\Users\\you\\.ssh\\id_ed25519',
                onChange: event => update('keyPath', event.target.value),
              }),
              el(Button, {
                label: picking === 'keyPath' ? t('profile.form.picking') : t('profile.form.browse'),
                variant: 'secondary',
                disabled: picking !== '' || saving,
                onClick: () => { void browseKeyFile('keyPath') },
              }),
            ),
            ) : null,
            draft.authMethod === 'password' ? el(Field, {
              label: t('profile.form.password'),
              hint: draft.hasPassword ? t('profile.form.secretSaved') : null,
            },
            el('input', {
              className: 'rssh-input', type: 'password', value: draft.password, autoComplete: 'new-password',
              placeholder: draft.hasPassword ? '••••••••' : '',
              onChange: event => update('password', event.target.value),
            }),
            ) : null,
            draft.authMethod === 'key' ? el(Field, {
              label: t('profile.form.passphrase'),
              hint: draft.hasPassphrase ? t('profile.form.secretSaved') : null,
            },
            el('input', {
              className: 'rssh-input', type: 'password', value: draft.passphrase, autoComplete: 'new-password',
              placeholder: draft.hasPassphrase ? '••••••••' : '',
              onChange: event => update('passphrase', event.target.value),
            }),
            ) : null,
            el(Field, {
              label: t('profile.form.defaultDir'),
              hint: t('profile.form.defaultDirHint'),
            },
            el('input', {
              className: 'rssh-input', value: draft.defaultDir, spellCheck: false,
              placeholder: '/home/ubuntu/project',
              onChange: event => update('defaultDir', event.target.value),
            }),
            ),
          ),
          el('div', { className: 'rssh-form-section' },
            el('h3', { className: 'rssh-form-section-title' }, t('profile.form.jumpTitle')),
            el('div', { className: 'rssh-form-grid' },
              el(Field, { label: t('profile.form.jumpHost') },
                el('input', {
                  className: 'rssh-input', value: draft.jumpHost, spellCheck: false,
                  placeholder: 'bastion.example.com',
                  onChange: event => update('jumpHost', event.target.value),
                }),
              ),
              el(Field, { label: t('profile.form.jumpPort') },
                el('input', {
                  className: 'rssh-input', value: draft.jumpPort, inputMode: 'numeric',
                  onChange: event => update('jumpPort', event.target.value),
                }),
              ),
              el(Field, { label: t('profile.form.jumpUsername') },
                el('input', {
                  className: 'rssh-input', value: draft.jumpUsername, spellCheck: false,
                  placeholder: 'ubuntu',
                  onChange: event => update('jumpUsername', event.target.value),
                }),
              ),
              draft.jumpHost.trim() !== '' ? el(Field, {
                label: t('profile.form.jumpKeyPath'),
                hint: t('profile.form.jumpKeyPathHint'),
              },
              el('div', { className: 'rssh-input-with-action' },
                el('input', {
                  className: 'rssh-input', value: draft.jumpKeyPath, spellCheck: false,
                  placeholder: 'C:\\Users\\you\\.ssh\\bastion_ed25519',
                  onChange: event => update('jumpKeyPath', event.target.value),
                }),
                el(Button, {
                  label: picking === 'jumpKeyPath' ? t('profile.form.picking') : t('profile.form.browse'),
                  variant: 'secondary',
                  disabled: picking !== '' || saving,
                  onClick: () => { void browseKeyFile('jumpKeyPath') },
                }),
              ),
              ) : null,
              draft.jumpHost.trim() !== '' && draft.jumpKeyPath.trim() !== '' ? el(Field, {
                label: t('profile.form.jumpPassphrase'),
                hint: draft.hasJumpPassphrase ? t('profile.form.secretSaved') : null,
              },
              el('input', {
                className: 'rssh-input', type: 'password', value: draft.jumpPassphrase, autoComplete: 'new-password',
                placeholder: draft.hasJumpPassphrase ? '••••••••' : '',
                onChange: event => update('jumpPassphrase', event.target.value),
              }),
              ) : null,
            ),
            el('p', { className: 'rssh-hint' }, t('profile.form.jumpHint')),
          ),
          profile?.connected ? el('p', { className: 'rssh-warning' }, t('profile.form.connectedHint')) : null,
          error || serverError ? el('p', { className: 'rssh-form-error', role: 'alert' }, error || serverError) : null,
          el('div', { className: 'rssh-form-actions' },
            el(Button, { label: t('common.cancel'), variant: 'ghost', onClick: onCancel, disabled: saving }),
            el(Button, {
              label: saving ? t('profile.form.saving') : t('profile.form.save'),
              variant: 'primary',
              disabled: saving,
              onClick: save,
            }),
          ),
        ),
      ),
      )
    }

    function RemoteSshPage({ t }) {
      const [snapshot, setSnapshot] = useState({ profiles: [], connections: [], tasks: [], tunnels: [] })
      const [selectedId, setSelectedId] = useState(null)
      const [tab, setTab] = useState('files')
      const [listing, setListing] = useState(null)
      const [path, setPath] = useState('')
      const [cwd, setCwd] = useState('')
      const [loading, setLoading] = useState(true)
      const [failure, setFailure] = useState(null)
      const [busy, setBusy] = useState('')
      const [editor, setEditor] = useState(null)
      const [editorError, setEditorError] = useState('')
      const editorTriggerRef = useRef(null)
      const [deleteConfirm, setDeleteConfirm] = useState(null)
      const [command, setCommand] = useState('')
      const [timeoutSec, setTimeoutSec] = useState(600)
      const [tunnelForm, setTunnelForm] = useState({ localPort: '', remoteHost: '127.0.0.1', remotePort: '' })
      const [task, setTask] = useState(null)
      const [activeTaskId, setActiveTaskId] = useState(null)
      const [copied, setCopied] = useState('')
      const pollRef = useRef(null)
      const outputRef = useRef(null)
      const selected = snapshot.profiles.find(profile => profile.id === selectedId) ?? null

      /** Report one failed action with a retry only when retrying that action is meaningful. */
      const report = useCallback((error, retry) => {
        setFailure({ ...describeFailure(t, error), retry: retry ?? null })
      }, [t])
      const clearFailure = useCallback(() => setFailure(null), [])

      const refresh = useCallback(async () => {
        try {
          const next = await callApi('state')
          const safe = {
            profiles: Array.isArray(next?.profiles) ? next.profiles : [],
            connections: Array.isArray(next?.connections) ? next.connections : [],
            tasks: Array.isArray(next?.tasks) ? next.tasks : [],
            tunnels: Array.isArray(next?.tunnels) ? next.tunnels : [],
          }
          setSnapshot(safe)
          setSelectedId(current => {
            if (current !== null && safe.profiles.some(profile => profile.id === current)) return current
            return safe.profiles.find(profile => profile.connected)?.id ?? safe.profiles[0]?.id ?? null
          })
        } catch (error) {
          setFailure({ ...describeFailure(t, error), retry: null })
        } finally {
          setLoading(false)
        }
      }, [t])

      const loadDirectory = useCallback(async (profile, targetPath) => {
        if (!profile) return
        setBusy('files')
        try {
          const next = await callApi('fs/list', { profile: profile.id, path: targetPath || undefined })
          setListing(next)
          setPath(next.path)
          setCwd(current => current || next.path)
          clearFailure()
        } catch (error) {
          report(error, () => { void loadDirectory(profile, targetPath) })
        } finally {
          setBusy('')
        }
      }, [clearFailure, report])

      const openAsWorkspace = useCallback(async (folder) => {
        const profile = snapshot.profiles.find(candidate => candidate.id === selectedId)
        if (!profile || !folder) return
        setBusy('workspace')
        clearFailure()
        try {
          const opened = await callApi('workspace/open-path', { profileId: profile.id, dir: folder })
          if (!opened.windowOpened) {
            setFailure({ message: t('workspaces.windowBlocked'), detail: opened.url, retry: null })
          }
          await refresh()
        } catch (error) {
          report(error, () => { void openAsWorkspace(folder) })
        } finally {
          setBusy('')
        }
      }, [clearFailure, refresh, report, selectedId, snapshot.profiles, t])

      useEffect(() => {
        void refresh()
        const timer = setInterval(() => { void refresh() }, 5000)
        return () => clearInterval(timer)
      }, [refresh])

      useEffect(() => {
        setListing(null)
        setPath('')
        setTask(null)
        setActiveTaskId(null)
        setFailure(null)
        const profile = snapshot.profiles.find(candidate => candidate.id === selectedId)
        if (!profile) {
          setCwd('')
          return
        }
        const start = profile.defaultDir || profile.home || ''
        setCwd(start)
        if (profile.connected) void loadDirectory(profile, start || undefined)
      }, [selectedId, selected?.connected, loadDirectory])

      useEffect(() => {
        if (!activeTaskId) return
        if (pollRef.current !== null) clearInterval(pollRef.current)
        let cancelled = false
        const poll = async () => {
          if (cancelled) return
          try {
            const next = await callApi('exec/poll', { taskId: activeTaskId })
            if (cancelled) return
            setTask(next)
            if (next.status !== 'running') {
              if (pollRef.current !== null) {
                clearInterval(pollRef.current)
                pollRef.current = null
              }
              void refresh()
            }
          } catch (error) {
            if (!cancelled) report(error, null)
            if (pollRef.current !== null) {
              clearInterval(pollRef.current)
              pollRef.current = null
            }
          }
        }
        void poll()
        pollRef.current = setInterval(() => { void poll() }, 750)
        return () => {
          cancelled = true
          if (pollRef.current !== null) {
            clearInterval(pollRef.current)
            pollRef.current = null
          }
        }
      }, [activeTaskId, refresh])

      useEffect(() => {
        if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight
      }, [task?.output, task?.status])

      const connectProfile = async (profile) => {
        setBusy(`connect:${profile.id}`)
        clearFailure()
        try {
          const result = await callApi('connect', { profile: profile.id })
          await refresh()
          const start = profile.defaultDir || result.connection.home
          setCwd(start)
          await loadDirectory(profile, start)
          setTab('files')
        } catch (error) {
          report(error, () => { void connectProfile(profile) })
        } finally {
          setBusy('')
        }
      }

      const disconnectProfile = async (profile) => {
        setBusy(`disconnect:${profile.id}`)
        clearFailure()
        try {
          await callApi('disconnect', { profile: profile.id })
          await refresh()
          setListing(null)
          setTask(null)
          setActiveTaskId(null)
        } catch (error) {
          report(error, () => { void disconnectProfile(profile) })
        } finally {
          setBusy('')
        }
      }

      const saveProfile = async (draft) => {
        setBusy('save')
        setEditorError('')
        try {
          const saved = await callApi('profiles/save', { profile: draft })
          setEditor(null)
          setEditorError('')
          await refresh()
          setSelectedId(saved.id)
        } catch (error) {
          const described = describeFailure(t, error)
          setEditorError(described.detail ? `${described.message}\n${described.detail}` : described.message)
        } finally {
          setBusy('')
        }
      }

      const openEditor = (profile) => {
        editorTriggerRef.current = document.activeElement
        setEditorError('')
        setEditor(profile ?? {})
      }

      const pickKeyFile = async () => {
        const result = await callApi('local/pick-file')
        return typeof result?.path === 'string' && result.path.length > 0 ? result.path : null
      }

      const closeEditor = () => {
        setEditor(null)
        setEditorError('')
        const trigger = editorTriggerRef.current
        editorTriggerRef.current = null
        if (trigger && typeof trigger.focus === 'function') {
          setTimeout(() => trigger.focus(), 0)
        }
      }

      const deleteProfile = async (profile) => {
        setBusy(`delete:${profile.id}`)
        clearFailure()
        try {
          await callApi('profiles/delete', { profile: profile.id })
          setDeleteConfirm(null)
          if (selectedId === profile.id) {
            setSelectedId(null)
            setListing(null)
            setTask(null)
            setActiveTaskId(null)
          }
          await refresh()
        } catch (error) {
          report(error, () => { void deleteProfile(profile) })
        } finally {
          setBusy('')
        }
      }

      const runTask = async () => {
        if (!selected) return
        if (command.trim() === '') {
          setFailure({ message: t('tasks.commandRequired'), detail: '', retry: null })
          return
        }
        setBusy('run')
        clearFailure()
        try {
          const started = await callApi('exec/start', {
            profile: selected.id,
            command,
            cwd: cwd || listing?.path || undefined,
            timeoutSeconds: Number(timeoutSec) || 600,
          })
          setTask(started)
          setActiveTaskId(started.id)
          setTab('tasks')
          await refresh()
        } catch (error) {
          report(error, () => { void runTask() })
        } finally {
          setBusy('')
        }
      }

      const cancelTask = async () => {
        if (!activeTaskId) return
        setBusy('cancel')
        try {
          const next = await callApi('exec/cancel', { taskId: activeTaskId })
          setTask(next)
        } catch (error) {
          report(error, () => { void cancelTask() })
        } finally {
          setBusy('')
        }
      }

      const openTask = async (id) => {
        setTab('tasks')
        setActiveTaskId(id)
        try {
          setTask(await callApi('exec/poll', { taskId: id }))
        } catch (error) {
          report(error, null)
        }
      }

      const startTunnel = async (form) => {
        if (!selected) return
        const remotePort = Number(form.remotePort)
        if (!Number.isInteger(remotePort) || remotePort < 1 || remotePort > 65535) {
          setFailure({ message: t('tunnels.formError'), detail: '', retry: null })
          return
        }
        const localPort = form.localPort.trim() === '' ? undefined : Number(form.localPort)
        if (localPort !== undefined && (!Number.isInteger(localPort) || localPort < 1 || localPort > 65535)) {
          setFailure({ message: t('tunnels.localPortError'), detail: '', retry: null })
          return
        }
        setBusy('tunnel')
        clearFailure()
        try {
          await callApi('tunnel/start', {
            profile: selected.id,
            localPort,
            remoteHost: form.remoteHost.trim() || '127.0.0.1',
            remotePort,
          })
          await refresh()
        } catch (error) {
          report(error, () => { void startTunnel(form) })
        } finally {
          setBusy('')
        }
      }

      const stopTunnel = async (tunnelId) => {
        setBusy(`stop:${tunnelId}`)
        try {
          await callApi('tunnel/stop', { tunnelId })
          await refresh()
        } catch (error) {
          report(error, () => { void stopTunnel(tunnelId) })
        } finally {
          setBusy('')
        }
      }

      const copy = async (text) => {
        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text)
          } else {
            const probe = document.createElement('textarea')
            probe.value = text
            probe.setAttribute('readonly', 'readonly')
            probe.style.position = 'fixed'
            probe.style.opacity = '0'
            document.body.appendChild(probe)
            probe.select()
            const copiedNow = document.execCommand?.('copy')
            probe.remove()
            if (!copiedNow) throw new Error('copy unavailable')
          }
          setCopied(text)
          setTimeout(() => setCopied(''), 1400)
        } catch {
          setFailure({ message: t('common.copyFailed'), detail: '', retry: null })
        }
      }

      const profileTasks = snapshot.tasks.filter(item => item.profileId === selected?.id)
      const profileTunnels = snapshot.tunnels.filter(item => item.profileId === selected?.id)
      const activeTunnels = profileTunnels.filter(item => item.status === 'running')

      return el('div', { className: 'rssh-page' },
        el('style', null, CSS),
        el('header', { className: 'rssh-head' },
          el('div', { className: 'rssh-head-title' },
            el('h1', null, t('page.title')),
            el('p', { className: 'rssh-subtitle' }, t('page.subtitle')),
          ),
          el('div', { className: 'rssh-head-actions' },
            el(Button, { label: t('common.refresh'), variant: 'ghost', small: true, onClick: () => void refresh(), disabled: loading || busy !== '' }),
            el(Button, { label: t('profiles.new'), variant: 'primary', onClick: () => openEditor(), disabled: busy !== '' }),
          ),
        ),
        failure ? el('div', { className: 'rssh-error', role: 'alert' },
          el('div', { className: 'rssh-error-text' },
            el('span', { className: 'rssh-error-message' }, failure.message),
            failure.detail ? el('span', { className: 'rssh-error-detail' }, failure.detail) : null,
          ),
          el('div', { className: 'rssh-error-actions' },
            failure.retry ? el(Button, {
              label: t('common.retry'), variant: 'ghost', small: true,
              onClick: () => { const retry = failure.retry; clearFailure(); retry() },
            }) : null,
            el(Button, { label: t('common.dismiss'), variant: 'ghost', small: true, onClick: clearFailure }),
          ),
        ) : null,
        el('div', { className: 'rssh-body' },
          el('aside', { className: 'rssh-profiles', 'aria-label': t('profiles.title') },
            el('div', { className: 'rssh-rail-head' },
              el('h2', { className: 'rssh-rail-title' }, t('profiles.title')),
              el('span', { className: 'rssh-count' }, snapshot.profiles.length),
            ),
            snapshot.profiles.length === 0
              ? el('div', { className: 'rssh-rail-empty' },
                el('p', null, t('profiles.empty')),
                el(Button, { label: t('profiles.new'), variant: 'secondary', onClick: () => openEditor(), disabled: busy !== '' }),
              )
              : snapshot.profiles.map(profile => el('div', {
                key: profile.id,
                className: `rssh-profile${profile.id === selectedId ? ' is-selected' : ''}`,
                'aria-current': profile.id === selectedId ? 'true' : undefined,
              },
              el('div', { className: 'rssh-profile-top' },
                el('button', {
                  type: 'button',
                  className: 'rssh-profile-select',
                  'aria-pressed': profile.id === selectedId ? 'true' : 'false',
                  onClick: () => setSelectedId(profile.id),
                },
                el(StatusDot, { ok: profile.connected }),
                el('span', { className: 'rssh-profile-name', title: profile.name }, profile.name),
                ),
                profile.connected ? el('span', { className: 'rssh-pill is-on' }, t('profiles.connected')) : null,
              ),
              el('div', { className: 'rssh-profile-meta' },
                `${profile.username}@${profile.host}:${profile.port}`,
              ),
              profile.jump?.host ? el('div', { className: 'rssh-profile-sub' }, `${t('profiles.jumpVia')}: ${profile.jump.host}`) : null,
              profile.connected ? el('div', { className: 'rssh-profile-sub' }, `${t('profiles.home')}: ${profile.home}`) : null,
              el('div', { className: 'rssh-profile-actions' },
                profile.connected
                  ? el(Button, {
                    label: t('profiles.disconnect'), variant: 'ghost', small: true,
                    disabled: busy !== '',
                    onClick: (event) => { event.stopPropagation(); void disconnectProfile(profile) },
                  })
                  : el(Button, {
                    label: busy === `connect:${profile.id}` ? t('connection.connecting') : t('profiles.connect'),
                    variant: 'secondary', small: true,
                    disabled: busy !== '',
                    onClick: (event) => { event.stopPropagation(); void connectProfile(profile) },
                  }),
                el(Button, {
                  label: t('profiles.edit'), variant: 'ghost', small: true,
                  disabled: busy !== '',
                  onClick: (event) => { event.stopPropagation(); openEditor(profile) },
                }),
                el(Button, {
                  label: t('profiles.delete'), variant: 'ghost-danger', small: true,
                  disabled: busy !== '',
                  onClick: (event) => { event.stopPropagation(); setDeleteConfirm(profile.id) },
                }),
              ),
              deleteConfirm === profile.id ? el('div', { className: 'rssh-confirm' },
                el('span', null, t('profiles.deleteConfirm')),
                el(Button, {
                  label: t('profiles.delete'), variant: 'danger', small: true,
                  disabled: busy !== '',
                  onClick: (event) => { event.stopPropagation(); void deleteProfile(profile) },
                }),
                el(Button, {
                  label: t('common.cancel'), variant: 'ghost', small: true,
                  onClick: (event) => { event.stopPropagation(); setDeleteConfirm(null) },
                }),
              ) : null,
            )),
          ),
          el('main', { className: 'rssh-main' },
            loading && snapshot.profiles.length === 0
              ? el('div', { className: 'rssh-pane-empty' }, t('common.loading'))
              : selected === null
                ? el('div', { className: 'rssh-pane-empty' },
                  el('div', { className: 'rssh-empty-art' }, el(SidebarIcon, { size: 48 })),
                  el('h2', null, t('profiles.empty')),
                  el(Button, { label: t('profiles.new'), variant: 'primary', onClick: () => openEditor() }),
                )
                : el('div', { className: 'rssh-main-inner' },
                  el('div', { className: 'rssh-connection' },
                    el('div', { className: 'rssh-connection-text' },
                      el('div', { className: 'rssh-connection-title' },
                        el(StatusDot, { ok: selected.connected }),
                        el('h2', null, selected.name),
                        el('span', { className: `rssh-pill${selected.connected ? ' is-on' : ''}` },
                          selected.connected ? t('profiles.connected') : t('profiles.disconnected')),
                      ),
                      el('div', { className: 'rssh-connection-meta' },
                        `${selected.username}@${selected.host}:${selected.port}`,
                        selected.connected && selected.home ? ` · ${selected.home}` : '',
                        selected.jump?.host ? ` · ${t('profiles.jumpVia')} ${selected.jump.host}` : '',
                      ),
                    ),
                    el('div', { className: 'rssh-connection-actions' },
                      selected.connected
                        ? el(Button, {
                          label: t('profiles.disconnect'), variant: 'ghost', small: true,
                          disabled: busy !== '',
                          onClick: () => void disconnectProfile(selected),
                        })
                        : el(Button, {
                          label: busy === `connect:${selected.id}` ? t('connection.connecting') : t('connection.connect'),
                          variant: 'primary', small: true,
                          disabled: busy !== '',
                          onClick: () => void connectProfile(selected),
                        }),
                      el(Button, {
                        label: t('profiles.edit'), variant: 'ghost', small: true,
                        disabled: busy !== '',
                        onClick: () => openEditor(selected),
                      }),
                    ),
                  ),
                  selected.connected
                    ? el('div', { className: 'rssh-content' },
                      el('div', { className: 'rssh-tabs', role: 'tablist' },
                        [
                          ['files', t('files.title')],
                          ['tasks', t('tasks.title')],
                          ['tunnels', t('tunnels.title')],
                        ].map(([id, label], index, list) => el('button', {
                          key: id,
                          type: 'button',
                          role: 'tab',
                          id: `rssh-tab-${id}`,
                          'aria-controls': `rssh-panel-${id}`,
                          'aria-selected': tab === id ? 'true' : 'false',
                          tabIndex: tab === id ? 0 : -1,
                          className: `rssh-tab${tab === id ? ' is-active' : ''}`,
                          onClick: () => setTab(id),
                          onKeyDown: (event) => {
                            if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
                            event.preventDefault()
                            const step = event.key === 'ArrowRight' ? 1 : -1
                            const next = list[(index + step + list.length) % list.length]
                            if (next !== undefined) {
                              setTab(next[0])
                              document.getElementById(`rssh-tab-${next[0]}`)?.focus()
                            }
                          },
                        },
                        label,
                        id === 'tasks' && profileTasks.length > 0 ? el('span', { className: 'rssh-tab-count' }, profileTasks.length) : null,
                        id === 'tunnels' && activeTunnels.length > 0 ? el('span', { className: 'rssh-tab-count is-accent' }, activeTunnels.length) : null,
                        )),
                      ),
                      el('div', {
                        role: 'tabpanel',
                        id: `rssh-panel-${tab}`,
                        'aria-labelledby': `rssh-tab-${tab}`,
                        className: 'rssh-tab-body',
                      },
                      tab === 'files' ? el(FilesPane, {
                        t,
                        listing,
                        path,
                        cwd,
                        home: selected.home || '',
                        busy: busy === 'files',
                        workspaceBusy: busy === 'workspace',
                        onBrowse: (target) => void loadDirectory(selected, target),
                        onUseFolder: (folder) => setCwd(folder),
                        onOpenWorkspace: (folder) => { void openAsWorkspace(folder) },
                        onRefresh: () => void loadDirectory(selected, path || listing?.path || selected.defaultDir || selected.home),
                      }) : null,
                      tab === 'tasks' ? el(TasksPane, {
                        t,
                        profile: selected,
                        cwd: cwd || listing?.path || selected.home || '',
                        command,
                        setCommand,
                        timeoutSec,
                        setTimeoutSec,
                        task,
                        busy: busy === 'run' || busy === 'cancel',
                        onRun: () => void runTask(),
                        onCancel: () => void cancelTask(),
                        history: profileTasks,
                        onOpenTask: (id) => void openTask(id),
                        outputRef,
                      }) : null,
                      tab === 'tunnels' ? el(TunnelsPane, {
                        t,
                        tunnels: profileTunnels,
                        busy,
                        form: tunnelForm,
                        setForm: setTunnelForm,
                        onStart: (form) => void startTunnel(form),
                        onStop: (id) => void stopTunnel(id),
                        onCopy: (text) => void copy(text),
                        copied,
                      }) : null,
                      ),
                    )
                    : el('div', { className: 'rssh-pane-empty' },
                      el('div', { className: 'rssh-empty-art' }, el(SidebarIcon, { size: 40 })),
                      el('h2', null, t('connection.title')),
                      el('p', { className: 'rssh-muted' }, t('connection.hint')),
                      el(Button, {
                        label: busy === `connect:${selected.id}` ? t('connection.connecting') : t('connection.connect'),
                        variant: 'primary',
                        disabled: busy !== '',
                        onClick: () => void connectProfile(selected),
                      }),
                    ),
                ),
          ),
        ),
        editor !== null ? el(ProfileEditor, {
          key: editor.id || 'new',
          t,
          profile: editor.id ? editor : null,
          serverError: editorError,
          saving: busy === 'save',
          onCancel: () => { if (busy !== 'save') closeEditor() },
          onSave: (draft) => void saveProfile(draft),
          onPickKeyFile: pickKeyFile,
        }) : null,
      )
    }

    function FilesPane({ t, listing, path, cwd, home, busy, workspaceBusy, onBrowse, onUseFolder, onOpenWorkspace, onRefresh }) {
      const [draftPath, setDraftPath] = useState(path || '')
      useEffect(() => { setDraftPath(path || '') }, [path])
      const entries = Array.isArray(listing?.entries) ? listing.entries : []
      const current = listing?.path || path || '/'
      const crumbs = pathCrumbs(current)
      const up = parentPath(current)
      return el('div', { className: 'rssh-tab-panel' },
        el('div', { className: 'rssh-pathbar' },
          el(Button, {
            label: '↑', title: t('files.up'), variant: 'ghost', small: true,
            disabled: busy || current === '/', onClick: () => onBrowse(up),
          }),
          el(Button, {
            label: t('files.home'), variant: 'ghost', small: true,
            disabled: busy || !home, onClick: () => onBrowse(home),
          }),
          el(Button, {
            label: t('files.refresh'), variant: 'ghost', small: true,
            disabled: busy, onClick: onRefresh,
          }),
          el('form', {
            className: 'rssh-path-form',
            onSubmit: (event) => { event.preventDefault(); if (draftPath.trim() !== '') onBrowse(draftPath.trim()) },
          },
          el('input', {
            className: 'rssh-input', value: draftPath, spellCheck: false,
            placeholder: t('files.pathPlaceholder'), 'aria-label': t('files.pathPlaceholder'),
            onChange: event => setDraftPath(event.target.value),
          }),
          el(Button, { label: t('files.go'), variant: 'secondary', small: true, disabled: busy, type: 'submit' }),
          ),
        ),
        el('div', { className: 'rssh-crumbs', 'aria-label': current },
          crumbs.map((crumb, index) => el(React.Fragment, { key: crumb.path },
            index > 0 ? el('span', { className: 'rssh-crumb-sep' }, '/') : null,
            el('button', {
              type: 'button',
              className: `rssh-crumb${crumb.path === current ? ' is-current' : ''}`,
              onClick: () => onBrowse(crumb.path),
            }, crumb.label),
          )),
        ),
        el('div', { className: 'rssh-files-toolbar' },
          el('div', { className: 'rssh-files-summary' },
            `${entries.length}${listing?.truncated ? '+' : ''}`,
            cwd ? el('span', { className: 'rssh-cwd' }, `${t('files.currentFolder')}: ${cwd}`) : null,
          ),
          el(Button, {
            label: t('files.useFolder'), variant: 'secondary', small: true,
            disabled: busy || !listing, onClick: () => onUseFolder(current),
          }),
          el(Button, {
            label: workspaceBusy ? t('workspaces.opening') : t('files.openWorkspace'),
            variant: 'primary', small: true,
            disabled: busy || workspaceBusy || !listing,
            onClick: () => onOpenWorkspace(current),
          }),
        ),
        el('div', { className: 'rssh-files' },
          entries.length === 0
            ? el('div', { className: 'rssh-files-empty' }, busy ? t('common.loading') : t('files.empty'))
            : entries.map((entry) => {
              const isDir = entry.type === 'd'
              const open = () => onBrowse(joinPath(current, entry.name))
              const children = [
                el('span', { key: 'glyph', className: 'rssh-file-glyph' }, isDir ? '▸' : entry.type === 'l' ? '↗' : '·'),
                el('span', { key: 'name', className: 'rssh-file-name' }, entry.name, isDir ? '/' : ''),
                el('span', { key: 'size', className: 'rssh-file-size' }, isDir ? t('files.dir') : formatBytes(entry.size)),
                el('span', { key: 'time', className: 'rssh-file-time' }, formatTime(entry.mtime)),
              ]
              return isDir
                ? el('button', {
                  key: entry.name,
                  type: 'button',
                  className: 'rssh-file-row is-dir',
                  title: joinPath(current, entry.name),
                  onClick: open,
                }, children)
                : el('div', {
                  key: entry.name,
                  className: 'rssh-file-row',
                  title: joinPath(current, entry.name),
                }, children)
            }),
        ),
        listing?.truncated ? el('p', { className: 'rssh-hint' }, t('files.truncated')) : null,
        !listing && !busy ? el('div', { className: 'rssh-files-empty' }, t('files.notConnected')) : null,
      )
    }

    function joinPath(base, name) {
      if (!base || base === '/') return `/${name}`
      return `${base.replace(/\/+$/u, '')}/${name}`
    }

    function TasksPane({ t, profile, cwd, command, setCommand, timeoutSec, setTimeoutSec, task, busy, onRun, onCancel, history, onOpenTask, outputRef }) {
      const running = task?.status === 'running'
      return el('div', { className: 'rssh-tab-panel rssh-tasks' },
        el('div', { className: 'rssh-task-cwd' },
          el('span', { className: 'rssh-label' }, t('tasks.workingDir')),
          el('span', { className: 'rssh-mono' }, cwd || '—'),
          profile?.home ? el('span', { className: 'rssh-muted' }, ` (${profile.name})`) : null,
        ),
        el('div', { className: 'rssh-task-editor' },
          el('div', { className: 'rssh-task-editor-head' },
            el('span', { className: 'rssh-label' }, t('tasks.command')),
            el('label', { className: 'rssh-inline-field' },
              el('span', null, t('tasks.timeout')),
              el('input', {
                className: 'rssh-input rssh-input-number', type: 'number', min: 1, max: 3600,
                value: timeoutSec,
                onChange: event => setTimeoutSec(event.target.value),
              }),
            ),
          ),
          el('textarea', {
            className: 'rssh-textarea', rows: 3, value: command, spellCheck: false,
            'aria-label': t('tasks.command'),
            placeholder: t('tasks.commandPlaceholder'),
            onChange: event => setCommand(event.target.value),
            onKeyDown: (event) => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !running) {
                event.preventDefault()
                onRun()
              }
            },
          }),
          el('div', { className: 'rssh-task-actions' },
            el(Button, {
              label: running ? t('tasks.running') : t('tasks.run'),
              variant: 'primary', disabled: busy || running,
              onClick: onRun,
            }),
            running ? el(Button, { label: t('tasks.cancel'), variant: 'danger', disabled: busy === 'cancel', onClick: onCancel }) : null,
            el('span', { className: 'rssh-hint' }, 'Ctrl+Enter'),
          ),
        ),
        el('div', { className: 'rssh-task-output-head' },
          el('span', { className: 'rssh-label' }, t('tasks.output')),
          task ? el('span', { className: `rssh-pill${task.status === 'done' ? ' is-on' : task.status === 'failed' || task.status === 'timeout' ? ' is-error' : ''}` },
            taskStatusLabel(t, task.status),
            task.exitCode !== null ? ` · ${t('tasks.exitCode')} ${task.exitCode}` : '',
          ) : null,
          task ? el('span', { className: 'rssh-muted' }, `${((task.endedAt || Date.now()) - task.startedAt) / 1000}s`) : null,
        ),
        el('pre', { className: 'rssh-output', ref: outputRef },
          task === null
            ? t('tasks.empty')
            : task.output && task.output.length > 0
              ? task.output
              : running ? t('common.loading') : t('tasks.noOutput'),
        ),
        task?.truncated ? el('p', { className: 'rssh-hint' }, t('tasks.truncated')) : null,
        task?.error && (task.status === 'failed' || task.status === 'timeout') ? el('p', { className: 'rssh-warning' }, task.error) : null,
        history.length > 0 ? el('div', { className: 'rssh-history' },
          el('h3', { className: 'rssh-section-title' }, t('tasks.history')),
          history.slice(0, 8).map(item => el('button', {
            key: item.id,
            type: 'button',
            className: `rssh-history-row${item.id === task?.id ? ' is-selected' : ''}`,
            onClick: () => onOpenTask(item.id),
          },
          el('span', { className: 'rssh-history-command' }, item.command),
          el('span', { className: `rssh-pill${item.status === 'done' ? ' is-on' : item.status === 'failed' || item.status === 'timeout' ? ' is-error' : ''}` }, taskStatusLabel(t, item.status)),
          )),
        ) : null,
      )
    }

    function TunnelsPane({ t, tunnels, busy, form, setForm, onStart, onStop, onCopy, copied }) {
      const update = (key, value) => setForm(current => ({ ...current, [key]: value }))
      const active = tunnels.filter(tunnel => tunnel.status === 'running')
      const recent = tunnels.filter(tunnel => tunnel.status !== 'running')
      return el('div', { className: 'rssh-tab-panel' },
        el('div', { className: 'rssh-tunnel-intro' },
          el('h2', { className: 'rssh-section-title' }, t('tunnels.title')),
          el('p', { className: 'rssh-muted' }, t('tunnels.subtitle')),
        ),
        el('form', {
          className: 'rssh-tunnel-form',
          onSubmit: (event) => {
            event.preventDefault()
            onStart(form)
          },
        },
        el('div', { className: 'rssh-tunnel-grid' },
          el(Field, { label: t('tunnels.localPort') },
            el('input', {
              className: 'rssh-input', value: form.localPort, inputMode: 'numeric',
              placeholder: t('tunnels.localPortAuto'),
              onChange: event => update('localPort', event.target.value),
            }),
          ),
          el(Field, { label: t('tunnels.remoteHost') },
            el('input', {
              className: 'rssh-input', value: form.remoteHost, spellCheck: false,
              onChange: event => update('remoteHost', event.target.value),
            }),
          ),
          el(Field, { label: t('tunnels.remotePort') },
            el('input', {
              className: 'rssh-input', value: form.remotePort, inputMode: 'numeric',
              placeholder: '3000',
              onChange: event => update('remotePort', event.target.value),
            }),
          ),
        ),
        el('p', { className: 'rssh-hint' }, `${t('tunnels.localPortHint')}；${t('tunnels.remoteHostHint')}`),
        el('div', { className: 'rssh-form-actions' },
          el(Button, { label: t('tunnels.start'), variant: 'primary', type: 'submit', disabled: busy !== '' }),
        ),
        ),
        el('div', { className: 'rssh-tunnel-list' },
          el('h3', { className: 'rssh-section-title' }, t('tunnels.active')),
          active.length === 0
            ? el('p', { className: 'rssh-muted' }, t('tunnels.empty'))
            : active.map(tunnel => el('div', { key: tunnel.id, className: 'rssh-tunnel-card' },
              el('div', { className: 'rssh-tunnel-card-main' },
                el('div', { className: 'rssh-tunnel-url' },
                  el('span', { className: 'rssh-pill is-on' }, tunnelStatusLabel(t, tunnel.status)),
                  el('a', { href: tunnel.url, target: '_blank', rel: 'noreferrer' }, tunnel.url),
                ),
                el('div', { className: 'rssh-muted' }, `→ ${tunnel.remoteHost}:${tunnel.remotePort}`),
                tunnel.error ? el('p', { className: 'rssh-warning' }, tunnel.error) : null,
              ),
              el('div', { className: 'rssh-tunnel-actions' },
                el(Button, {
                  label: copied === tunnel.url ? t('common.copied') : t('tunnels.copy'),
                  variant: 'ghost', small: true, onClick: () => onCopy(tunnel.url),
                }),
                el(Button, {
                  label: t('tunnels.stop'), variant: 'danger', small: true,
                  disabled: busy !== '', onClick: () => onStop(tunnel.id),
                }),
              ),
            )),
          recent.length > 0 ? el('div', { className: 'rssh-tunnel-recent' },
            recent.map(tunnel => el('div', { key: tunnel.id, className: 'rssh-tunnel-card is-muted' },
              el('div', { className: 'rssh-tunnel-card-main' },
                el('div', { className: 'rssh-tunnel-url' },
                  el('span', { className: `rssh-pill${tunnel.status === 'failed' ? ' is-error' : ''}` }, tunnelStatusLabel(t, tunnel.status)),
                  el('span', { className: 'rssh-mono' }, tunnel.url),
                ),
                el('div', { className: 'rssh-muted' }, `→ ${tunnel.remoteHost}:${tunnel.remotePort}`),
                tunnel.error ? el('p', { className: 'rssh-warning' }, tunnel.error) : null,
              ),
            )),
          ) : null,
        ),
      )
    }

    function WorkspaceIcon({ size = 18 }) {
      return el('svg', {
        viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true, focusable: 'false',
        style: { display: 'block' },
      },
      el('rect', { x: 2.5, y: 3.5, width: 19, height: 7, rx: 2, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 }),
      el('rect', { x: 2.5, y: 13.5, width: 19, height: 7, rx: 2, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 }),
      el('circle', { cx: 6, cy: 7, r: 1.1, fill: 'currentColor' }),
      el('circle', { cx: 6, cy: 17, r: 1.1, fill: 'currentColor' }),
      el('path', { d: 'M16 7h3M16 17h3', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }),
      )
    }

    /** Directory picker for adding a server workspace: choose a connection, step into folders, open here. */
    function WorkspacePicker({ t, profiles, initialProfileId, onCancel, onPick }) {
      const [profileId, setProfileId] = useState(initialProfileId)
      const [listing, setListing] = useState(null)
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')

      const load = useCallback(async (profile, target) => {
        if (profile === '') return
        setBusy(true)
        setError('')
        try {
          const next = await callApi('fs/list', { profile, path: target || undefined })
          setListing(next)
        } catch (failure) {
          setError(describeFailure(t, failure).message)
        } finally {
          setBusy(false)
        }
      }, [t])

      useEffect(() => {
        setListing(null)
        void load(profileId, undefined)
      }, [load, profileId])

      useEffect(() => {
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return
          event.stopPropagation()
          onCancel()
        }
        document.addEventListener('keydown', onKeyDown, true)
        return () => document.removeEventListener('keydown', onKeyDown, true)
      }, [onCancel])

      const current = listing?.path ?? ''
      const crumbs = pathCrumbs(current)
      const directories = listing === null ? [] : listing.entries.filter(entry => entry.type === 'd')
      return el('div', {
        className: 'rssh-overlay',
        role: 'dialog',
        'aria-modal': true,
        'aria-label': t('workspaces.pickTitle'),
      },
      el('div', { className: 'rssh-dialog' },
        el('div', { className: 'rssh-dialog-head' },
          el('div', null,
            el('h2', { className: 'rssh-dialog-title' }, t('workspaces.pickTitle')),
            el('p', { className: 'rssh-dialog-subtitle' }, t('workspaces.pickHint')),
          ),
          el(Button, { label: t('common.cancel'), variant: 'ghost', small: true, onClick: onCancel }),
        ),
        el('div', { className: 'rssh-form' },
          profiles.length > 1 ? el(Field, { label: t('workspaces.profile') },
            el('select', {
              className: 'rssh-input', value: profileId,
              onChange: event => setProfileId(event.target.value),
            }, profiles.map(profile => el('option', { key: profile.id, value: profile.id }, profile.name))),
          ) : null,
          el('div', { className: 'rssh-pathbar' },
            el(Button, {
              label: '↑', title: t('files.up'), variant: 'ghost', small: true,
              disabled: busy || current === '' || current === '/',
              onClick: () => { void load(profileId, parentPath(current)) },
            }),
            el(Button, {
              label: t('files.home'), variant: 'ghost', small: true,
              disabled: busy || !listing?.home,
              onClick: () => { void load(profileId, listing?.home) },
            }),
            el('div', { className: 'rssh-crumbs' },
              crumbs.map((crumb, index) => el(React.Fragment, { key: crumb.path },
                index > 0 ? el('span', { className: 'rssh-crumb-sep' }, '/') : null,
                el('button', {
                  type: 'button',
                  className: `rssh-crumb${crumb.path === current ? ' is-current' : ''}`,
                  onClick: () => { void load(profileId, crumb.path) },
                }, crumb.label),
              )),
            ),
          ),
          el('div', { className: 'rssh-ws-browser' },
            busy && listing === null
              ? el('div', { className: 'rssh-files-empty' }, t('common.loading'))
              : directories.length === 0
                ? el('div', { className: 'rssh-files-empty' }, t('files.empty'))
                : directories.slice(0, 300).map(entry => el('button', {
                  key: entry.name,
                  type: 'button',
                  className: 'rssh-ws-browser-row',
                  disabled: busy,
                  onClick: () => { void load(profileId, joinPath(listing.path, entry.name)) },
                }, entry.name)),
          ),
          error ? el('p', { className: 'rssh-form-error', role: 'alert' }, error) : null,
          el('div', { className: 'rssh-form-actions' },
            el(Button, { label: t('common.cancel'), variant: 'ghost', onClick: onCancel }),
            el(Button, {
              label: busy ? t('common.loading') : t('workspaces.openHere'),
              variant: 'primary',
              disabled: busy || current === '',
              onClick: () => onPick(profileId, current),
            }),
          ),
        ),
      ),
      )
    }

    /** Server workspaces: remote directories opened as their own dsh web window. */
    function WorkspacesPage({ t }) {
      const [workspaces, setWorkspaces] = useState([])
      const [profiles, setProfiles] = useState([])
      const [loading, setLoading] = useState(true)
      const [failure, setFailure] = useState(null)
      const [busy, setBusy] = useState('')
      const [notice, setNotice] = useState(null)
      const [picker, setPicker] = useState(null)
      const [deleteTarget, setDeleteTarget] = useState(null)

      const refresh = useCallback(async () => {
        try {
          const [nextWorkspaces, snapshot] = await Promise.all([
            callApi('workspace/list'),
            callApi('state'),
          ])
          setWorkspaces(nextWorkspaces)
          setProfiles(snapshot.profiles)
        } catch (error) {
          setFailure(describeFailure(t, error))
        } finally {
          setLoading(false)
        }
      }, [t])

      useEffect(() => {
        void refresh()
        const timer = setInterval(() => { void refresh() }, 6000)
        return () => clearInterval(timer)
      }, [refresh])

      const profileName = (profileId) => profiles.find(profile => profile.id === profileId)?.name ?? '—'

      const openWorkspace = async (entry) => {
        setBusy(`open:${entry.id}`)
        setFailure(null)
        setNotice(null)
        try {
          const opened = await callApi('workspace/open', { workspace: entry.id })
          if (!opened.windowOpened) setNotice({ message: t('workspaces.windowBlocked'), url: opened.url })
          await refresh()
        } catch (error) {
          setFailure(describeFailure(t, error))
        } finally {
          setBusy('')
        }
      }

      const stopWorkspace = async (entry) => {
        setBusy(`stop:${entry.id}`)
        setFailure(null)
        try {
          await callApi('workspace/stop', { workspace: entry.id })
          await refresh()
        } catch (error) {
          setFailure(describeFailure(t, error))
        } finally {
          setBusy('')
        }
      }

      const removeWorkspace = async (entry) => {
        setBusy(`delete:${entry.id}`)
        setFailure(null)
        try {
          await callApi('workspace/delete', { workspace: entry.id })
          setDeleteTarget(null)
          await refresh()
        } catch (error) {
          setFailure(describeFailure(t, error))
        } finally {
          setBusy('')
        }
      }

      const openPicker = () => {
        const fallback = profiles.find(profile => profile.connected)?.id ?? profiles[0]?.id ?? ''
        if (fallback === '') return
        setPicker({ profileId: fallback })
      }

      const pick = async (profileId, dir) => {
        setPicker(null)
        setBusy('pick')
        setFailure(null)
        setNotice(null)
        try {
          const opened = await callApi('workspace/open-path', { profileId, dir })
          if (!opened.windowOpened) setNotice({ message: t('workspaces.windowBlocked'), url: opened.url })
          await refresh()
        } catch (error) {
          setFailure(describeFailure(t, error))
        } finally {
          setBusy('')
        }
      }

      const pickerDialog = picker === null ? null : el(WorkspacePicker, {
        t,
        profiles,
        initialProfileId: picker.profileId,
        onCancel: () => setPicker(null),
        onPick: (profileId, dir) => { void pick(profileId, dir) },
      })

      const deleteDialog = deleteTarget === null ? null : el('div', {
        className: 'rssh-overlay',
        role: 'dialog',
        'aria-modal': true,
        'aria-label': t('workspaces.delete'),
      },
      el('div', { className: 'rssh-dialog rssh-dialog-slim' },
        el('h2', { className: 'rssh-dialog-title' }, t('workspaces.delete')),
        el('p', { className: 'rssh-hint' }, `${t('workspaces.deleteConfirm')} ${deleteTarget.name}`),
        el('div', { className: 'rssh-form-actions' },
          el(Button, { label: t('common.cancel'), variant: 'ghost', onClick: () => setDeleteTarget(null) }),
          el(Button, {
            label: t('workspaces.delete'), variant: 'danger',
            disabled: busy === `delete:${deleteTarget.id}`,
            onClick: () => { void removeWorkspace(deleteTarget) },
          }),
        ),
      ),
      )

      return el('div', { className: 'rssh-page' },
        el('style', null, CSS),
        el('div', { className: 'rssh-head' },
          el('div', { className: 'rssh-head-title' },
            el('h1', null, t('workspaces.title')),
            el('p', { className: 'rssh-subtitle' }, t('workspaces.subtitle')),
          ),
          el('div', { className: 'rssh-head-actions' },
            el(Button, {
              label: busy === 'pick' ? t('workspaces.opening') : t('workspaces.new'),
              variant: 'primary',
              disabled: profiles.length === 0 || busy === 'pick',
              onClick: () => openPicker(),
            }),
          ),
        ),
        failure === null ? null : el('div', { className: 'rssh-error', role: 'alert' },
          el('div', { className: 'rssh-error-text' },
            el('span', { className: 'rssh-error-message' }, failure.message),
            failure.detail ? el('span', { className: 'rssh-error-detail' }, failure.detail) : null,
          ),
          el('div', { className: 'rssh-error-actions' },
            el(Button, { label: t('common.dismiss'), variant: 'ghost', small: true, onClick: () => setFailure(null) }),
          ),
        ),
        notice === null ? null : el('div', { className: 'rssh-notice' },
          el('span', null, notice.message),
          el('a', { href: notice.url, target: '_blank', rel: 'noreferrer' }, notice.url),
        ),
        el('div', { className: 'rssh-ws-body' },
          loading
            ? el('div', { className: 'rssh-pane-empty' }, t('common.loading'))
            : workspaces.length === 0
              ? el('div', { className: 'rssh-pane-empty' },
                el('div', { className: 'rssh-empty-art' }, el(WorkspaceIcon, { size: 32 })),
                el('h2', null, t('workspaces.empty')),
                el(Button, {
                  label: t('workspaces.new'), variant: 'primary',
                  disabled: profiles.length === 0,
                  onClick: () => openPicker(),
                }),
              )
              : workspaces.map(entry => el('div', { key: entry.id, className: 'rssh-ws-card' },
                el('div', { className: 'rssh-ws-main' },
                  el('div', { className: 'rssh-ws-title' },
                    el(StatusDot, { ok: entry.running }),
                    el('span', { className: 'rssh-ws-name' }, entry.name),
                    el('span', { className: `rssh-pill${entry.running ? ' is-on' : ''}` },
                      entry.running ? t('workspaces.running') : t('workspaces.idle')),
                  ),
                  el('div', { className: 'rssh-ws-meta' },
                    `${profileName(entry.profileId)} · ${entry.dir}`,
                    Number.isInteger(entry.port) ? ` · ${t('workspaces.port')} ${entry.port}` : '',
                  ),
                  el('div', { className: 'rssh-ws-hint' }, t('workspaces.agentHint')),
                ),
                el('div', { className: 'rssh-ws-actions' },
                  el(Button, {
                    label: busy === `open:${entry.id}` ? t('workspaces.opening') : t('workspaces.open'),
                    variant: 'primary', small: true,
                    disabled: busy !== '',
                    onClick: () => { void openWorkspace(entry) },
                  }),
                  entry.running ? el(Button, {
                    label: t('workspaces.stop'), variant: 'ghost', small: true,
                    disabled: busy !== '',
                    onClick: () => { void stopWorkspace(entry) },
                  }) : null,
                  el(Button, {
                    label: t('workspaces.delete'), variant: 'ghost-danger', small: true,
                    disabled: busy !== '',
                    onClick: () => setDeleteTarget(entry),
                  }),
                ),
              )),
        ),
        pickerDialog,
        deleteDialog,
      )
    }

    const CSS = `
      .rssh-page { position: relative; display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); font-size: 14px; line-height: 1.55; }
      .rssh-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 24px; padding: calc(28px + var(--dsh-frame-top-clearance, 0px)) clamp(24px, 4vw, 48px) 18px; }
      .rssh-head-title h1 { margin: 0; font-size: 20px; line-height: 28px; font-weight: 500; }
      .rssh-subtitle { max-width: 760px; margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
      .rssh-head-actions { display: flex; flex: none; align-items: center; gap: 8px; }
      .rssh-error { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin: 0 clamp(24px, 4vw, 48px) 12px; padding: 10px 12px; border: 0.5px solid var(--dsw-alias-state-error-primary); border-radius: var(--dsw-radius-md, 12px); color: var(--dsw-alias-state-error-primary); background: var(--dsw-alias-bg-layer-1); font-size: 13px; }
      .rssh-error-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
      .rssh-error-message { font-weight: 500; }
      .rssh-error-detail { color: var(--dsw-alias-label-caption); font-size: 12px; overflow-wrap: anywhere; }
      .rssh-error-actions { display: flex; flex: none; align-items: center; gap: 4px; }
      .rssh-body { display: grid; grid-template-columns: 292px minmax(0, 1fr); flex: 1; min-height: 0; border-top: 1px solid var(--dsw-alias-border-l1); }
      .rssh-profiles { display: flex; flex-direction: column; gap: 10px; min-height: 0; overflow: auto; padding: 18px 16px 24px; border-right: 1px solid var(--dsw-alias-border-l1); }
      .rssh-rail-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 4px 4px; }
      .rssh-rail-title { margin: 0; font-size: 13px; font-weight: 500; color: var(--dsw-alias-label-secondary); }
      .rssh-count { min-width: 20px; padding: 0 6px; border-radius: 999px; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-interactive-bg-hover); font-size: 12px; text-align: center; }
      .rssh-rail-empty { display: flex; flex-direction: column; gap: 12px; padding: 10px 4px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .rssh-rail-empty p { margin: 0; }
      .rssh-profile { display: flex; flex-direction: column; gap: 6px; padding: 11px 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md, 12px); background: var(--dsw-alias-bg-layer-1); }
      .rssh-profile:hover { border-color: var(--dsw-alias-border-l3); }
      .rssh-profile.is-selected { border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); }
      .rssh-profile-top { display: flex; align-items: center; gap: 7px; min-width: 0; }
      .rssh-profile-select { display: flex; align-items: center; gap: 7px; flex: 1; min-width: 0; padding: 2px; margin: -2px; border: 0; border-radius: 4px; color: inherit; background: transparent; font: inherit; text-align: left; cursor: pointer; }
      .rssh-profile-select:hover .rssh-profile-name { color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); }
      .rssh-profile-select:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); outline-offset: 1px; }
      .rssh-profile-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 500; }
      .rssh-profile-meta { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .rssh-profile-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .rssh-profile-actions { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 2px; }
      .rssh-confirm { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 6px; padding-top: 6px; border-top: 1px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-state-warn-primary); font-size: 12px; }
      .rssh-dot { width: 7px; height: 7px; flex: none; border-radius: 50%; background: var(--dsw-alias-state-idle-primary); }
      .rssh-dot.is-on { background: var(--dsw-alias-state-success-primary); }
      .rssh-pill { display: inline-flex; align-items: center; max-width: 100%; padding: 0 7px; border-radius: 999px; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-interactive-bg-hover); font-size: 12px; line-height: 20px; white-space: nowrap; }
      .rssh-pill.is-on { color: var(--dsw-alias-state-success-primary); }
      .rssh-pill.is-error { color: var(--dsw-alias-state-error-primary); }
      .rssh-main { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
      .rssh-main-inner { display: flex; flex: 1; flex-direction: column; min-height: 0; }
      .rssh-connection { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 18px clamp(20px, 3vw, 32px) 14px; }
      .rssh-connection-text { min-width: 0; }
      .rssh-connection-title { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
      .rssh-connection-title h2 { margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 16px; line-height: 24px; font-weight: 500; }
      .rssh-connection-meta { margin-top: 3px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .rssh-connection-actions { display: flex; flex: none; align-items: center; gap: 8px; }
      .rssh-content { display: flex; flex: 1; flex-direction: column; min-height: 0; padding: 0 clamp(20px, 3vw, 32px) 20px; }
      .rssh-tabs { display: flex; align-items: center; gap: 4px; padding: 2px 0 10px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .rssh-tab { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border: 0; border-radius: var(--dsw-radius-sm, 8px); color: var(--dsw-alias-label-secondary); background: transparent; font: inherit; font-size: 13px; cursor: pointer; }
      .rssh-tab:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
      .rssh-tab.is-active { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
      .rssh-tab:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); outline-offset: 1px; }
      .rssh-tab-count { min-width: 18px; padding: 0 5px; border-radius: 999px; background: var(--dsw-alias-bg-base); font-size: 12px; text-align: center; }
      .rssh-tab-count.is-accent { color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); }
      .rssh-tab-body { display: flex; flex: 1; flex-direction: column; min-height: 0; }
      .rssh-tab-panel { display: flex; flex: 1; flex-direction: column; min-height: 0; padding: 14px 2px 8px; overflow-y: auto; }
      .rssh-pathbar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
      .rssh-path-form { display: flex; flex: 1 1 260px; gap: 6px; min-width: 180px; }
      .rssh-path-form .rssh-input { flex: 1; min-width: 0; }
      .rssh-crumbs { display: flex; flex-wrap: nowrap; align-items: center; gap: 2px; margin: 8px 0 10px; overflow-x: auto; color: var(--dsw-alias-label-secondary); font-size: 12px; white-space: nowrap; scrollbar-width: none; }
      .rssh-crumbs::-webkit-scrollbar { display: none; }
      .rssh-crumb { padding: 1px 4px; border: 0; border-radius: 4px; color: inherit; background: transparent; font: inherit; cursor: pointer; }
      .rssh-crumb:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
      .rssh-crumb.is-current { color: var(--dsw-alias-label-primary); font-weight: 500; }
      .rssh-crumb:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); outline-offset: 1px; }
      .rssh-crumb-sep { opacity: .55; }
      .rssh-files-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .rssh-files-summary { display: flex; flex-wrap: wrap; align-items: baseline; gap: 10px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .rssh-cwd { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .rssh-files { flex: 1; min-height: 180px; overflow: auto; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .rssh-file-row { display: grid; grid-template-columns: 22px minmax(0, 1fr) 84px 128px; align-items: center; gap: 8px; width: 100%; min-height: 34px; padding: 0 6px; border: 0; border-bottom: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-primary); background: transparent; font: inherit; font-size: 13px; text-align: left; }
      button.rssh-file-row { cursor: pointer; }
      button.rssh-file-row:hover, button.rssh-file-row:focus-visible { background: var(--dsw-alias-interactive-bg-hover); outline: none; }
      button.rssh-file-row:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); outline-offset: -2px; }
      .rssh-file-glyph { color: var(--dsw-alias-label-secondary); text-align: center; }
      button.rssh-file-row .rssh-file-glyph { color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); }
      .rssh-file-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .rssh-file-size, .rssh-file-time { color: var(--dsw-alias-label-secondary); font-size: 12px; text-align: right; white-space: nowrap; }
      .rssh-files-empty { padding: 28px 8px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .rssh-task-cwd { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px; padding: 2px 0 10px; }
      .rssh-label { color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .rssh-mono { overflow-wrap: anywhere; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
      .rssh-muted { color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .rssh-task-editor { display: flex; flex-direction: column; gap: 7px; }
      .rssh-task-editor-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
      .rssh-inline-field { display: flex; align-items: center; gap: 6px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .rssh-input-number { width: 74px; }
      .rssh-input-with-action { display: flex; align-items: stretch; gap: 8px; min-width: 0; }
      .rssh-input-with-action .rssh-input { flex: 1; min-width: 0; }
      .rssh-input-with-action .rssh-btn { flex: none; }
      .rssh-task-actions { display: flex; align-items: center; gap: 8px; }
      .rssh-task-output-head { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; padding: 14px 0 6px; border-top: 1px solid var(--dsw-alias-border-l1); margin-top: 12px; }
      .rssh-output { flex: 1; min-height: 150px; max-height: 42vh; margin: 0; overflow: auto; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md, 12px); color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
      .rssh-warning { margin: 8px 0 0; color: var(--dsw-alias-state-warn-primary); font-size: 12px; overflow-wrap: anywhere; }
      .rssh-hint { margin: 8px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .rssh-history { flex: none; padding-top: 12px; }
      .rssh-section-title { margin: 0 0 8px; font-size: 13px; font-weight: 500; color: var(--dsw-alias-label-secondary); }
      .rssh-history-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; padding: 6px 8px; border: 0; border-radius: var(--dsw-radius-sm, 8px); color: var(--dsw-alias-label-primary); background: transparent; font: inherit; text-align: left; cursor: pointer; }
      .rssh-history-row:hover { background: var(--dsw-alias-interactive-bg-hover); }
      .rssh-history-row.is-selected { background: var(--dsw-alias-interactive-bg-hover); }
      .rssh-history-row:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); outline-offset: -2px; }
      .rssh-history-command { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
      .rssh-tunnel-intro { padding: 2px 0 10px; }
      .rssh-tunnel-form { display: flex; flex-direction: column; gap: 10px; padding: 14px; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md, 12px); background: var(--dsw-alias-bg-layer-1); }
      .rssh-tunnel-grid { display: grid; grid-template-columns: 150px minmax(160px, 1fr) 140px; align-items: end; gap: 10px; }
      .rssh-tunnel-form .rssh-form-actions { padding-top: 0; }
      .rssh-tunnel-list { padding-top: 16px; }
      .rssh-tunnel-card { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md, 12px); background: var(--dsw-alias-bg-layer-1); }
      .rssh-tunnel-card.is-muted { opacity: .72; margin-top: 6px; }
      .rssh-tunnel-card-main { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
      .rssh-tunnel-url { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
      .rssh-tunnel-url a { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
      .rssh-tunnel-actions { display: flex; flex: none; align-items: center; gap: 6px; }
      .rssh-tunnel-recent { padding-top: 8px; }
      .rssh-pane-empty { display: flex; flex: 1; flex-direction: column; align-items: center; justify-content: center; gap: 10px; min-height: 240px; padding: 32px; color: var(--dsw-alias-label-secondary); text-align: center; }
      .rssh-pane-empty h2 { margin: 0; color: var(--dsw-alias-label-primary); font-size: 16px; font-weight: 500; }
      .rssh-pane-empty p { max-width: 440px; margin: 0; font-size: 12px; }
      .rssh-empty-art { display: flex; align-items: center; justify-content: center; width: 64px; height: 64px; border-radius: var(--dsw-radius-md, 12px); color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); background: var(--dsw-alias-interactive-bg-hover); }
      .rssh-field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
      .rssh-field-label { color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 500; }
      .rssh-field-hint { color: var(--dsw-alias-label-caption); font-size: 12px; line-height: 16px; }
      .rssh-input, .rssh-textarea { width: 100%; box-sizing: border-box; height: 34px; padding: 0 10px; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-md, 12px); color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); font: inherit; font-size: 14px; transition: border-color 120ms ease, box-shadow 120ms ease; }
      .rssh-input:focus, .rssh-textarea:focus { outline: none; border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); box-shadow: 0 0 0 1px var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); }
      .rssh-input::placeholder, .rssh-textarea::placeholder { color: var(--dsw-alias-label-tertiary); }
      .rssh-textarea { height: auto; min-height: 76px; padding: 8px 10px; resize: vertical; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
      .rssh-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 32px; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-md, 12px); color: var(--dsw-alias-label-primary); background: transparent; font: inherit; font-size: 13px; line-height: 20px; white-space: nowrap; cursor: pointer; transition: background-color 120ms ease, border-color 120ms ease; }
      .rssh-btn:hover:not(:disabled) { border-color: var(--dsw-alias-border-l4); background: var(--dsw-alias-interactive-bg-hover); }
      .rssh-btn:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); outline-offset: 1px; }
      .rssh-btn:disabled { opacity: .5; cursor: default; }
      .rssh-btn-sm { height: 28px; padding: 0 9px; font-size: 12px; }
      .rssh-btn-primary { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary-foreground); background: var(--dsw-alias-brand-primary); }
      .rssh-btn-primary:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-brand-primary); opacity: .9; }
      .rssh-btn-ghost { border-color: transparent; background: transparent; }
      .rssh-btn-ghost:hover:not(:disabled) { border-color: transparent; background: var(--dsw-alias-interactive-bg-hover); }
      .rssh-btn-danger, .rssh-btn-ghost-danger { color: var(--dsw-alias-state-error-primary); }
      .rssh-btn-danger { border-color: var(--dsw-alias-state-error-primary); background: transparent; }
      .rssh-btn-ghost-danger { border-color: transparent; background: transparent; }
      .rssh-btn-ghost-danger:hover:not(:disabled) { border-color: transparent; background: var(--dsw-alias-interactive-bg-hover); }
      .rssh-overlay { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 24px; background: var(--dsw-alias-bg-mask-1); }
      .rssh-dialog { display: flex; flex-direction: column; width: min(760px, 100%); max-height: calc(100% - 8px); padding: 20px 22px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-panel, 28px); background: var(--dsw-alias-bg-layer-1); box-shadow: 0 24px 64px rgba(0, 0, 0, 0.28); overflow: auto; }
      .rssh-dialog:focus { outline: none; }
      .rssh-dialog-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; padding-bottom: 14px; border-bottom: 1px solid var(--dsw-alias-border-l2); }
      .rssh-dialog-title { margin: 0; font-size: 16px; font-weight: 500; }
      .rssh-dialog-subtitle { margin: 2px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .rssh-form { display: flex; flex-direction: column; gap: 16px; padding-top: 16px; }
      .rssh-form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
      .rssh-form-section { display: flex; flex-direction: column; gap: 10px; padding-top: 14px; border-top: 1px solid var(--dsw-alias-border-l2); }
      .rssh-form-section-title { margin: 0; font-size: 13px; font-weight: 500; color: var(--dsw-alias-label-secondary); }
      .rssh-form-actions { display: flex; justify-content: flex-end; gap: 8px; padding-top: 4px; }
      .rssh-form-error { margin: 0; color: var(--dsw-alias-state-error-primary); font-size: 12px; white-space: pre-line; }
      .rssh-dialog-slim { width: min(420px, 100%); gap: 12px; }
      .rssh-ws-body { display: flex; flex: 1; flex-direction: column; gap: 10px; min-height: 0; overflow: auto; padding: 18px clamp(24px, 4vw, 48px) 28px; border-top: 1px solid var(--dsw-alias-border-l1); }
      .rssh-ws-card { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 16px; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md, 12px); background: var(--dsw-alias-bg-layer-1); }
      .rssh-ws-card:hover { border-color: var(--dsw-alias-border-l3); }
      .rssh-ws-main { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
      .rssh-ws-title { display: flex; align-items: center; gap: 8px; min-width: 0; }
      .rssh-ws-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
      .rssh-ws-meta { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
      .rssh-ws-hint { color: var(--dsw-alias-label-caption); font-size: 12px; }
      .rssh-ws-actions { display: flex; flex: none; align-items: center; gap: 6px; }
      .rssh-notice { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0 clamp(24px, 4vw, 48px) 12px; padding: 10px 12px; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-md, 12px); background: var(--dsw-alias-bg-layer-1); font-size: 13px; }
      .rssh-notice a { color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; overflow-wrap: anywhere; }
      .rssh-ws-browser { display: flex; flex-direction: column; max-height: 236px; overflow: auto; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md, 12px); background: var(--dsw-alias-bg-base); }
      .rssh-ws-browser-head { position: sticky; top: 0; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 10px; border-bottom: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); }
      .rssh-ws-browser-head .rssh-mono { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }
      .rssh-ws-browser-row { display: flex; align-items: center; gap: 8px; width: 100%; padding: 7px 10px; border: 0; border-bottom: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-primary); background: transparent; font: inherit; font-size: 13px; text-align: left; cursor: pointer; }
      .rssh-ws-browser-row:hover { background: var(--dsw-alias-interactive-bg-hover); }
      .rssh-ws-browser-row:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); outline-offset: -2px; }
      @media (max-width: 900px) {
        .rssh-body { grid-template-columns: 1fr; grid-template-rows: auto minmax(0, 1fr); }
        .rssh-profiles { max-height: 34vh; border-right: 0; border-bottom: 1px solid var(--dsw-alias-border-l1); }
        .rssh-tunnel-grid { grid-template-columns: 1fr 1fr; }
        .rssh-form-grid { grid-template-columns: 1fr; }
      }
      @media (max-width: 620px) {
        .rssh-head { flex-direction: column; gap: 12px; }
        .rssh-file-row { grid-template-columns: 22px minmax(0, 1fr) 74px; }
        .rssh-file-time { display: none; }
        .rssh-connection { flex-direction: column; align-items: flex-start; }
        .rssh-dialog { padding: 14px; }
        .rssh-tunnel-grid { grid-template-columns: 1fr; }
      }
    `

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const disposers = [
          ctx.locale.register(NS, 'zh', zh),
          ctx.locale.register(NS, 'en', en),
        ]
        ctx.effect(() => () => { for (const dispose of disposers) dispose() }, 'remote-ssh: dictionaries')
        const t = ctx.locale.bind(NS)
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'remote-ssh',
          locale: NS,
        }, RemoteSshPage))
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'remote-ssh-workspaces',
          locale: NS,
        }, WorkspacesPage))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'remote-ssh',
          order: 20,
          locale: NS,
          label: () => t('panel.label'),
        }, SidebarIcon))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'remote-ssh-workspaces',
          order: 21,
          locale: NS,
          label: () => t('workspaces.label'),
        }, WorkspaceIcon))
      },
    }
  },
})
