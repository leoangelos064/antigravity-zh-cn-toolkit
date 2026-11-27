#!/usr/bin/env python3
"""按对话列出本机日志中最近一次带 Token 计数的请求。"""
import argparse
import json
from datetime import datetime
from pathlib import Path


def latest_sample(log):
    latest = None
    with log.open(encoding="utf-8", errors="replace") as stream:
        for line in stream:
            try:
                event = json.loads(line)
                if not isinstance(event, dict):
                    continue
                stamp = event.get("created_at") or event.get("createdAt")
                when = datetime.fromisoformat(stamp.replace("Z", "+00:00"))
                if when.tzinfo is None:
                    continue
            except (AttributeError, ValueError, TypeError):
                continue
            chat = event.get("chatModel")
            usage = chat.get("usage") if isinstance(chat, dict) else None
            if not isinstance(usage, dict):
                usage = {}
            counts = (event.get("input_tokens", usage.get("inputTokens")),
                      event.get("cache_read_tokens", usage.get("cacheReadTokens", usage.get("cacheTokens"))),
                      event.get("output_tokens", usage.get("outputTokens")))
            if not any(type(n) is int and n >= 0 for n in counts):
                continue
            if latest is None or when >= latest[0]:
                model = event.get("model")
                if not isinstance(model, str) or not model.strip():
                    model = "未记录模型"
                model = "".join(c for c in model if c.isprintable())[:80]
                latest = when, model, counts
    return latest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--limit", type=int, default=8, help="最多显示的对话数，默认为 8")
    args = parser.parse_args()
    if args.limit < 1:
        parser.error("--limit 必须大于零")
    samples = []
    unreadable = 0
    for folder, label in (("antigravity", "桌面"), ("antigravity-cli", "CLI")):
        brain = Path.home() / ".gemini" / folder / "brain"
        for log in brain.glob("*/.system_generated/logs/transcript.jsonl"):
            try:
                sample = latest_sample(log)
            except OSError:
                unreadable += 1
                continue
            if sample:
                samples.append((*sample, label))
    print("每个对话最近一次有记录的请求 · Token 用量")
    for when, model, counts, label in sorted(samples, key=lambda row: row[0], reverse=True)[:args.limit]:
        values = [f"{n:,}" if type(n) is int and n >= 0 else "未记录" for n in counts]
        print(f"{when.astimezone():%Y-%m-%d %H:%M:%S}  {label}  {model}  "
              f"新增输入 {values[0]}  缓存读取 {values[1]}  输出 {values[2]}")
    if not samples:
        print("本机对话日志中尚未找到带时间和 Token 计数的请求。")
    if unreadable:
        print(f"有 {unreadable} 份日志无法读取。")


if __name__ == "__main__":
    main()
