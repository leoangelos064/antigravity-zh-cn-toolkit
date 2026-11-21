def localize_native(dist):
    """Translate the desktop's own menus and informational update dialog."""
    changes = {
        'main.js': [
            ("label: 'New Window',", "label: '新建窗口',"),
            ("label: 'No agents running',", "label: '当前没有智能体运行',"),
            ('label: `Open ${electron_1.app.getName()}`', 'label: `打开 ${electron_1.app.getName()}`'),
        ],
        'tray.js': [
            ("""countItem.label =
                (count > 0 ? `${count}` : 'No') +
                    ' agent' +
                    (count === 1 ? '' : 's') +
                    ' running';""",
             "countItem.label = count > 0 ? `有 ${count} 个智能体正在运行` : '当前没有智能体运行';"),
        ],
        'updater.js': [
            ("""title: 'Check for Updates',
                message: 'No updates available',
                buttons: ['OK']""",
             """title: '检查更新',
                message: '当前已是最新版本。',
                buttons: ['确定']"""),
        ],
    }
    for filename, replacements in changes.items():
        path = dist / filename
        content = path.read_text()
        for before, after in replacements:
            if content.count(after) == 1 and before not in content:
                continue
            if content.count(before) != 1 or after in content:
                raise ValueError(f'{filename} 的界面结构有变化，请核对后再安装。')
            content = content.replace(before, after)
        path.write_text(content)
