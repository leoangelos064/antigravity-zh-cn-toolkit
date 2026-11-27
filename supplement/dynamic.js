    // Supplement for complete labels observed in Antigravity 2.33.0.
    let extra;
    const exactLabel = value => dictionary[value] || value;
    // Plan chips share one status string between their text and accessible label.
    const plan = trimmed.match(/^(\d+\/\d+) steps?(?: · (\d+) failed)?(?: · (\d+) skipped)?(?:\. (Show|Hide) plan)?$/);
    if (plan) {
      const parts = ['已完成 ' + plan[1] + ' 步'];
      if (plan[2]) parts.push(plan[2] + ' 步失败');
      if (plan[3]) parts.push('已跳过 ' + plan[3] + ' 步');
      const action = plan[4] ? (plan[4] === 'Show' ? '，展开计划' : '，收起计划') : '';
      return text.replace(trimmed, () => parts.join(' · ') + action);
    }
    const scopeNames = {Global:'全局', Workspace:'工作区', Project:'项目', Conversation:'对话', 'Built In':'内置', Google3:'Google3'};
    if ((extra = trimmed.match(/^(Global|Workspace|Google3): (Installed in|Included by) (.+)$/))) {
      return text.replace(trimmed, () => scopeNames[extra[1]] + (extra[2] === 'Installed in' ? '，安装位置：' : '，来源：') + extra[3]);
    }
    if ((extra = trimmed.match(/^(Project|Conversation|Workspace): (.+)$/))) return text.replace(trimmed, () => scopeNames[extra[1]] + '：' + extra[2]);
    if ((extra = trimmed.match(/^Filter skills and rules: (All|Skills|Rules|Built In|Global|Google3)$/))) {
      const filter = {All:'全部', Skills:'技能', Rules:'规则', ...scopeNames};
      return text.replace(trimmed, '筛选技能和规则：' + filter[extra[1]]);
    }
    if ((extra = trimmed.match(/^Select Sidebar Item ([1-9])$/))) return text.replace(trimmed, '选择侧边栏第 ' + extra[1] + ' 项');
    if ((extra = trimmed.match(/^No visible messages in last (\d+) steps\. Activate Load older messages to continue\.$/))) return text.replace(trimmed, '最近 ' + extra[1] + ' 步没有可显示的消息。点击「加载更早的消息」继续查看。');
    if ((extra = trimmed.match(/^All (\d+) will be revoked\. The plugin will ask before doing this again\.$/))) return text.replace(trimmed, '将撤销全部 ' + extra[1] + ' 项授权。插件再次执行这些操作前会询问你。');
    if ((extra = trimmed.match(/^Move this conversation to "(.+)"\?$/))) return text.replace(trimmed, () => '将此对话移至“' + extra[1] + '”吗？');
    if ((extra = trimmed.match(/^Opens the New Conversation screen for this (project|workspace|folder)$/))) return text.replace(trimmed, '在此' + ({project:'项目',workspace:'工作区',folder:'文件夹'})[extra[1]] + '中新建对话');
    if ((extra = trimmed.match(/^Pin Entire (Project|Workspace|Folder)$/))) return text.replace(trimmed, '置顶整个' + ({...scopeNames,Folder:'文件夹'})[extra[1]]);
    if ((extra = trimmed.match(/^Relaunch (.+) to finish Screen Recording\.$/))) return text.replace(trimmed, () => '重新启动 ' + extra[1] + ' 以完成屏幕录制设置。');
    if ((extra = trimmed.match(/^(Available AI credits|Your plan|Revoke all): (.+)$/))) return text.replace(trimmed, () => ({'Available AI credits':'可用 AI 点数','Your plan':'你的套餐','Revoke all':'全部撤销'})[extra[1]] + '：' + extra[2]);
    if ((extra = trimmed.match(/^(Artifact image|User uploaded media) (\d+)$/))) return text.replace(trimmed, (extra[1] === 'Artifact image' ? '产物图片 ' : '用户上传的媒体 ') + extra[2]);
    if ((extra = trimmed.match(/^(.+) \((excluded by|incompatible with) current filter\)$/))) return text.replace(trimmed, () => extra[1] + (extra[2] === 'excluded by' ? '（被当前筛选条件排除）' : '（与当前筛选条件不兼容）'));
    if ((extra = trimmed.match(/^(More options for|Move to) (.+)$/))) return text.replace(trimmed, () => extra[1] === 'Move to' ? '移至' + extra[2] : extra[2] + '的更多选项');
    if ((extra = trimmed.match(/^Where the agent runs, current: (.+)$/))) {
      const location = extra[1] === 'This Computer' ? '本机' : extra[1];
      return text.replace(trimmed, () => '智能体运行位置，当前：' + location);
    }
    if ((extra = trimmed.match(/^(\d+)\s+files?$/))) return text.replace(trimmed, extra[1] + ' 个文件');
    if (/^(?:\d+(?:\.\d+)?\s*[hms]\s*){2,3}$/.test(trimmed)) return text.replace(trimmed, trimmed.replace(/h/g,'小时').replace(/m/g,'分').replace(/s/g,'秒'));
    if ((extra = trimmed.match(/^Plugins in (.+)$/))) return text.replace(trimmed, exactLabel(extra[1]) + '中的插件');
    if ((extra = trimmed.match(/^See more in (.+)$/))) return text.replace(trimmed, '在“' + exactLabel(extra[1]) + '”中查看更多');
    if ((extra = trimmed.match(/^(\d+)\s*([smhd])(?:\s*ago|前)$/))) return text.replace(trimmed, extra[1] + ({s:'秒',m:'分钟',h:'小时',d:'天'}[extra[2]]) + '前');
    // Collapsed tool summaries are composed by JMc from these finite UI terms.
    if (/^(?:Explored (?:file|files|folder|folders|directory|directories|result|results)|Ran commands?|Edited (?:file|files))(?:, (?:ran commands?|edited (?:file|files)))*$/.test(trimmed)) {
      return text.replace(trimmed, trimmed.replace(/Explored /g,'已查看').replace(/(?:Ran|ran) /g,'已运行').replace(/(?:Edited|edited) /g,'已编辑').replace(/commands?/g,'命令').replace(/files?/g,'文件').replace(/folders?|directories|directory/g,'文件夹').replace(/results?/g,'结果').replace(/, /g,'、'));
    }
    if ((extra = trimmed.match(/^(\d+)\s+questions?$/))) return text.replace(trimmed, extra[1] + ' 个问题');
    if ((extra = trimmed.match(/^Hey (.+), what should we build today\?$/))) return text.replace(trimmed, `你好，${extra[1]}，今天想做点什么？`);
    if ((extra = trimmed.match(/^Welcome back, (.+)\. Where should we pick up\?$/))) return text.replace(trimmed, `欢迎回来，${extra[1]}。从哪里继续？`);
    if ((extra = trimmed.match(/^Good to see you, (.+)\. What's next\?$/))) return text.replace(trimmed, `很高兴见到你，${extra[1]}。接下来做什么？`);
    if ((extra = trimmed.match(/^Select project, current: (.+)$/))) return text.replace(trimmed, '选择项目，当前：' + (extra[1] === 'No Project' ? '无项目' : extra[1]));
    if ((extra = trimmed.match(/^Select model, current: (.+)$/))) {
      const levels = { High: '高', Medium: '中', Low: '低' };
      const model = extra[1].replace(/^(Gemini .+) (High|Medium|Low)$/, (_, name, level) => name + ' ' + levels[level]);
      return text.replace(trimmed, () => '选择模型，当前：' + model);
    }
    if ((extra = trimmed.match(/^Agent permissions preset selector, current: (.+)$/))) return text.replace(trimmed, '智能体权限预设，当前：' + exactLabel(extra[1]));
    if ((extra = trimmed.match(/^Shortcut (.+) for (.+)$/))) return text.replace(trimmed, exactLabel(extra[2]) + '的快捷键：' + extra[1]);
    if ((extra = trimmed.match(/^Remove shortcut (.+) for (.+)$/))) return text.replace(trimmed, '移除“' + exactLabel(extra[2]) + '”的快捷键 ' + extra[1]);
    if ((extra = trimmed.match(/^Add shortcut for (.+)$/))) return text.replace(trimmed, '为“' + exactLabel(extra[1]) + '”添加快捷键');
    if ((extra = trimmed.match(/^(.+) Weekly Limit$/))) return text.replace(trimmed, extra[1] + ' 每周限额');
