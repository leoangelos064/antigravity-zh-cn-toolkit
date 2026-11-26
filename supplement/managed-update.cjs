'use strict';
const {app, dialog} = require('electron');
const {spawn} = require('node:child_process');
const {createInterface} = require('node:readline');

let busy = false;
exports.isBusy = () => busy;
exports.run = async function run(info, tools, setPhase) {
    if (busy || !info) return;
    busy = true;
    let preparing = false;
    try {
        const choice = await dialog.showMessageBox({
            message: '更新到 ' + info.version + ' 并保留汉化？',
            detail: '将先下载并验证 Google 官方安装包。汉化测试通过后，会提示你保存工作并重启。',
            buttons: ['准备更新', '取消'], cancelId: 1
        });
        if (choice.response !== 0) return;
        const url = info.files?.map(file => file.url).find(url =>
            typeof url === 'string' && /^https:\/\/storage\.googleapis\.com\/antigravity-public\/antigravity-hub\/[\d.]+-\d+\/darwin-arm\/Antigravity\.zip$/.test(url));
        if (!url) throw Error('官方更新包地址格式有变化，需要重新适配。');
        preparing = true;
        setPhase('Downloading');
        const child = spawn(tools.python, [tools.script, '--url', url, '--parent', String(process.pid)], {
            detached: true, stdio: ['pipe', 'pipe', 'ignore'],
            env: {...process.env, PATH: tools.nodeDir + ':' + (process.env.PATH || '/usr/bin:/bin')}
        });
        child.stdin.on('error', () => {});
        await new Promise((resolve, reject) => {
            let confirmed = false;
            child.once('error', reject);
            child.once('close', code => code === 0 || confirmed ? resolve() : reject(Error('准备更新失败，请查看 ~/Library/Logs/Antigravity/zh-update.log。')));
            const output = createInterface({input: child.stdout});
            output.on('line', async line => {
                if (line !== 'READY') return;
                setPhase('Ready');
                try {
                    const result = await dialog.showMessageBox({
                        message: '新版已通过检查，可以重启。',
                        detail: '请先保存正在进行的工作。', buttons: ['重启并更新', '取消'], cancelId: 1
                    });
                    confirmed = result.response === 0;
                    child.stdin.end(confirmed ? 'install\n' : 'cancel\n', () => {
                        if (confirmed) app.quit();
                    });
                } catch { child.stdin.end('cancel\n'); }
            });
        });
    } catch (error) {
        dialog.showErrorBox('汉化更新未完成', error.message);
    } finally {
        if (preparing) setPhase('AvailableForDownload');
        busy = false;
    }
};
