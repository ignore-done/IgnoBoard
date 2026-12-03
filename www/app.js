// www/app.js
Neutralino.init();

// 全局变量，防止重复启动 Node 进程
let bridgeProcessPid = null;

Neutralino.events.on("ready", async () => {
    console.log("✅ READY 事件触发了");
    
    // 🌟 1. 自动拉起 WebSocket 通信桥梁
    await startBridgeServer();

    // 2. 注册 .igb 文件关联
    try {
        console.log("⏳ 开始注册 .igb 关联...");
        await registerIgbFileType();
        console.log("✅ 注册完成");
    } catch (err) {
        console.error("❌ 注册失败:", err);
        console.error("错误详情:", err.message || err);
    }
    
    // 3. 处理通过 .igb 文件启动的情况
    handleOpenWithIgb();
});

/**
 * 🌟 自动启动 bridge-server.js
 */
async function startBridgeServer() {
    if (bridgeProcessPid) {
        console.log('🔗 通信桥梁已在运行中，PID:', bridgeProcessPid);
        return;
    }

    console.log("⏳ 正在后台拉起通信桥梁 (bridge-server.js)...");
    try {
        // 启动子进程
        const processInfo = await Neutralino.os.spawnProcess('node bridge-server.js');
        bridgeProcessPid = processInfo.pid;
        console.log("✅ 通信桥梁启动成功，PID:", bridgeProcessPid);
    } catch (err) {
        console.error("❌ 启动 bridge-server.js 失败:", err);
        // 如果拉起失败，给用户一个提示
        if (typeof showToast === 'function') {
            showToast('通信服务拉起失败，请检查是否安装了 Node.js');
        } else {
            alert('通信服务拉起失败，请检查是否安装了 Node.js');
        }
    }
}

async function registerIgbFileType() {
    // ✅ 修复：v6.x 不支持 getPath('binary')，改用 NL_ARGS[0]
    const exePath = (window.NL_ARGS || [])[0] || '';
    console.log("📍 exe 路径:", exePath);
    
    if (!exePath) {
        throw new Error("无法获取 exe 路径，NL_ARGS 为空");
    }
    
    const winPath = exePath.replace(/\//g, '\\');
    console.log("📍 Windows 路径:", winPath);
    
    const baseKey = 'HKCU\\Software\\Classes';
    const progId = 'IgnoBoard.Layout';
    
    const cmds = [
        `reg add "${baseKey}\\.igb" /ve /d "${progId}" /f`,
        `reg add "${baseKey}\\${progId}" /ve /d "IgnoBoard 布局文件" /f`,
        `reg add "${baseKey}\\${progId}\\DefaultIcon" /ve /d "\\"${winPath}\\",0" /f`,
        `reg add "${baseKey}\\${progId}\\shell\\open\\command" /ve /d "\\"${winPath}\\" \\"%1\\"" /f`
    ];
    
    for (const cmd of cmds) {
        console.log("执行:", cmd);
        const result = await Neutralino.os.execCommand(cmd);
        console.log("结果:", result);
        if (result.exitCode !== 0) {
            throw new Error(result.stdErr || result.stdOut);
        }
    }
    
    try { await Neutralino.os.execCommand('ie4uinit.exe -show'); } catch(e) {}
    try { await Neutralino.os.execCommand('ie4uinit.exe -ClearIconCache'); } catch(e) {}
}

function handleOpenWithIgb() {
    const args = window.NL_ARGS || [];
    if (args.length > 1 && args[1].toLowerCase().endsWith('.igb')) {
        window.OPEN_WITH_IGB_PATH = args[1];
        console.log("📂 双击打开文件:", args[1]);
    }
}

async function initImageStorage() {
    try {
        const dataDir = await Neutralino.os.getPath('data');
        const imageDir = `${dataDir}/reference-images`;
        try { await Neutralino.filesystem.getStats(imageDir); } 
        catch { await Neutralino.filesystem.createDirectory(imageDir); }
        window.IGNOBOARDS_DIR = imageDir;
    } catch (err) {
        console.error("存储目录初始化失败:", err);
    }
}

window.saveImageToDisk = async function(base64Data) {
    const matches = base64Data.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    if (!matches) throw new Error('无效的图片数据格式');
    const ext = matches[1].split('/')[1] || 'png';
    const fileName = `img_${Date.now()}_${Math.random().toString(36).substr(2,5)}.${ext}`;
    const filePath = `${window.IGNOBOARDS_DIR}/${fileName}`;
    await Neutralino.filesystem.writeBinaryFile(filePath, matches[2]);
    return filePath;
};

// ============================================================
// 窗口置顶控制（HTML 中的 pin 按钮 / Ctrl+P 会调用它）
// ============================================================
window.toggleAlwaysOnTop = async function (shouldPin) {
    try {
        await Neutralino.window.setAlwaysOnTop(!!shouldPin);
        console.log('📌 置顶状态已设置:', !!shouldPin);
    } catch (err) {
        console.error('❌ 设置置顶失败:', err);
    }
};