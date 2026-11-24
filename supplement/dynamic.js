    // Supplement for complete labels observed in Antigravity 2.33.0.
    let extra;
    const exactLabel = value => dictionary[value] || value;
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
