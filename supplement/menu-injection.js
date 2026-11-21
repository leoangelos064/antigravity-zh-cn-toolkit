
// Antigravity Chinese Localization Engine - Menu
(function() {
  const menuTranslationMap = {
    'File': '文件', 'Edit': '编辑', 'View': '视图', 'Window': '窗口', 'Help': '帮助',
    'New Conversation': '新建对话', 'New Window': '新建窗口', 'Close Window': '关闭窗口',
    'Check for Updates': '检查更新', 'Checking for Updates...': '正在检查更新...',
    'Downloading Update...': '正在下载更新...', 'Restart to Update': '重启以应用更新',
    'Undo': '撤销', 'Redo': '重做', 'Cut': '剪切', 'Copy': '复制', 'Paste': '粘贴',
    'Select All': '全选', 'Minimize': '最小化', 'Close': '关闭', 'Quit Antigravity': '退出 Antigravity',
    'About Antigravity': '关于 Antigravity', 'Services': '服务', 'Hide Antigravity': '隐藏 Antigravity',
    'Hide Others': '隐藏其他', 'Show All': '显示全部', 'Force Reload': '强制重新加载',
    'Reload': '重新加载', 'Actual Size': '实际大小', 'Zoom In': '放大', 'Zoom Out': '缩小',
    'Toggle Full Screen': '切换全屏',
    'Split': '分屏', 'Split Right': '向右分屏', 'Split Down': '向下分屏', 'Replace With New': '替换为新建'
  };
  Object.assign(menuTranslationMap, {"Docs": "文档", "Speech": "语音", "Start Speaking": "开始朗读", "Stop Speaking": "停止朗读", "Bring All to Front": "全部置于前台", "Toggle Developer Tools": "切换开发者工具", "Paste and Match Style": "粘贴并匹配样式", "Zoom": "缩放", "Close Tab": "关闭标签页", "Show Tab Bar": "显示标签栏", "Show All Tabs": "显示所有标签页", "Merge All Windows": "合并所有窗口", "Move Tab to New Window": "将标签页移到新窗口", "Debug Console": "调试控制台", "Toggle Debug Console": "切换调试控制台", "Confirm Quit": "确认退出", "Quit": "退出", "Cancel": "取消", "Delete": "删除", "Substitutions": "替换", "Show Substitutions": "显示替换", "Smart Quotes": "智能引号", "Smart Dashes": "智能破折号", "Text Replacement": "文本替换"});
  function translateMenu(menuItem) {
    if (menuItem.label && menuTranslationMap[menuItem.label]) {
      menuItem.label = menuTranslationMap[menuItem.label];
    }
    if (menuItem.submenu && menuItem.submenu.items) {
      menuItem.submenu.items.forEach(translateMenu);
    }
    if (menuItem.submenu && Array.isArray(menuItem.submenu)) {
      menuItem.submenu.forEach(translateMenu);
    }
  }

  try {
    const { Menu } = require('electron');
    if (Menu && Menu.buildFromTemplate && !Menu.__isTranslated) {
      const originalBuildFromTemplate = Menu.buildFromTemplate;
      Menu.buildFromTemplate = function(template) {
        if (template && Array.isArray(template)) {
          template.forEach(translateMenu);
        }
        return originalBuildFromTemplate.call(this, template);
      };
      const originalSetApplicationMenu = Menu.setApplicationMenu;
      Menu.setApplicationMenu = function(menu) {
        if (menu && Array.isArray(menu.items)) menu.items.forEach(translateMenu);
        return originalSetApplicationMenu.call(this, menu);
      };
      Menu.__isTranslated = true;
    }
  } catch(e) {
    console.error("Menu hooking failed:", e);
  }
})();
