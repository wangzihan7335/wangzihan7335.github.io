"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// extension/src/extension.mjs
var extension_exports = {};
__export(extension_exports, {
  activate: () => activate,
  deactivate: () => deactivate
});
module.exports = __toCommonJS(extension_exports);
var vscode = __toESM(require("vscode"), 1);
var import_node_crypto = __toESM(require("node:crypto"), 1);
var import_promises2 = __toESM(require("node:fs/promises"), 1);
var import_node_path2 = __toESM(require("node:path"), 1);

// extension/src/host.mjs
var import_promises = __toESM(require("node:fs/promises"), 1);
var import_node_path = __toESM(require("node:path"), 1);

// server/mock.mjs
var FENCE = "```";
var DEMO_MODEL_NAME = "\u6F14\u793A\u52A9\u6559";
function clip(text, max = 15) {
  const chars = Array.from(text);
  return chars.length > max ? `${chars.slice(0, max).join("")}` : text;
}
function cleanText(text) {
  return String(text || "").replace(/```[\s\S]*?```/g, " ").replace(/[#>*_`]/g, " ").replace(/\s+/g, " ").trim();
}
function mockTitle(problem) {
  const text = cleanText(problem);
  const raw = String(problem || "");
  const rules = [
    [/日期|闰年|一年中|一年中的第/, "\u65E5\u671F\u8F6C\u5E74\u5185\u7B2C\u51E0\u5929"],
    [/请检查这段.*代码|代码纠错/, "\u4EE3\u7801\u7EA0\u9519"],
    [/两数之和|two.?sum|目标值\s*target|target\s*.*(两个|下标)/i, "\u4E24\u6570\u4E4B\u548C"],
    [/三数|中间值/, "\u4E09\u6570\u53D6\u4E2D\u95F4\u503C"],
    [/反转链表|链表反转/, "\u53CD\u8F6C\u94FE\u8868"],
    [/括号|parenthes/i, "\u6709\u6548\u62EC\u53F7\u5224\u65AD"],
    [/最长.*子串|substring/i, "\u6700\u957F\u65E0\u91CD\u590D\u5B50\u4E32"],
    [/二分|旋转数组|binary/i, "\u65CB\u8F6C\u6570\u7EC4\u4E8C\u5206\u67E5\u627E"],
    [/爬楼梯|台阶/, "\u722C\u697C\u68AF\u65B9\u6848\u6570"],
    [/合并.*区间|interval/i, "\u5408\u5E76\u533A\u95F4"],
    [/回文|palindrom/i, "\u56DE\u6587\u4E32\u5224\u65AD"]
  ];
  for (const [pattern, title] of rules) {
    if (pattern.test(text) || pattern.test(raw)) return title;
  }
  const fallback = text.slice(0, 15);
  return fallback || "\u65B0\u7684\u7B97\u6CD5\u7EC3\u4E60";
}
function pickPoints(problem) {
  const text = cleanText(problem);
  if (/日期|闰年|一年中|一年中的第/.test(text)) {
    return [
      { id: 1, name: "\u95F0\u5E74\u5224\u65AD\u89C4\u5219", role: "\u51B3\u5B9A\u4E8C\u6708\u662F 28 \u5929\u8FD8\u662F 29 \u5929\uFF0C\u5F71\u54CD\u540E\u7EED\u7D2F\u8BA1", check: "\u80FD\u72EC\u7ACB\u5199\u51FA\u95F0\u5E74\u5224\u65AD\u7684\u5B8C\u6574\u6761\u4EF6\u5417\uFF1F" },
      { id: 2, name: "\u6708\u4EFD\u5929\u6570\u7D2F\u8BA1", role: "\u628A\u6574\u6708\u5929\u6570\u5148\u76F8\u52A0\uFF0C\u518D\u8865\u4E0A\u5F53\u6708\u7684\u65E5\u53F7", check: "\u80FD\u8BF4\u6E05\u6708\u4EFD\u5929\u6570\u600E\u4E48\u7D2F\u8BA1\u5417\uFF1F" },
      { id: 3, name: "\u8FB9\u754C\u4E0E\u8F93\u5165\u5904\u7406", role: "\u5904\u7406\u4E00\u6708\u3001\u5341\u4E8C\u6708\u4E0B\u6807\u548C\u975E\u6CD5\u65E5\u671F", check: "\u80FD\u81EA\u5DF1\u5217\u51FA\u65E5\u671F\u9898\u7684\u8FB9\u754C\u5417\uFF1F" }
    ];
  }
  if (/链表/.test(text)) {
    return [
      { id: 1, name: "\u94FE\u8868\u8282\u70B9\u4E0E\u6307\u9488", role: "\u786E\u5B9A next \u6307\u9488\u7684\u8D77\u70B9\u548C\u7EC8\u6B62\u6761\u4EF6", check: "\u80FD\u8BF4\u6E05\u6307\u9488\u4ECE\u54EA\u5F00\u59CB\u3001\u4F55\u65F6\u505C\u5417\uFF1F" },
      { id: 2, name: "\u6307\u9488\u4FEE\u6539\u987A\u5E8F", role: "\u5148\u4FDD\u5B58\u540E\u7EE7\u518D\u6539\u6307\u9488\uFF0C\u9632\u6B62\u94FE\u8868\u65AD\u88C2", check: "\u80FD\u72EC\u7ACB\u5199\u51FA\u6307\u9488\u4FEE\u6539\u987A\u5E8F\u5417\uFF1F" },
      { id: 3, name: "\u7A7A\u94FE\u8868\u4E0E\u5355\u8282\u70B9\u8FB9\u754C", role: "\u5904\u7406\u7A7A\u94FE\u8868\u3001\u5355\u8282\u70B9\u548C\u5C3E\u8282\u70B9\u7684\u6307\u9488", check: "\u80FD\u5904\u7406\u7A7A\u94FE\u8868\u548C\u5355\u8282\u70B9\u5417\uFF1F" }
    ];
  }
  if (/两数之和|two.?sum|目标值\s*target/i.test(text)) {
    return [
      { id: 1, name: "\u54C8\u5E0C\u8868\u67E5\u627E", role: "\u628A\u5DF2\u904D\u5386\u5143\u7D20\u7684\u67E5\u627E\u4ECE O(n) \u964D\u5230 O(1)", check: "\u80FD\u8BF4\u6E05\u54C8\u5E0C\u8868\u5728\u8FD9\u91CC\u7701\u6389\u4E86\u54EA\u5C42\u5FAA\u73AF\u5417\uFF1F" },
      { id: 2, name: "\u4E00\u8FB9\u904D\u5386\u4E00\u8FB9\u5EFA\u8868", role: "\u6BCF\u4E2A\u5143\u7D20\u53EA\u626B\u4E00\u6B21\uFF0C\u67E5\u5B8C\u5C31\u5199\u5165 seen", check: "\u80FD\u72EC\u7ACB\u5199\u51FA\u4E00\u8FB9\u904D\u5386\u4E00\u8FB9\u5EFA\u8868\u5417\uFF1F" },
      { id: 3, name: "\u91CD\u590D\u5143\u7D20\u4E0E\u7D22\u5F15\u8FB9\u754C", role: "\u907F\u514D\u540C\u4E00\u4E2A\u5143\u7D20\u88AB\u7528\u4E24\u6B21\u5E76\u4FDD\u7559\u4E0B\u6807", check: "\u80FD\u907F\u514D\u540C\u4E00\u5143\u7D20\u88AB\u7528\u4E24\u6B21\u5417\uFF1F" }
    ];
  }
  if (/括号|parenthes/i.test(text)) {
    return [
      { id: 1, name: "\u6808\u7684\u5148\u8FDB\u540E\u51FA", role: "\u7528\u540E\u8FDB\u5148\u51FA\u5339\u914D\u6700\u8FD1\u7684\u672A\u95ED\u5408\u5DE6\u62EC\u53F7", check: "\u80FD\u8BF4\u6E05\u4E3A\u4EC0\u4E48\u8FD9\u9898\u7528\u6808\u5417\uFF1F" },
      { id: 2, name: "\u5DE6\u53F3\u62EC\u53F7\u914D\u5BF9\u89C4\u5219", role: "\u51B3\u5B9A\u9047\u5230\u53F3\u62EC\u53F7\u65F6\u5E94\u8BE5\u5F39\u51FA\u54EA\u4E00\u4E2A\u5DE6\u62EC\u53F7", check: "\u80FD\u72EC\u7ACB\u5199\u51FA\u5DE6\u53F3\u62EC\u53F7\u914D\u5BF9\u5417\uFF1F" },
      { id: 3, name: "\u7A7A\u4E32\u4E0E\u5947\u5076\u957F\u5EA6\u8FB9\u754C", role: "\u5904\u7406\u7A7A\u4E32\u3001\u63D0\u524D\u51FA\u73B0\u7684\u53F3\u62EC\u53F7\u548C\u957F\u5EA6\u5947\u5076", check: "\u80FD\u5904\u7406\u7A7A\u4E32\u548C\u63D0\u524D\u51FA\u73B0\u7684\u53F3\u62EC\u53F7\u5417\uFF1F" }
    ];
  }
  return [
    { id: 1, name: "\u9898\u610F\u62C6\u89E3\u4E0E\u4E0D\u53D8\u91CF", role: "\u56FA\u5B9A\u8F93\u5165\u8F93\u51FA\u4E0E\u8FC7\u7A0B\u4E2D\u59CB\u7EC8\u6210\u7ACB\u7684\u6761\u4EF6", check: "\u80FD\u72EC\u7ACB\u8BF4\u51FA\u8FD9\u9898\u8981\u7EF4\u62A4\u7684\u4E0D\u53D8\u91CF\u5417\uFF1F" },
    { id: 2, name: "\u6570\u636E\u7ED3\u6784\u9009\u62E9", role: "\u8BA9\u6BCF\u4E00\u6B65\u64CD\u4F5C\u90FD\u843D\u5728\u53EF\u63A5\u53D7\u7684\u590D\u6742\u5EA6\u5185", check: "\u80FD\u8BF4\u6E05\u4E3A\u4EC0\u4E48\u9009\u8FD9\u4E2A\u6570\u636E\u7ED3\u6784\u5417\uFF1F" },
    { id: 3, name: "\u8FB9\u754C\u6761\u4EF6\u4E0E\u590D\u6742\u5EA6", role: "\u907F\u514D\u6F0F\u6389\u7A7A\u8F93\u5165\u3001\u5355\u5143\u7D20\u548C\u6781\u7AEF\u6570\u636E", check: "\u80FD\u5217\u51FA\u8FD9\u9898\u7684\u8FB9\u754C\u548C\u590D\u6742\u5EA6\u5417\uFF1F" }
  ];
}
function contentToText(content) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content.map((part) => {
    if (part?.type === "text") return String(part.text || "");
    if (part?.type === "image_url") return "[\u7528\u6237\u4E0A\u4F20\u4E86\u56FE\u7247]";
    return "";
  }).filter(Boolean).join("\n");
}
function contentHasImage(content) {
  return Array.isArray(content) && content.some((part) => part?.type === "image_url");
}
function extractLatestUser(messages) {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i]?.role === "user") return contentToText(messages[i].content);
  }
  return "";
}
function extractKnowledgeResults(text) {
  const match = String(text).match(/\{[\s\S]*"results"[\s\S]*\}/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[0]);
    return Array.isArray(parsed?.results) ? parsed.results : null;
  } catch {
    return null;
  }
}
function extractKnowledgePoints(messages) {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const content = contentToText(messages[i]?.content);
    const match = content.match(/```knowledge[^\n]*\n([\s\S]*?)```/i);
    if (!match) continue;
    try {
      const parsed = JSON.parse(match[1]);
      if (Array.isArray(parsed?.points)) return parsed.points;
    } catch {
    }
  }
  return [];
}
var MASTERY_LABEL = {
  high: "\u9AD8",
  medium: "\u4E2D",
  low: "\u4F4E",
  none: "\u4E0D\u4F1A"
};
function masterySentence(results) {
  if (!results?.length) return "\u5148\u6309\u4F60\u7684\u8282\u594F\u6765\u3002";
  const labels = results.map((r) => MASTERY_LABEL[r.mastery] || "\u672A\u9009\u62E9");
  return `\u6536\u5230\uFF0C${labels.join(" / ")}\uFF0C\u6211\u8BB0\u4E0B\u4E86\u3002`;
}
function explainPoint(name) {
  if (name.includes("\u95F0\u5E74")) {
    return [
      "### \u5148\u8BB2\u300C\u95F0\u5E74\u5224\u65AD\u300D",
      "",
      "**\u5B83\u89E3\u51B3\u4EC0\u4E48\u95EE\u9898\uFF1F** \u4E8C\u6708\u6709\u65F6 28 \u5929\u3001\u6709\u65F6 29 \u5929\uFF0C\u6240\u4EE5\u300C\u8FD9\u4E00\u5E74\u5230\u5E95\u600E\u4E48\u7B97\u300D\u5FC5\u987B\u5148\u6709\u4E00\u4E2A\u786E\u5B9A\u7684\u89C4\u5219\u3002",
      "",
      "**\u89C4\u5219\u53EF\u4EE5\u5199\u6210\u4E00\u53E5\u4EBA\u8BDD\uFF1A** \u80FD\u88AB 4 \u6574\u9664\uFF0C\u4F46\u4E0D\u80FD\u88AB 100 \u6574\u9664\u7684\u662F\u95F0\u5E74\uFF1B\u4F8B\u5916\u662F\u80FD\u88AB 400 \u6574\u9664\u7684\uFF0C\u4ECD\u7136\u662F\u95F0\u5E74\u3002",
      "",
      "```text",
      "leap = (year % 4 == 0 and year % 100 != 0) or (year % 400 == 0)",
      "```",
      "",
      "**\u6700\u5C0F\u4F8B\u5B50\uFF1A** 2024 \u662F\u95F0\u5E74\uFF1B1900 \u4E0D\u662F\uFF1B2000 \u662F\u3002",
      "",
      "**\u5E38\u89C1\u8BEF\u533A\uFF1A** \u53EA\u5199 `year % 4 == 0`\u3002\u8FD9\u6837 1900 \u4F1A\u88AB\u8BEF\u5224\u4E3A\u95F0\u5E74\uFF0C\u6D4B\u8BD5\u91CC\u5F88\u5BB9\u6613\u6F0F\u6389\u3002",
      "",
      "\u5148\u522B\u6025\u7740\u5199\u5B8C\u6574\u4EE3\u7801\u3002\u4F60\u80FD\u7528\u4E00\u53E5\u8BDD\u8BF4\u660E\uFF1A\u4E3A\u4EC0\u4E48 1900 \u548C 2000 \u7684\u7ED3\u8BBA\u4E0D\u540C\u5417\uFF1F"
    ].join("\n");
  }
  if (name.includes("\u6708\u4EFD") || name.includes("\u5929\u6570")) {
    return [
      "### \u5148\u8BB2\u300C\u6708\u4EFD\u5929\u6570\u7D2F\u8BA1\u300D",
      "",
      "**\u6838\u5FC3\u52A8\u4F5C\uFF1A** \u5982\u679C\u8981\u6C42\u7B2C n \u5929\uFF0C\u53EF\u4EE5\u628A\u300C\u4E4B\u524D\u6240\u6709\u5B8C\u6574\u6708\u4EFD\u7684\u5929\u6570\u300D\u5148\u52A0\u8D77\u6765\uFF0C\u518D\u52A0\u4E0A\u5F53\u6708\u7684\u65E5\u53F7\u3002",
      "",
      "**\u6700\u5C0F\u4F8B\u5B50\uFF1A** 3 \u6708 5 \u65E5 = 1 \u6708\u5929\u6570 + 2 \u6708\u5929\u6570 + 5\u30022 \u6708\u5929\u6570\u7531\u95F0\u5E74\u51B3\u5B9A\uFF0C\u6240\u4EE5\u95F0\u5E74\u5224\u65AD\u662F\u8FD9\u4E00\u6B65\u7684\u524D\u7F6E\u6761\u4EF6\u3002",
      "",
      "**\u5E38\u89C1\u8BEF\u533A\uFF1A** \u7528 12 \u4E2A `if` \u786C\u7F16\u7801\uFF0C\u6216\u8005\u4E0B\u6807\u4ECE 0 \u5F00\u59CB\u5374\u628A\u6708\u4EFD\u5F53\u6210\u4E86 1 \u5F00\u59CB\u3002",
      "",
      "\u5982\u679C\u5DF2\u7ECF\u77E5\u9053\u6BCF\u4E2A\u6708\u7684\u5929\u6570\uFF0C\u4F60\u4F1A\u9009\u62E9\u6570\u7EC4\u3001\u524D\u7F00\u548C\uFF0C\u8FD8\u662F\u5FAA\u73AF\u7D2F\u52A0\uFF1F\u5404\u81EA\u7684\u597D\u5904\u662F\u4EC0\u4E48\uFF1F"
    ].join("\n");
  }
  if (name.includes("\u6307\u9488")) {
    return [
      "### \u5148\u8BB2\u300C\u6307\u9488\u4FEE\u6539\u987A\u5E8F\u300D",
      "",
      "**\u4E3A\u4EC0\u4E48\u987A\u5E8F\u91CD\u8981\uFF1F** \u4FEE\u6539 `next` \u4E4B\u524D\uFF0C\u5982\u679C\u5148\u628A `cur = cur.next`\uFF0C\u539F\u6765\u7684\u4E0B\u4E00\u4E2A\u8282\u70B9\u5C31\u627E\u4E0D\u5230\u4E86\uFF0C\u94FE\u8868\u4F1A\u65AD\u3002",
      "",
      "**\u4E00\u4E2A\u5B89\u5168\u7684\u8BB0\u5FC6\u6CD5\uFF1A** \u5148\u7528\u4E34\u65F6\u53D8\u91CF\u8BB0\u4F4F\u4E0B\u4E00\u4E2A\u8282\u70B9\uFF0C\u518D\u6539\u6307\u5411\uFF0C\u6700\u540E\u6574\u4F53\u5411\u524D\u79FB\u52A8\u3002",
      "",
      "**\u5E38\u89C1\u8BEF\u533A\uFF1A** \u4E09\u4E2A\u6307\u9488\u7684\u8D4B\u503C\u987A\u5E8F\u5199\u53CD\uFF0C\u6216\u8005\u5FAA\u73AF\u7ED3\u675F\u540E\u8FD4\u56DE\u4E86 `head` \u800C\u4E0D\u662F\u65B0\u7684\u5934\u8282\u70B9\u3002",
      "",
      "\u4F60\u80FD\u5148\u753B\u4E00\u6761 `1 \u2192 2 \u2192 3 \u2192 null` \u7684\u94FE\u8868\uFF0C\u7136\u540E\u53E3\u8FF0\u7B2C\u4E00\u6B65\u8981\u6539\u54EA\u6761\u7BAD\u5934\u5417\uFF1F"
    ].join("\n");
  }
  if (name.includes("\u54C8\u5E0C")) {
    return [
      "### \u5148\u8BB2\u300C\u4E00\u8FB9\u904D\u5386\u4E00\u8FB9\u5EFA\u8868\u300D",
      "",
      "**\u5B83\u89E3\u51B3\u4EC0\u4E48\u95EE\u9898\uFF1F** \u628A\u300C\u627E\u53E6\u4E00\u4E2A\u6570\u300D\u4ECE\u904D\u5386\u53D8\u6210 O(1) \u7684\u67E5\u8868\uFF0C\u6574\u4F53\u590D\u6742\u5EA6\u4ECE O(n\xB2) \u964D\u5230 O(n)\u3002",
      "",
      "**\u5173\u952E\u987A\u5E8F\uFF1A** \u5148\u67E5 `target - current` \u662F\u5426\u51FA\u73B0\u8FC7\uFF0C\u518D\u628A\u5F53\u524D\u503C\u653E\u8FDB\u8868\u91CC\u3002\u53CD\u8FC7\u6765\u4F1A\u628A\u540C\u4E00\u4E2A\u5143\u7D20\u7528\u4E24\u6B21\u3002",
      "",
      "**\u5E38\u89C1\u8BEF\u533A\uFF1A** \u5FD8\u8BB0\u5B58\u4E0B\u6807\uFF1B\u6216\u8005\u5148\u5168\u90E8\u5EFA\u8868\uFF0C\u7ED3\u679C\u9047\u5230\u91CD\u590D\u5143\u7D20\u65F6\u8986\u76D6\u4E86\u9519\u8BEF\u7684\u4F4D\u7F6E\u3002",
      "",
      "\u5982\u679C\u6570\u7EC4\u662F `[3, 3]`\u3001\u76EE\u6807\u662F `6`\uFF0C\u4F60\u7684\u8868\u91CC\u5E94\u8BE5\u4FDD\u7559\u54EA\u4E00\u4E2A\u4E0B\u6807\uFF1F\u4E3A\u4EC0\u4E48\uFF1F"
    ].join("\n");
  }
  if (name.includes("\u6808") || name.includes("\u62EC\u53F7")) {
    return [
      "### \u5148\u8BB2\u300C\u6808\u4E0E\u62EC\u53F7\u914D\u5BF9\u300D",
      "",
      "**\u4E3A\u4EC0\u4E48\u9700\u8981\u6808\uFF1F** \u5DE6\u62EC\u53F7\u662F\u300C\u5148\u6765\u7684\u8981\u7B49\u540E\u6765\u7684\u300D\uFF0C\u4E5F\u5C31\u662F\u540E\u8FDB\u5148\u51FA\uFF1B\u8FD9\u6B63\u597D\u662F\u6808\u7684\u6027\u8D28\u3002",
      "",
      "**\u6700\u5C0F\u4F8B\u5B50\uFF1A** `([])` \u4E2D\uFF0C\u9047\u5230 `]` \u65F6\u6700\u8FD1\u4E00\u4E2A\u672A\u5339\u914D\u7684\u5DE6\u62EC\u53F7\u5FC5\u987B\u662F `[`\u3002",
      "",
      "**\u5E38\u89C1\u8BEF\u533A\uFF1A** \u53EA\u68C0\u67E5\u6570\u91CF\u76F8\u7B49\uFF0C\u4E0D\u68C0\u67E5\u5D4C\u5957\u987A\u5E8F\uFF1B\u6216\u8005\u6700\u540E\u5FD8\u4E86\u5224\u65AD\u6808\u662F\u5426\u4E3A\u7A7A\u3002",
      "",
      "\u5BF9\u4E8E\u5B57\u7B26\u4E32 `([)]`\uFF0C\u4F60\u80FD\u6307\u51FA\u662F\u54EA\u4E00\u6B65\u914D\u5BF9\u5931\u8D25\u5417\uFF1F"
    ].join("\n");
  }
  return [
    `### \u5148\u8BB2\u300C${name}\u300D`,
    "",
    "**\u5B83\u89E3\u51B3\u4EC0\u4E48\u95EE\u9898\uFF1F** \u628A\u5B83\u653E\u56DE\u9898\u76EE\u91CC\u770B\uFF1A\u8FD9\u4E2A\u77E5\u8BC6\u70B9\u8D1F\u8D23\u5E2E\u4F60\u51CF\u5C11\u54EA\u4E00\u79CD\u91CD\u590D\u8BA1\u7B97\uFF0C\u6216\u8005\u4FDD\u8BC1\u54EA\u4E00\u6761\u4E0D\u53D8\u91CF\u59CB\u7EC8\u6210\u7ACB\u3002",
    "",
    "**\u6700\u5C0F\u4F8B\u5B50\uFF1A** \u5148\u7528 3\uFF5E5 \u4E2A\u5143\u7D20\u7684\u5C0F\u6837\u4F8B\u624B\u7B97\u4E00\u6B21\uFF0C\u628A\u6BCF\u4E00\u6B65\u7684\u4E2D\u95F4\u72B6\u6001\u5199\u51FA\u6765\u3002\u4F60\u4F1A\u53D1\u73B0\u771F\u6B63\u9700\u8981\u7EF4\u62A4\u7684\u4FE1\u606F\u901A\u5E38\u53EA\u6709\u4E00\u4E24\u4E2A\u53D8\u91CF\u3002",
    "",
    "**\u5E38\u89C1\u8BEF\u533A\uFF1A** \u53EA\u8BB0\u7ED3\u8BBA\u4E0D\u770B\u9002\u7528\u6761\u4EF6\uFF1B\u6837\u4F8B\u53EA\u6D4B\u6B63\u5E38\u60C5\u51B5\uFF0C\u6F0F\u6389\u7A7A\u8F93\u5165\u3001\u5355\u5143\u7D20\u548C\u6781\u503C\u3002",
    "",
    "\u4F60\u80FD\u5148\u7528\u81EA\u5DF1\u7684\u8BDD\u590D\u8FF0\u8FD9\u4E2A\u77E5\u8BC6\u70B9\u5728\u672C\u9898\u4E2D\u8D1F\u8D23\u54EA\u4E00\u5C0F\u6B65\u5417\uFF1F"
  ].join("\n");
}
function buildOpening(problem) {
  const points = pickPoints(problem);
  const title = mockTitle(problem);
  return [
    `${FENCE}title`,
    title,
    FENCE,
    "",
    "\u8FD9\u9053\u9898\u5148\u4E0D\u6025\u7740\u5199\u4EE3\u7801\u3002\u6211\u4EEC\u628A\u5B83\u62C6\u6210\u51E0\u4E2A\u53EF\u4EE5\u5206\u522B\u653B\u514B\u7684\u5C0F\u95EE\u9898\uFF0C\u4F60\u53EA\u9700\u8981\u6839\u636E\u81EA\u5DF1\u7684\u771F\u5B9E\u60C5\u51B5\u9009\u62E9\u638C\u63E1\u7A0B\u5EA6\u3002",
    "",
    `${FENCE}knowledge`,
    JSON.stringify({ points }),
    FENCE,
    "",
    "> \u9009\u62E9\u5B8C\u56DB\u4E2A\u6309\u94AE\u540E\u70B9\u300C\u786E\u8BA4\u638C\u63E1\u7A0B\u5EA6\u300D\uFF0C\u6211\u4F1A\u6309\u4F60\u7684\u9009\u62E9\u5B89\u6392\u8BB2\u89E3\u548C\u5F15\u5BFC\u3002\u5B8C\u5168\u4E0D\u4F1A\u4E5F\u6CA1\u5173\u7CFB\uFF0C\u8FD9\u6B63\u662F\u6211\u4EEC\u5F00\u59CB\u7684\u5730\u65B9\u3002"
  ].join("\n");
}
function buildAfterKnowledge(problem, userText, messages) {
  const results = extractKnowledgeResults(userText) || [];
  const points = extractKnowledgePoints(messages);
  const nameById = new Map(points.map((p) => [Number(p.id), p.name]));
  const weak = results.filter((r) => r.mastery === "low" || r.mastery === "none");
  const strong = results.filter((r) => r.mastery === "high" || r.mastery === "medium");
  const pieces = [masterySentence(results)];
  if (strong.length) {
    pieces.push(
      `\u4F60\u6807\u8BB0\u4E3A\u300C${strong.map((r) => `${nameById.get(Number(r.id)) || `\u77E5\u8BC6\u70B9 ${r.id}`}\uFF08${MASTERY_LABEL[r.mastery]}\uFF09`).join("\u3001")}\u300D\u7684\u90E8\u5206\uFF0C\u6211\u5C31\u4E0D\u5C55\u5F00\u8BB2\u4E86\uFF0C\u540E\u9762\u4F1A\u76F4\u63A5\u7528\u3002`
    );
  }
  if (weak.length) {
    const firstName = nameById.get(Number(weak[0].id)) || "\u8FD9\u4E2A\u77E5\u8BC6\u70B9";
    pieces.push("", explainPoint(firstName));
    if (weak.length > 1) {
      const rest = weak.slice(1).map((r) => nameById.get(Number(r.id)) || `\u77E5\u8BC6\u70B9 ${r.id}`).join("\u3001");
      pieces.push("", `\u53E6\u5916 ${rest} \u6211\u4E5F\u4F1A\u5728\u540E\u9762\u7684\u6B65\u9AA4\u91CC\u9010\u6B65\u8865\u4E0A\uFF0C\u4E0D\u4F1A\u4E00\u6B21\u585E\u7ED9\u4F60\u3002`);
    }
  } else {
    pieces.push("", "\u4F60\u7684\u57FA\u7840\u770B\u8D77\u6765\u4E0D\u9519\u3002\u90A3\u6211\u5C31\u76F4\u63A5\u4ECE\u6700\u5BB9\u6613\u5361\u4F4F\u7684\u5730\u65B9\u5F00\u59CB\u63D0\u95EE\u3002");
  }
  pieces.push(
    "",
    "---",
    "",
    "### \u56DE\u5230\u9898\u76EE\uFF1A\u5148\u53EA\u505A\u7B2C\u4E00\u6B65",
    "",
    "\u6682\u65F6\u4E0D\u8981\u5199\u5B8C\u6574\u51FD\u6570\u3002\u5148\u56DE\u7B54\u6211\u4E24\u4E2A\u95EE\u9898\uFF1A",
    "",
    "1. \u8FD9\u9053\u9898\u7684\u8F93\u5165\u6709\u54EA\u51E0\u79CD\u8FB9\u754C\u60C5\u51B5\uFF1F\u8BF7\u81F3\u5C11\u8BF4\u51FA\u4E24\u79CD\u3002",
    "2. \u4F60\u6253\u7B97\u7528\u4EC0\u4E48\u53D8\u91CF\u4FDD\u5B58\u300C\u76EE\u524D\u4E3A\u6B62\u7684\u7B54\u6848\u300D\uFF1F\u5B83\u6BCF\u4E00\u6B65\u5982\u4F55\u66F4\u65B0\uFF1F",
    "",
    "\u5148\u60F3 30 \u79D2\uFF0C\u628A\u60F3\u6CD5\u7528\u4E00\u4E24\u53E5\u8BDD\u544A\u8BC9\u6211\u5C31\u884C\u3002"
  );
  return pieces.join("\n");
}
function buildCodeReview(userText, problem = "") {
  const codeMatch = userText.match(/```(?:python|js|javascript|java|cpp|c\+\+|ts|typescript)?[^\n]*\n([\s\S]*?)```/i);
  const code = codeMatch?.[1] || "";
  const lines = code.split("\n");
  const dateProblem = /日期|闰年|一年中|一年中的第/.test(cleanText(problem));
  const forLine = lines.findIndex((l) => /for\s*\(|while\s*\(|for\s+.+\s+in\s+/.test(l));
  const returnLine = lines.findIndex((l) => /return\b/.test(l));
  const daysLine = lines.findIndex((l) => /days\s*=|\[31\s*,\s*28/.test(l));
  const lineHint = forLine >= 0 ? `\u7B2C ${forLine + 1} \u884C\u9644\u8FD1` : "\u5FAA\u73AF\u90E8\u5206";
  if (dateProblem) {
    return [
      "\u6211\u770B\u5230\u4E86\u4F60\u7684\u4EE3\u7801\uFF0C\u601D\u8DEF\u5DF2\u7ECF\u662F\u300C\u6309\u6708\u7D2F\u8BA1\u300D\u4E86\uFF0C\u65B9\u5411\u6CA1\u95EE\u9898\u3002\u5148\u4E0D\u76F4\u63A5\u6539\uFF0C\u6211\u4EEC\u76EF\u4F4F\u4E00\u4E2A\u5730\u65B9\u4E00\u8D77\u9A8C\u8BC1\u3002",
      "",
      daysLine >= 0 ? `**\u5148\u770B\u7B2C ${daysLine + 1} \u884C\u7684\u6708\u4EFD\u5929\u6570\u8868\uFF1A** \u4E8C\u6708\u7684\u5929\u6570\u88AB\u56FA\u5B9A\u6210\u4E86 28\u3002\u53EF\u662F\u4F60\u524D\u9762\u5DF2\u7ECF\u7B97\u8FC7\u95F0\u5E74\uFF0C\u8FD9\u4E2A\u4FE1\u606F\u5728\u8FD9\u91CC\u7528\u4E0A\u4E86\u5417\uFF1F` : "**\u5148\u770B\u6708\u4EFD\u5929\u6570\u8868\uFF1A** \u4E8C\u6708\u7684\u5929\u6570\u662F\u4E0D\u662F\u56FA\u5B9A\u6210\u4E86 28\uFF1F\u95F0\u5E74\u8FD9\u4E2A\u6761\u4EF6\u6709\u6CA1\u6709\u53C2\u4E0E\u8FD9\u5F20\u8868\u7684\u6784\u9020\uFF1F",
      "",
      returnLine >= 0 ? `**\u518D\u770B\u7B2C ${returnLine + 1} \u884C\u7684\u8FD4\u56DE\u503C\uFF1A** \u5B83\u5BF9\u524D\u51E0\u4E2A\u6708\u7684\u5929\u6570\u6C42\u548C\u540E\u518D\u52A0\u4E0A day\uFF0C\u8FD9\u4E00\u6B65\u672C\u8EAB\u662F\u5BF9\u7684\u3002\u4F46\u5F53\u524D\u6708\u4EFD\u7684\u5929\u6570\u4E0D\u4F1A\u88AB\u52A0\u8FDB\u53BB\u2014\u2014\u8FD9\u4E5F\u662F\u6B63\u786E\u7684\uFF0C\u6240\u4EE5\u95EE\u9898\u66F4\u53EF\u80FD\u53EA\u51FA\u5728\u4E8C\u6708\u3002` : "**\u518D\u770B\u8FD4\u56DE\u503C\uFF1A** \u524D\u51E0\u4E2A\u6708\u7684\u5929\u6570\u6C42\u548C\u540E\u52A0\u4E0A day\uFF0C\u8FD9\u4E2A\u5173\u7CFB\u672C\u8EAB\u662F\u5BF9\u7684\u3002\u95EE\u9898\u66F4\u53EF\u80FD\u53EA\u51FA\u5728\u4E8C\u6708\u3002",
      "",
      "### \u7528\u4E00\u4E2A\u6700\u5C0F\u53CD\u4F8B\u8FFD\u8E2A",
      "",
      "\u62FF `2024-03-01` \u8DD1\u4E00\u904D\u4F60\u7684\u4EE3\u7801\uFF1A",
      "",
      "- \u5B83\u5E94\u8BE5\u8FD4\u56DE\u591A\u5C11\uFF1F",
      "- \u4F60\u7684 `days` \u8868\u7ED9\u51FA\u7684\u524D\u4E24\u4E2A\u6708\u5929\u6570\u4E4B\u548C\u662F\u591A\u5C11\uFF1F",
      "- \u4E24\u8005\u76F8\u5DEE\u7684 1 \u5929\uFF0C\u662F\u54EA\u4E2A\u89C4\u5219\u9020\u6210\u7684\uFF1F",
      "",
      "\u628A\u8FD9\u4E09\u4E2A\u7B54\u6848\u5199\u7ED9\u6211\uFF0C\u518D\u81EA\u5DF1\u51B3\u5B9A\u662F\u6539\u8868\uFF0C\u8FD8\u662F\u6539\u8868\u6784\u9020\u4E4B\u524D\u7684\u67D0\u4E2A\u53D8\u91CF\u3002"
    ].join("\n");
  }
  return [
    "\u6211\u770B\u5230\u4E86\u4F60\u7684\u4EE3\u7801\u3002\u5148\u4E0D\u76F4\u63A5\u6539\uFF0C\u6211\u4EEC\u6309\u6267\u884C\u987A\u5E8F\u4E00\u8D77\u4F53\u68C0\u3002",
    "",
    `**\u5148\u770B ${lineHint}\uFF1A** \u5FAA\u73AF\u7684\u8D77\u70B9\u3001\u7EC8\u70B9\u548C\u300C\u662F\u5426\u5305\u542B\u7B49\u53F7\u300D\u662F\u5426\u548C\u9898\u76EE\u5B9A\u4E49\u4E00\u81F4\uFF1F\u5F88\u591A\u9519\u8BEF\u4E0D\u662F\u8BED\u6CD5\u95EE\u9898\uFF0C\u800C\u662F\u5FAA\u73AF\u591A\u8D70\u6216\u5C11\u8D70\u4E86\u4E00\u6B21\u3002`,
    "",
    returnLine >= 0 ? `**\u518D\u770B\u7B2C ${returnLine + 1} \u884C\u7684\u8FD4\u56DE\u503C\uFF1A** \u5B83\u8FD4\u56DE\u7684\u662F\u7B54\u6848\u672C\u8EAB\uFF0C\u8FD8\u662F\u7B54\u6848\u6240\u5728\u7684\u4E0B\u6807 / \u8282\u70B9\uFF1F\u7C7B\u578B\u548C\u9898\u610F\u5BF9\u5F97\u4E0A\u5417\uFF1F` : "**\u518D\u770B\u8FD4\u56DE\u503C\uFF1A** \u6BCF\u4E2A\u5206\u652F\u90FD\u6709\u8FD4\u56DE\u503C\u5417\uFF1F\u7A7A\u8F93\u5165\u3001\u5355\u5143\u7D20\u8F93\u5165\u4F1A\u8D70\u5230\u54EA\u4E2A\u5206\u652F\uFF1F",
    "",
    "### \u8BF7\u4F60\u5148\u81EA\u68C0\u8FD9\u4E09\u9879",
    "",
    "- [ ] \u7528\u9898\u76EE\u7ED9\u7684\u7B2C\u4E00\u4E2A\u6837\u4F8B\uFF0C\u624B\u52A8\u6A21\u62DF\u4E00\u6B21\uFF0C\u8BB0\u5F55\u5FAA\u73AF\u91CC\u5173\u952E\u53D8\u91CF\u7684\u503C\u3002",
    "- [ ] \u7528\u4E00\u4E2A\u300C\u6700\u5C0F\u8F93\u5165\u300D\u6D4B\u8BD5\uFF1A\u7A7A\u30011 \u4E2A\u5143\u7D20\u30012 \u4E2A\u5143\u7D20\u3002",
    "- [ ] \u7528\u4E00\u4E2A\u300C\u8FB9\u754C\u8F93\u5165\u300D\u6D4B\u8BD5\uFF1A\u6700\u5927\u503C\u3001\u91CD\u590D\u503C\u3001\u5168\u76F8\u540C\u3002",
    "",
    "\u628A\u4F60\u5728\u67D0\u4E00\u7EC4\u6837\u4F8B\u4E0A\u7684\u53D8\u91CF\u8FFD\u8E2A\u8D34\u7ED9\u6211\uFF0C\u6211\u5C31\u80FD\u66F4\u51C6\u786E\u5730\u6307\u51FA\u504F\u5DEE\u53D1\u751F\u5728\u54EA\u4E00\u6B65\u3002"
  ].join("\n");
}
function buildMockReview(userText, problem = "") {
  const fence = userText.match(/```([a-zA-Z+#]*)[^\n]*\n([\s\S]*?)```/);
  let language = (fence?.[1] || "python").toLowerCase();
  let code = (fence?.[2] || "").replace(/\s+$/, "");
  if (!code) {
    const attachment = String(userText).match(
      /--- 附件：[^\n]* ---\r?\n([\s\S]*?)\r?\n--- 附件结束 ---/
    );
    if (attachment?.[1] && /[{}()[\];=]|def |function |class |for\s*\(|while\s*\(/.test(attachment[1])) {
      code = attachment[1].replace(/\s+$/, "");
      language = "python";
    }
  }
  const twoSum = /two_sum|twoSum/.test(code) || /两数之和|two.?sum/i.test(cleanText(problem)) && /target/.test(code);
  if (twoSum) {
    return [
      "### \u601D\u8DEF\u5206\u6790",
      "",
      "\u4F60\u7684\u601D\u8DEF\u662F\u679A\u4E3E\u6240\u6709\u4E0B\u6807\u5BF9\uFF1A\u5916\u5C42\u56FA\u5B9A `i`\uFF0C\u5185\u5C42\u4ECE `i + 1` \u5F80\u540E\u627E `j`\uFF0C\u547D\u4E2D `nums[i] + nums[j] == target` \u5C31\u8FD4\u56DE\u3002\u65B9\u5411\u662F\u5BF9\u7684\uFF0C\u5148\u628A\u95EE\u9898\u89E3\u51FA\u6765\u518D\u8C08\u4F18\u5316\uFF0C\u8FD9\u4E2A\u987A\u5E8F\u6CA1\u95EE\u9898\u3002",
      "",
      "### \u5177\u4F53\u95EE\u9898",
      "",
      "\u8FD9\u6BB5\u4EE3\u7801\u672C\u8EAB\u80FD\u901A\u8FC7\u5927\u591A\u6570\u7528\u4F8B\uFF0C\u4E3B\u8981\u95EE\u9898\u4E0D\u5728\u6B63\u786E\u6027\uFF0C\u800C\u5728\u6548\u7387\uFF1A\u4E24\u5C42\u5FAA\u73AF\u662F O(n\xB2) \u7684\u679A\u4E3E\u3002\u5F53 `n = 10^5` \u65F6\uFF0C\u5927\u7EA6\u8981\u505A 10^10 \u6B21\u6BD4\u8F83\uFF0C\u4F1A\u8D85\u65F6\u3002",
      "",
      "### \u6309\u539F\u601D\u8DEF\u4FEE\u6B63\u4EE3\u7801",
      "",
      "```" + language,
      code,
      "```",
      "",
      "\u6309\u539F\u601D\u8DEF\u7684\u7248\u672C\u672C\u8EAB\u662F\u6B63\u786E\u7684\uFF0C\u8FD9\u91CC\u4FDD\u7559\uFF1B\u5982\u679C\u5B9E\u9645\u63D0\u4EA4\u4ECD\u62A5\u9519\uFF0C\u628A\u62A5\u9519\u4FE1\u606F\u8D34\u7ED9\u6211\u3002",
      "",
      "### \u4F18\u5316\u4EE3\u7801",
      "",
      "\u7528\u54C8\u5E0C\u8868\u8BB0\u5F55\u300C\u5DF2\u7ECF\u89C1\u8FC7\u7684\u503C \u2192 \u4E0B\u6807\u300D\u3002\u626B\u63CF\u5230 `x` \u65F6\uFF0C\u5148\u67E5 `target - x` \u662F\u5426\u51FA\u73B0\u8FC7\uFF1A",
      "",
      "```" + language,
      "def two_sum(nums, target):",
      "    seen = {}",
      "    for i, x in enumerate(nums):",
      "        need = target - x",
      "        if need in seen:",
      "            return [seen[need], i]",
      "        seen[x] = i",
      "    return []",
      "```",
      "",
      "\u6BCF\u4E2A\u5143\u7D20\u53EA\u8FDB\u4E00\u6B21\u54C8\u5E0C\u8868\uFF0C\u65F6\u95F4 O(n)\uFF0C\u7A7A\u95F4 O(n)\u3002",
      "",
      "### \u8FB9\u754C\u4E0E\u590D\u6742\u5EA6",
      "",
      "- \u7A7A\u6570\u7EC4\u3001\u53EA\u6709\u4E00\u4E2A\u5143\u7D20\uFF1A\u8FD4\u56DE `[]`\uFF1B",
      "- \u6709\u91CD\u590D\u503C\uFF1A`[3, 3]`\u3001\u76EE\u6807 6\uFF0C\u7B2C\u4E8C\u6B21\u9047\u5230 3 \u65F6 `need = 3` \u5DF2\u5728\u8868\u4E2D\uFF0C\u8FD4\u56DE `[0, 1]`\uFF1B",
      "- \u9898\u76EE\u4FDD\u8BC1\u552F\u4E00\u7B54\u6848\u65F6\u4E0D\u7528\u8003\u8651\u591A\u89E3\uFF1B\u82E5\u6709\u591A\u89E3\uFF0C\u8FD9\u4E2A\u5199\u6CD5\u8FD4\u56DE\u7B2C\u4E00\u7EC4\u3002"
    ].join("\n");
  }
  return [
    "### \u601D\u8DEF\u5206\u6790",
    "",
    "\u6211\u5148\u6309\u4F60\u8D34\u7684\u4EE3\u7801\u7ED3\u6784\u770B\uFF1A\u4E3B\u4F53\u662F\u300C\u904D\u5386 + \u6761\u4EF6\u5224\u65AD\u300D\uFF0C\u601D\u8DEF\u53EF\u4EE5\u4FDD\u7559\uFF0C\u4E0D\u9700\u8981\u63A8\u5012\u91CD\u5199\u3002",
    "",
    "### \u5177\u4F53\u95EE\u9898",
    "",
    "\u6F14\u793A\u6A21\u5F0F\u4E0D\u505A\u771F\u5B9E\u7684\u9010\u884C\u9759\u6001\u5206\u6790\uFF0C\u6240\u4EE5\u6211\u4E0D\u80FD\u51ED\u7A7A\u65AD\u8A00\u67D0\u4E00\u884C\u4E00\u5B9A\u6709\u9519\u3002\u53EF\u4EE5\u5148\u81EA\u67E5\u8FD9\u4E09\u70B9\uFF1A",
    "",
    "- \u5FAA\u73AF\u8FB9\u754C\u662F\u5426\u5305\u542B\u7B49\u53F7\u3001\u8D77\u6B62\u662F\u5426\u548C\u9898\u610F\u4E00\u81F4\uFF1B",
    "- \u6BCF\u4E2A\u5206\u652F\u662F\u5426\u90FD\u6709\u8FD4\u56DE\u503C\uFF1B",
    "- \u7A7A\u8F93\u5165\u3001\u5355\u5143\u7D20\u3001\u91CD\u590D\u503C\u4F1A\u8D70\u5230\u54EA\u3002",
    "",
    "### \u6309\u539F\u601D\u8DEF\u4FEE\u6B63\u4EE3\u7801",
    "",
    "```" + language,
    code || "\uFF08\u6CA1\u6709\u8BC6\u522B\u5230\u4EE3\u7801\u5757\uFF09",
    "```",
    "",
    "\u5982\u679C\u5B9E\u9645\u8FD0\u884C\u65F6\u7ED3\u679C\u4E0D\u5BF9\uFF0C\u628A\u300C\u8F93\u5165 / \u671F\u671B\u8F93\u51FA / \u5B9E\u9645\u8F93\u51FA\u300D\u4E09\u6837\u8D34\u7ED9\u6211\uFF0C\u6211\u5C31\u80FD\u5B9A\u4F4D\u5230\u5177\u4F53\u884C\u3002",
    "",
    "### \u4F18\u5316\u65B9\u5411",
    "",
    "\u628A\u300C\u6BCF\u6B21\u91CD\u65B0\u67E5\u627E\u300D\u6362\u6210\u4E00\u6B21\u904D\u5386 + \u54C8\u5E0C\u8868 / \u524D\u7F00\u548C / \u6392\u5E8F\u53CC\u6307\u9488\uFF0C\u901A\u5E38\u80FD\u628A O(n\xB2) \u964D\u5230 O(n) \u6216 O(n log n)\uFF1B\u5177\u4F53\u9009\u54EA\u79CD\u53D6\u51B3\u4E8E\u9898\u76EE\u8981\u6C42\u3002",
    "",
    "### \u8FB9\u754C\u4E0E\u590D\u6742\u5EA6",
    "",
    "- \u8FB9\u754C\uFF1A\u7A7A\u8F93\u5165\u3001\u5355\u5143\u7D20\u3001\u91CD\u590D\u503C\u3001\u5168\u90E8\u76F8\u540C\uFF1B",
    "- \u590D\u6742\u5EA6\uFF1A\u5F53\u524D\u82E5\u6709\u4E24\u5C42\u5D4C\u5957\u5FAA\u73AF\uFF0C\u65F6\u95F4\u662F O(n\xB2)\uFF0C\u7A7A\u95F4 O(1)\u3002"
  ].join("\n");
}
function buildMockExercise(problem, codeText) {
  if (codeText) {
    return [
      "\u5148\u6765\u4E00\u9053\u5C0F\u9898\uFF0C\u522B\u6025\u7740\u6539\u4EE3\u7801\u3002",
      "",
      "\u62FF\u4F60\u521A\u8D34\u7684\u4EE3\u7801\uFF0C\u7528\u6700\u5C0F\u6837\u4F8B\u624B\u52A8\u8D70\u4E00\u904D\uFF1A",
      "",
      "1. \u5199\u4E0B\u524D 3 \u8F6E\u5FAA\u73AF\u91CC\uFF0C\u5173\u952E\u53D8\u91CF\u7684\u503C\uFF1B",
      "2. \u6307\u51FA\u54EA\u4E00\u8F6E\u4F1A\u63D0\u524D\u8FD4\u56DE\uFF0C\u6216\u54EA\u4E00\u8F6E\u7ED3\u679C\u5F00\u59CB\u4E0D\u5BF9\uFF1B",
      "3. \u5982\u679C\u627E\u4E0D\u5230\u6700\u5C0F\u6837\u4F8B\uFF0C\u5C31\u5148\u81EA\u5DF1\u9020\u4E00\u4E2A\u53EA\u6709 1\u20132 \u4E2A\u5143\u7D20\u7684\u3002",
      "",
      "\u628A\u8FC7\u7A0B\u53D1\u6211\uFF0C\u6211\u5E2E\u4F60\u5BF9\u3002\u5361\u4F4F\u4E86\u5C31\u8BF4\u300C\u7ED9\u4E2A\u63D0\u793A\u300D\u3002"
    ].join("\n");
  }
  const shortProblem = problem.replace(/\s+/g, " ").trim().slice(0, 40);
  return [
    "\u5148\u6765\u4E00\u9053\u5C0F\u9898\uFF0C\u522B\u6025\u7740\u770B\u7B54\u6848\u3002",
    "",
    `\u7528\u4F60\u81EA\u5DF1\u7684\u8BDD\uFF0C\u628A\u300C${shortProblem}\u300D\u62C6\u6210 3 \u6B65\uFF0C\u6BCF\u4E00\u6B65\u5199\u4E00\u53E5\uFF1A`,
    "",
    "1. \u62FF\u5230\u8F93\u5165\u540E\u5148\u505A\u4EC0\u4E48\uFF1B",
    "2. \u4E2D\u95F4\u8981\u7EF4\u62A4\u4EC0\u4E48\u72B6\u6001\uFF1B",
    "3. \u6700\u540E\u600E\u4E48\u5F97\u5230\u7B54\u6848\u3002",
    "",
    "\u5199\u5B8C\u540E\u53D1\u6211\uFF0C\u6211\u5E2E\u4F60\u770B\u54EA\u4E00\u6B65\u8FD8\u542B\u7CCA\u3002\u5361\u4F4F\u4E86\u5C31\u8BF4\u300C\u7ED9\u4E2A\u63D0\u793A\u300D\u3002"
  ].join("\n");
}
function buildHint(problem) {
  return [
    "\u7ED9\u4F60\u4E00\u4E2A\u4E0D\u6D89\u53CA\u6700\u7EC8\u4EE3\u7801\u7684\u63D0\u793A\uFF1A",
    "",
    "**\u5148\u56DE\u7B54\uFF1A\u9898\u76EE\u8981\u6C42\u7684\u300C\u7B54\u6848\u300D\u5728\u904D\u5386\u8FC7\u7A0B\u4E2D\u53EF\u4EE5\u7528\u54EA\u4E00\u4E24\u4E2A\u91CF\u8868\u793A\uFF1F**",
    "",
    "\u5982\u679C\u4F60\u80FD\u5199\u51FA\u8FD9\u4E2A\u91CF\u5728\u6BCF\u4E00\u6B65\u7684\u66F4\u65B0\u89C4\u5219\uFF0C\u4EE3\u7801\u53EA\u662F\u628A\u89C4\u5219\u7FFB\u8BD1\u51FA\u6765\u3002\u5148\u4E0D\u8981\u8003\u8651\u8BED\u6CD5\uFF0C\u7528\u4E2D\u6587\u5199\u51FA\uFF1A",
    "",
    "> \u521D\u59CB\u65F6\uFF0C\u6211\u4EE4 ______\uFF1B\u6BCF\u5904\u7406\u4E00\u4E2A\u5143\u7D20\uFF0C\u6211 ______\uFF1B\u5168\u90E8\u5904\u7406\u5B8C\u540E\uFF0C\u7B54\u6848\u662F ______\u3002",
    "",
    "\u8BD5\u7740\u628A\u8FD9\u4E09\u4E2A\u7A7A\u586B\u4E0A\uFF0C\u518D\u8D34\u7ED9\u6211\u3002"
  ].join("\n");
}
function buildQuickAnswer(problem, userText) {
  const text = cleanText(`${problem} ${userText}`);
  const topics = [
    [
      /并查集|union.?find/i,
      [
        "\u4E00\u53E5\u8BDD\uFF1A**\u5E76\u67E5\u96C6\u7528\u300C\u6BCF\u4E2A\u5143\u7D20\u6307\u5411\u4E00\u4E2A\u4EE3\u8868\u5143\u300D\u7684\u68EE\u6797\uFF0C\u628A\u300C\u4E24\u4E2A\u5143\u7D20\u662F\u5426\u8FDE\u901A\u300D\u7684\u67E5\u8BE2\u644A\u5230\u63A5\u8FD1 O(1)\u3002**",
        "",
        "\u6700\u5C0F\u4F8B\u5B50\uFF1A`parent = [0, 1, 2, 3]`\uFF0C\u5408\u5E76 1 \u548C 2 \u540E\u4EE4 `parent[1] = 2`\uFF1B\u6B64\u65F6 `find(0) != find(2)`\uFF0C\u8BF4\u660E 0 \u548C 2 \u8FD8\u4E0D\u8FDE\u901A\u3002",
        "",
        "\u4E24\u4E2A\u5173\u952E\u4F18\u5316\uFF1A**\u8DEF\u5F84\u538B\u7F29**\u8BA9\u67E5\u8FC7\u7684\u8282\u70B9\u76F4\u63A5\u6307\u5411\u6839\uFF1B**\u6309\u5927\u5C0F\u5408\u5E76**\u8BA9\u6811\u66F4\u77EE\u3002",
        "",
        "\u6613\u9519\u70B9\uFF1A\u53EA\u5199 `find` \u4E0D\u505A\u538B\u7F29\u4F1A\u9000\u5316\u6210\u94FE\uFF1B\u5408\u5E76\u65F6\u5FD8\u4E86\u5148\u627E\u4E24\u4E2A\u5143\u7D20\u7684\u6839\u3002"
      ].join("\n")
    ],
    [
      /哈希表|散列表|hash/i,
      [
        "\u4E00\u53E5\u8BDD\uFF1A**\u54C8\u5E0C\u8868\u7528\u300C\u952E \u2192 \u6876\u300D\u7684\u6620\u5C04\u628A\u67E5\u627E\u3001\u63D2\u5165\u3001\u5220\u9664\u505A\u5230\u5E73\u5747 O(1)\u3002**",
        "",
        "\u6700\u5C0F\u4F8B\u5B50\uFF1A`seen = {}` \u8BB0\u5F55\u89C1\u8FC7\u7684\u503C\uFF1B\u904D\u5386\u65F6\u5148\u67E5 `target - x` \u662F\u5426\u5728\u8868\u91CC\uFF0C\u5C31\u80FD\u4E00\u6B21\u904D\u5386\u89E3\u51B3\u4E24\u6570\u4E4B\u548C\u3002",
        "",
        "\u4EE3\u4EF7\uFF1A\u6700\u574F\u60C5\u51B5\u4F1A\u9000\u5316\u5230 O(n)\uFF08\u5927\u91CF\u51B2\u7A81\uFF09\uFF1B\u54C8\u5E0C\u51FD\u6570\u8981\u7A33\u5B9A\uFF0C\u952E\u901A\u5E38\u8981\u53EF\u54C8\u5E0C\u3002",
        "",
        "\u6613\u9519\u70B9\uFF1A\u5148\u67E5\u540E\u5B58\uFF0C\u907F\u514D\u540C\u4E00\u4E2A\u5143\u7D20\u88AB\u7528\u4E24\u6B21\u3002"
      ].join("\n")
    ],
    [
      /二分|binary/i,
      [
        "\u4E00\u53E5\u8BDD\uFF1A**\u4E8C\u5206\u67E5\u627E\u6BCF\u6B21\u628A\u6709\u5E8F\u533A\u95F4\u780D\u6389\u4E00\u534A\uFF0C\u7528 O(log n) \u6B21\u6BD4\u8F83\u5B9A\u4F4D\u76EE\u6807\u3002**",
        "",
        "\u6700\u5C0F\u4F8B\u5B50\uFF1A\u5728 `[1, 3, 5, 7, 9]` \u627E 7\uFF1Amid=5 \u504F\u5C0F\uFF0C\u533A\u95F4\u7F29\u5230\u53F3\u534A\uFF1Bmid=7 \u547D\u4E2D\u3002",
        "",
        "\u7EDF\u4E00\u5199\u6CD5\uFF1A\u7528 `left <= right` \u7684\u95ED\u533A\u95F4\uFF0C\u6216 `left < right` \u7684\u5DE6\u95ED\u53F3\u5F00\u533A\u95F4\uFF0C\u4E8C\u9009\u4E00\u540E\u5168\u7A0B\u4FDD\u6301\u4E00\u81F4\u3002",
        "",
        "\u6613\u9519\u70B9\uFF1A`mid` \u6EA2\u51FA\u3001\u8FB9\u754C\u6536\u7F29\u5199\u9519\u5BFC\u81F4\u6B7B\u5FAA\u73AF\u3002"
      ].join("\n")
    ],
    [
      /动态规划|\bdp\b/i,
      [
        "\u4E00\u53E5\u8BDD\uFF1A**\u52A8\u6001\u89C4\u5212\u628A\u5927\u95EE\u9898\u62C6\u6210\u91CD\u53E0\u5B50\u95EE\u9898\uFF0C\u7528\u8868\u4FDD\u5B58\u5B50\u95EE\u9898\u7684\u7B54\u6848\uFF0C\u907F\u514D\u91CD\u590D\u8BA1\u7B97\u3002**",
        "",
        "\u4E09\u6B65\uFF1A\u5B9A\u4E49\u72B6\u6001 `dp[i]` \u7684\u542B\u4E49 \u2192 \u5199\u72B6\u6001\u8F6C\u79FB \u2192 \u786E\u5B9A\u521D\u59CB\u503C\u548C\u904D\u5386\u987A\u5E8F\u3002",
        "",
        "\u6700\u5C0F\u4F8B\u5B50\uFF1A\u722C\u697C\u68AF `dp[i] = dp[i-1] + dp[i-2]`\uFF0C`dp[0]=dp[1]=1`\u3002",
        "",
        "\u6613\u9519\u70B9\uFF1A\u72B6\u6001\u542B\u4E49\u6CA1\u5B9A\u4E49\u6E05\u695A\u5C31\u5199\u8F6C\u79FB\uFF1B\u904D\u5386\u987A\u5E8F\u4F9D\u8D56\u4E86\u8FD8\u6CA1\u7B97\u51FA\u6765\u7684\u72B6\u6001\u3002"
      ].join("\n")
    ],
    [
      /栈|stack/i,
      [
        "\u4E00\u53E5\u8BDD\uFF1A**\u6808\u662F\u300C\u540E\u8FDB\u5148\u51FA\u300D\u7684\u7ED3\u6784\uFF0C\u9002\u5408\u5904\u7406\u6700\u8FD1\u4E00\u6B21\u51FA\u73B0\u7684\u3001\u9700\u8981\u914D\u5BF9\u6216\u56DE\u9000\u7684\u95EE\u9898\u3002**",
        "",
        "\u6700\u5C0F\u4F8B\u5B50\uFF1A\u6709\u6548\u62EC\u53F7\u2014\u2014\u9047\u5230\u5DE6\u62EC\u53F7\u5165\u6808\uFF0C\u9047\u5230\u53F3\u62EC\u53F7\u68C0\u67E5\u6808\u9876\u662F\u5426\u914D\u5BF9\uFF0C\u6700\u540E\u6808\u5FC5\u987B\u4E3A\u7A7A\u3002",
        "",
        "\u6613\u9519\u70B9\uFF1A\u7A7A\u6808\u65F6\u5F39\u6808\uFF1B\u6700\u540E\u5FD8\u4E86\u68C0\u67E5\u6808\u91CC\u8FD8\u6709\u6CA1\u6709\u5269\u4F59\u5143\u7D20\u3002"
      ].join("\n")
    ],
    [
      /队列|queue/i,
      [
        "\u4E00\u53E5\u8BDD\uFF1A**\u961F\u5217\u662F\u300C\u5148\u8FDB\u5148\u51FA\u300D\u7684\u7ED3\u6784\uFF0C\u9002\u5408\u6309\u5C42\u3001\u6309\u5230\u8FBE\u987A\u5E8F\u5904\u7406\u95EE\u9898\u3002**",
        "",
        "\u6700\u5C0F\u4F8B\u5B50\uFF1ABFS \u628A\u8D77\u70B9\u5165\u961F\uFF0C\u6BCF\u6B21\u53D6\u51FA\u961F\u9996\u3001\u628A\u672A\u8BBF\u95EE\u7684\u90BB\u5C45\u5165\u961F\uFF0C\u5C31\u80FD\u6309\u8DDD\u79BB\u4E00\u5C42\u5C42\u6269\u5C55\u3002",
        "",
        "\u6613\u9519\u70B9\uFF1A\u5165\u961F\u65F6\u5C31\u6807\u8BB0\u8BBF\u95EE\uFF0C\u800C\u4E0D\u662F\u51FA\u961F\u65F6\u624D\u6807\u8BB0\uFF0C\u5426\u5219\u540C\u4E00\u8282\u70B9\u4F1A\u91CD\u590D\u5165\u961F\u3002"
      ].join("\n")
    ],
    [
      /链表|linked.?list/i,
      [
        "\u4E00\u53E5\u8BDD\uFF1A**\u94FE\u8868\u7528\u8282\u70B9\u548C\u6307\u9488\u4E32\u8D77\u6570\u636E\uFF0C\u63D2\u5165\u5220\u9664 O(1)\uFF0C\u4F46\u6309\u4E0B\u6807\u8BBF\u95EE\u8981 O(n)\u3002**",
        "",
        "\u6700\u5C0F\u4F8B\u5B50\uFF1A\u53CD\u8F6C\u94FE\u8868\u65F6\u7528 `prev / curr / next` \u4E09\u4E2A\u6307\u9488\uFF0C\u5148\u4FDD\u5B58 `next`\uFF0C\u518D\u8BA9 `curr.next = prev`\u3002",
        "",
        "\u6613\u9519\u70B9\uFF1A\u6539\u6307\u9488\u524D\u6CA1\u4FDD\u5B58\u540E\u7EE7\u5BFC\u81F4\u65AD\u94FE\uFF1B\u5934\u8282\u70B9\u53D8\u5316\u65F6\u5FD8\u4E86\u66F4\u65B0\u5934\u6307\u9488\u3002"
      ].join("\n")
    ],
    [
      /递归|recursion/i,
      [
        "\u4E00\u53E5\u8BDD\uFF1A**\u9012\u5F52\u628A\u95EE\u9898\u7F29\u5C0F\u6210\u540C\u7C7B\u5B50\u95EE\u9898\uFF0C\u5173\u952E\u662F\u300C\u7EC8\u6B62\u6761\u4EF6 + \u6BCF\u5C42\u505A\u4EC0\u4E48\u300D\u3002**",
        "",
        "\u6700\u5C0F\u4F8B\u5B50\uFF1A`factorial(n) = n * factorial(n-1)`\uFF0C\u7EC8\u6B62\u6761\u4EF6 `n <= 1` \u8FD4\u56DE 1\u3002",
        "",
        "\u6613\u9519\u70B9\uFF1A\u7F3A\u7EC8\u6B62\u6761\u4EF6\u5BFC\u81F4\u6808\u6EA2\u51FA\uFF1B\u91CD\u590D\u8BA1\u7B97\u5B50\u95EE\u9898\uFF08\u53EF\u6539\u7528\u8BB0\u5FC6\u5316\uFF09\u3002"
      ].join("\n")
    ],
    [
      /时间复杂度|复杂度|big.?o/i,
      [
        "\u4E00\u53E5\u8BDD\uFF1A**\u65F6\u95F4\u590D\u6742\u5EA6\u63CF\u8FF0\u8F93\u5165\u89C4\u6A21 n \u53D8\u5927\u65F6\uFF0C\u8FD0\u884C\u6B65\u6570\u7684\u589E\u957F\u8D8B\u52BF\uFF0C\u53EA\u770B\u6700\u9AD8\u9636\u9879\u3002**",
        "",
        "\u5E38\u89C1\u6392\u5E8F\uFF1AO(1) < O(log n) < O(n) < O(n log n) < O(n\xB2) < O(2\u207F)\u3002",
        "",
        "\u6700\u5C0F\u4F8B\u5B50\uFF1A\u4E00\u5C42 `for` \u662F O(n)\uFF0C\u4E24\u5C42\u5D4C\u5957\u662F O(n\xB2)\uFF0C\u6BCF\u6B21\u780D\u534A\u662F O(log n)\u3002",
        "",
        "\u6613\u9519\u70B9\uFF1A\u628A\u5E38\u6570\u5F53\u590D\u6742\u5EA6\uFF1B\u5FFD\u7565\u9012\u5F52\u7684\u8C03\u7528\u6B21\u6570\u548C\u6BCF\u5C42\u4EE3\u4EF7\u3002"
      ].join("\n")
    ]
  ];
  const hit = topics.find(([pattern]) => pattern.test(text));
  if (hit) return hit[1];
  const topic = clip(
    cleanText(userText).replace(/[？?！!。]/g, "").replace(/^(请问|那|所以|我想知道)/, ""),
    18
  );
  return [
    `\u4E00\u53E5\u8BDD\uFF1A**\u7406\u89E3\u300C${topic || "\u8FD9\u4E2A\u6982\u5FF5"}\u300D\uFF0C\u5148\u56DE\u7B54\u4E09\u4E2A\u95EE\u9898\uFF1A\u5B83\u89E3\u51B3\u4EC0\u4E48\u95EE\u9898\u3001\u6838\u5FC3\u72B6\u6001\u6216\u4E0D\u53D8\u91CF\u662F\u4EC0\u4E48\u3001\u4EC0\u4E48\u65F6\u5019\u4E0D\u9002\u7528\u3002**`,
    "",
    "\u6F14\u793A\u6A21\u5F0F\u53EA\u5185\u7F6E\u4E86\u5E76\u67E5\u96C6\u3001\u54C8\u5E0C\u8868\u3001\u4E8C\u5206\u3001\u52A8\u6001\u89C4\u5212\u3001\u6808\u3001\u961F\u5217\u3001\u94FE\u8868\u3001\u9012\u5F52\u548C\u590D\u6742\u5EA6\u7684\u5FEB\u901F\u8BB2\u89E3\uFF1B\u63A5\u4E0A\u771F\u5B9E\u6A21\u578B\u540E\uFF0C\u53EF\u4EE5\u76F4\u63A5\u56DE\u7B54\u4EFB\u610F\u77E5\u8BC6\u70B9\u3002",
    "",
    "\u60F3\u770B\u5B8C\u6574\u8BB2\u89E3\uFF0C\u4E5F\u53EF\u4EE5\u628A\u9898\u76EE\u6216\u4EE3\u7801\u8D34\u8FDB\u6765\u3002"
  ].join("\n");
}
function buildNote(problem, messages) {
  const results = [];
  for (const message of messages) {
    if (message?.role !== "user") continue;
    const parsed = extractKnowledgeResults(String(message.content || ""));
    if (parsed) results.splice(0, results.length, ...parsed);
  }
  const points = extractKnowledgePoints(messages);
  const pointById = new Map(points.map((p) => [Number(p.id), p]));
  const priorityFor = (name) => {
    if (/边界|重复|空|严格|易错/.test(name)) return "\u6613\u9519";
    if (/规则|哈希|栈|不变量|通法/.test(name)) return "\u91CD\u70B9";
    return "";
  };
  const pointDetails = {
    \u95F0\u5E74\u5224\u65AD\u89C4\u5219: {
      intuition: "\u5148\u56FA\u5B9A\u8FD9\u4E00\u5E74\u7684\u4E8C\u6708\u5929\u6570\uFF0C\u540E\u9762\u7684\u7D2F\u52A0\u624D\u6709\u4F9D\u636E",
      error: "\u53EA\u5199\u56DB\u5E74\u4E00\u95F0\uFF0C\u6F0F\u6389\u6574\u767E\u5E74\u548C\u56DB\u767E\u5E74\u7684\u4F8B\u5916",
      correct: "\u7528 (year % 4 == 0 && year % 100 != 0) || year % 400 == 0"
    },
    \u6708\u4EFD\u5929\u6570\u7D2F\u8BA1: {
      intuition: "\u6574\u6708\u5929\u6570\u5148\u7D2F\u52A0\uFF0C\u5F53\u6708\u7684\u65E5\u53F7\u6700\u540E\u8865",
      error: "\u6708\u4EFD\u4ECE 1 \u5F00\u59CB\uFF0C\u4F46\u6570\u7EC4\u4E0B\u6807\u4ECE 0 \u5F00\u59CB\uFF0C\u5BB9\u6613\u5DEE\u4E00",
      correct: "\u53D6 days[month - 1]\uFF0C\u4E0D\u8981\u76F4\u63A5\u53D6 days[month]"
    },
    \u8FB9\u754C\u4E0E\u8F93\u5165\u5904\u7406: {
      intuition: "\u5148\u628A\u4E0D\u53EF\u80FD\u51FA\u73B0\u7684\u65E5\u671F\u6321\u5728\u5916\u9762\uFF0C\u518D\u8FDB\u5165\u8BA1\u7B97",
      error: "\u53EA\u68C0\u67E5\u6708\u4EFD\uFF0C\u5FD8\u4E86\u68C0\u67E5\u65E5\u53F7\u662F\u5426\u8D85\u8FC7\u5F53\u6708\u5929\u6570",
      correct: "\u5148\u5224\u65AD\u6708\u4EFD\u8303\u56F4\uFF0C\u518D\u6309\u5F53\u6708\u5929\u6570\u5224\u65AD\u65E5\u53F7"
    },
    \u54C8\u5E0C\u8868\u67E5\u627E: {
      intuition: "\u8BB0\u4F4F\u5DF2\u7ECF\u89C1\u8FC7\u7684\u503C\uFF0C\u67E5\u627E\u5C31\u4E0D\u518D\u56DE\u5934\u626B",
      error: "\u53EA\u60F3\u5230\u5B58\u503C\uFF0C\u5FD8\u4E86\u8FD8\u8981\u4FDD\u5B58\u5BF9\u5E94\u7684\u4E0B\u6807",
      correct: "\u7528 seen[value] = index \u540C\u65F6\u4FDD\u5B58\u503C\u548C\u4E0B\u6807"
    },
    \u4E00\u8FB9\u904D\u5386\u4E00\u8FB9\u5EFA\u8868: {
      intuition: "\u5148\u67E5 need\uFF0C\u518D\u628A\u5F53\u524D\u503C\u5199\u5165 seen",
      error: "\u5148\u5199 seen \u518D\u67E5 need\uFF0C\u53EF\u80FD\u628A\u5F53\u524D\u5143\u7D20\u5F53\u6210\u7B54\u6848",
      correct: "\u4FDD\u6301\u300C\u5148\u67E5\u540E\u5199\u300D\u7684\u987A\u5E8F"
    },
    \u91CD\u590D\u5143\u7D20\u4E0E\u7D22\u5F15\u8FB9\u754C: {
      intuition: "\u6BCF\u4E2A\u5143\u7D20\u53EA\u80FD\u7528\u4E00\u6B21\uFF0C\u7B54\u6848\u8981\u5728\u904D\u5386\u4E2D\u786E\u5B9A",
      error: "\u9047\u5230\u91CD\u590D\u503C\u65F6\u8FD4\u56DE\u4E86\u540C\u4E00\u4E2A\u4E0B\u6807\u4E24\u6B21",
      correct: "\u5148\u67E5 need\uFF0C\u547D\u4E2D\u5C31\u8FD4\u56DE seen[need] \u548C\u5F53\u524D i"
    }
  };
  const detailFor = (name, mastery) => {
    const detail = pointDetails[name];
    if (!detail) return "";
    if (mastery === "\u4E2D") return `
   - \u6838\u5FC3\u76F4\u89C9\uFF1A${detail.intuition}`;
    if (mastery === "\u4F4E" || mastery === "\u4E0D\u4F1A") {
      return `
   - \u6613\u9519\uFF1A${detail.error}
   - \u6B63\u786E\u505A\u6CD5\uFF1A${detail.correct}`;
    }
    return "";
  };
  const masteryLine = results.length ? results.map((r, index) => {
    const point = pointById.get(Number(r.id));
    const name = point?.name || `\u77E5\u8BC6\u70B9 ${r.id}`;
    const mastery = MASTERY_LABEL[r.mastery] || "\u672A\u9009\u62E9";
    const priority = priorityFor(name);
    const role = point?.role ? `\uFF5C\u672C\u9898\u4F5C\u7528\uFF1A${point.role}` : "";
    const tags = priority ? ` \xB7 ${priority}` : "";
    return `${index + 1}. ${name}\uFF08${mastery}${tags}\uFF09${role}${detailFor(name, mastery)}`;
  }).join("\n") : points.map((p, index) => {
    const priority = priorityFor(p.name);
    return `${index + 1}. ${p.name}\uFF08\u5F85\u590D\u4E60${priority ? ` \xB7 ${priority}` : ""}\uFF09${p.role ? `\uFF5C\u672C\u9898\u4F5C\u7528\uFF1A${p.role}` : ""}`;
  }).join("\n");
  const dateProblem = /日期|闰年|一年中|一年中的第/.test(cleanText(problem));
  const code = dateProblem ? [
    "```python",
    "def day_of_year(date_str: str) -> int:",
    '    year, month, day = map(int, date_str.split("-"))',
    "    is_leap = (year % 4 == 0 and year % 100 != 0) or (year % 400 == 0)",
    "    days = [31, 29 if is_leap else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]",
    "    return sum(days[: month - 1]) + day",
    "```"
  ].join("\n") : [
    "```text",
    "\u5148\u6309\u300C\u901A\u6CD5\u300D\u5199\u51FA\u51FD\u6570\u9AA8\u67B6\uFF0C\u518D\u8865\u6838\u5FC3\u5FAA\u73AF\uFF1B",
    "\u8FD9\u91CC\u53EA\u4FDD\u7559\u4F60\u6700\u7EC8\u8DD1\u901A\u7684\u5B9E\u73B0\uFF0C\u4E0D\u8981\u8D34\u6D4B\u8BD5\u4EE3\u7801\u3002",
    "```"
  ].join("\n");
  const verification = dateProblem ? [
    "\u624B\u9A8C\uFF1A\u7528 `2024-03-01` \u4EE3\u5165\uFF1A2024 \u662F\u95F0\u5E74\uFF0C\u4E8C\u6708 29 \u5929\uFF0C31 + 29 + 1 = 61\u3002",
    "- `2024-03-01` \u2192 `61`\uFF08\u95F0\u5E74 + \u4E8C\u6708 29 \u5929\uFF09",
    "- `2023-03-01` \u2192 `60`\uFF08\u5E73\u5E74\uFF09",
    "- `1900-03-01` \u2192 `60`\uFF08\u6574\u767E\u5E74\u4E0D\u95F0\uFF09"
  ].join("\n") : [
    "\u624B\u9A8C\uFF1A\u62FF\u6700\u5C0F\u6837\u4F8B\u9010\u884C\u4EE3\u5165\uFF0C\u786E\u8BA4\u6BCF\u4E00\u6B65\u7684\u4E2D\u95F4\u53D8\u91CF\u3002",
    "- \u6B63\u5E38\u6837\u4F8B\uFF1A\u624B\u7B97\u4E00\u904D\u5E76\u6838\u5BF9\u4E2D\u95F4\u53D8\u91CF\uFF1B",
    "- \u8FB9\u754C\u6837\u4F8B\uFF1A\u7A7A\u8F93\u5165\u3001\u5355\u5143\u7D20\u6216\u91CD\u590D\u5143\u7D20\uFF1B",
    "- \u6781\u503C\u6837\u4F8B\uFF1A\u6570\u636E\u89C4\u6A21\u53D6\u4E0A\u9650\u65F6\u590D\u6742\u5EA6\u662F\u5426\u53EF\u63A5\u53D7\u3002"
  ].join("\n");
  const mistakes = dateProblem ? [
    "- \u95F0\u5E74\u89C4\u5219\u6F0F\u6389\u300C\u6574\u767E\u5E74\u300D\u6216\u300C\u56DB\u767E\u5E74\u300D\u7684\u4F8B\u5916\uFF1B",
    "- \u6708\u4EFD\u4E0B\u6807\u548C\u5B9E\u9645\u6708\u4EFD\u5DEE\u4E00\uFF1B",
    "- \u53EA\u6D4B\u5E38\u89C4\u65E5\u671F\uFF0C\u4E0D\u6D4B\u5E74\u521D\u3001\u5E74\u672B\u548C 2 \u6708 29 \u65E5\u3002"
  ].join("\n") : [
    "- \u53EA\u9A8C\u8BC1\u6B63\u5E38\u6837\u4F8B\uFF0C\u6F0F\u6389\u7A7A\u8F93\u5165\u3001\u5355\u5143\u7D20\u6216\u91CD\u590D\u503C\uFF1B",
    "- \u4FEE\u6539\u6307\u9488 / \u4E0B\u6807\u65F6\u987A\u5E8F\u4E0D\u5BF9\uFF0C\u8986\u76D6\u4E86\u8FD8\u8981\u7528\u7684\u503C\uFF1B",
    "- \u6CA1\u60F3\u6E05\u695A\u5FAA\u73AF\u7ED3\u675F\u540E\u7B54\u6848\u505C\u5728\u54EA\u4E00\u4E2A\u72B6\u6001\u3002"
  ].join("\n");
  return [
    `# ${mockTitle(problem)}`,
    "",
    "## \u4E00\u3001\u77E5\u8BC6\u70B9",
    "",
    masteryLine || "- \u6682\u65E0\u77E5\u8BC6\u70B9\u8BB0\u5F55",
    "",
    "## \u4E8C\u3001\u901A\u6CD5",
    "",
    dateProblem ? [
      "1. \u5148\u5224\u65AD\u95F0\u5E74\uFF0C\u786E\u5B9A\u4E8C\u6708\u5929\u6570\u3002",
      "2. \u7528\u4E00\u4E2A\u6570\u7EC4\u5B58\u6BCF\u6708\u5929\u6570\u3002",
      "3. \u7D2F\u52A0\u5F53\u6708\u4E4B\u524D\u7684\u6574\u6708\u5929\u6570\u3002",
      "4. \u518D\u52A0\u4E0A\u5F53\u6708\u65E5\u53F7\uFF0C\u8FD4\u56DE\u7ED3\u679C\u3002"
    ].join("\n") : [
      "1. \u5148\u56FA\u5B9A\u5FAA\u73AF\u4E0D\u53D8\u91CF\uFF1A\u6BCF\u4E00\u8F6E\u5F00\u59CB\u524D\uFF0C\u54EA\u4E9B\u4FE1\u606F\u4E00\u5B9A\u6210\u7ACB\u3002",
      "2. \u9009\u62E9\u80FD\u7EF4\u62A4\u8FD9\u4E2A\u4E0D\u53D8\u91CF\u7684\u6570\u636E\u7ED3\u6784\u3002",
      "3. \u6BCF\u8F6E\u53EA\u66F4\u65B0\u5FC5\u8981\u72B6\u6001\uFF0C\u5904\u7406\u8FB9\u754C\u540E\u518D\u7EE7\u7EED\u3002",
      "4. \u7528\u6700\u5C0F\u6837\u4F8B\u548C\u8FB9\u754C\u6837\u4F8B\u9A8C\u8BC1\u3002"
    ].join("\n"),
    "",
    "## \u4E09\u3001\u4EE3\u7801",
    "",
    code,
    "",
    "## \u56DB\u3001\u9A8C\u8BC1",
    "",
    verification,
    "",
    "## \u4E94\u3001\u6613\u9519\u70B9",
    "",
    mistakes,
    "",
    "## \u516D\u3001\u4E00\u53E5\u8BDD",
    "",
    dateProblem ? "> \u5148\u628A\u4F1A\u53D8\u7684\u95F0\u5E74\u89C4\u5219\u56FA\u5B9A\u4E0B\u6765\uFF0C\u5269\u4E0B\u5C31\u53EA\u662F\u6309\u6708\u7D2F\u52A0\u3002" : "> \u5148\u8BA9\u4E0D\u53D8\u91CF\u8BF4\u6E05\u695A\uFF0C\u518D\u8BA9\u4EE3\u7801\u66FF\u5B83\u8DD1\u8D77\u6765\u3002"
  ].join("\n");
}
function buildMockMicroCards(problem) {
  const points = pickPoints(problem).slice(0, 3);
  const cards = points.map((point, index) => ({
    id: index + 1,
    title: point.name,
    gap: point.role || "\u8FD9\u4E2A\u77E5\u8BC6\u70B9\u5728\u672C\u9898\u4E2D\u7684\u4F5C\u7528\u8FD8\u4E0D\u591F\u6E05\u695A",
    seconds: 45,
    content: `\u5148\u53EA\u6293\u8FD9\u4E2A\u77E5\u8BC6\u70B9\u5728\u672C\u9898\u91CC\u7684\u804C\u8D23\uFF1A${point.role || point.name}\u3002\u628A\u5B83\u548C\u9898\u76EE\u4E2D\u7684\u4E00\u6B65\u64CD\u4F5C\u5BF9\u5E94\u8D77\u6765\uFF0C\u4E0D\u8981\u6025\u7740\u80CC\u5B8C\u6574\u89E3\u6CD5\u3002`,
    question: `\u7528\u4F60\u81EA\u5DF1\u7684\u8BDD\u8BF4\u8BF4\uFF1A${point.name}\u5728\u8FD9\u9053\u9898\u91CC\u8D1F\u8D23\u4EC0\u4E48\uFF1F`,
    reference: point.role || `${point.name}\u662F\u8FD9\u9053\u9898\u7684\u5173\u952E\u6B65\u9AA4\u4E4B\u4E00\u3002`,
    rubric: [`\u8BF4\u6E05 ${point.name} \u7684\u4F5C\u7528`, "\u80FD\u628A\u5B83\u5BF9\u5E94\u5230\u9898\u76EE\u4E2D\u7684\u64CD\u4F5C"]
  }));
  return [
    `\u5148\u8BCA\u65AD\u4E00\u4E0B\uFF1A\u4F60\u53EF\u80FD\u5361\u5728\u300C${points[0]?.name || "\u77E5\u8BC6\u70B9\u5E94\u7528"}\u300D\u8FD9\u4E00\u5C42\u3002`,
    "",
    "```microcards",
    JSON.stringify({ diagnosis: points[0]?.role || "\u5148\u8865\u4E00\u4E2A\u6700\u5C0F\u7684\u77E5\u8BC6\u7F3A\u53E3\u3002", cards }),
    "```",
    "",
    "\u5148\u9009\u4E00\u5F20\u6700\u63A5\u8FD1\u4F60\u5361\u70B9\u7684\u5361\uFF0C\u8BFB\u5B8C\u56DE\u7B54\u5361\u7247\u672B\u5C3E\u7684\u95EE\u9898\u3002"
  ].join("\n");
}
function buildMockReply(messages) {
  const all = Array.isArray(messages) ? messages : [];
  const assistantCount = all.filter((m) => m?.role === "assistant").length;
  const userText = extractLatestUser(all);
  const latestUser = [...all].reverse().find((m) => m?.role === "user");
  const hasImage = contentHasImage(latestUser?.content);
  const firstProblem = all.find((m) => m?.role === "user")?.content || "";
  const problem = contentToText(firstProblem);
  const latestCodeText = [...all].filter((message) => message?.role === "user").reverse().map((message) => contentToText(message?.content || "")).find((text) => /```/.test(text)) || "";
  const systemText = contentToText(
    all.find((m) => m?.role === "system")?.content || ""
  );
  const mode = /当前模式：([^\n（]+)/.exec(systemText)?.[1]?.trim() || "";
  if (extractKnowledgeResults(userText)) {
    return buildAfterKnowledge(problem, userText, all);
  }
  if (mode === "\u5FEB\u901F\u4E86\u89E3") {
    return buildQuickAnswer(problem, userText);
  }
  if (mode === "\u627E\u9519\u8BEF") {
    if (/```/.test(userText)) return buildCodeReview(userText, problem);
    return [
      "\u5148\u522B\u6025\u7740\u731C\u3002\u628A\u8FD9\u4E09\u6837\u8D34\u4E0A\u6765\uFF0C\u6211\u5C31\u80FD\u5B9A\u4F4D\u5230\u5177\u4F53\u54EA\u4E00\u6B65\uFF1A",
      "",
      "1. \u51FA\u9519\u7684\u90A3\u6BB5\u4EE3\u7801\uFF08\u6574\u6BB5\uFF0C\u6216\u80FD\u590D\u73B0\u95EE\u9898\u7684\u6700\u5C0F\u7247\u6BB5\uFF09\uFF1B",
      "2. \u4F60\u671F\u671B\u7684\u8F93\u51FA\uFF1B",
      "3. \u5B9E\u9645\u8F93\u51FA\u6216\u62A5\u9519\u4FE1\u606F\u3002",
      "",
      "\u5982\u679C\u8FD8\u6CA1\u6709\u62A5\u9519\u3001\u53EA\u662F\u7ED3\u679C\u4E0D\u5BF9\uFF0C\u518D\u8865\u4E00\u53E5\uFF1A\u4F60\u624B\u52A8\u8DD1\u8FC7\u54EA\u4E2A\u6837\u4F8B\uFF1F"
    ].join("\n");
  }
  if (mode === "\u4EE3\u7801\u590D\u76D8") {
    return buildMockReview(latestCodeText || userText, problem);
  }
  if (assistantCount === 0) {
    const opening = buildOpening(problem);
    return hasImage ? `${opening}

> \u6F14\u793A\u6A21\u578B\u8BFB\u4E0D\u4E86\u56FE\u7247\u5185\u5BB9\u3002\u63A5\u5165\u652F\u6301\u89C6\u89C9\u7684\u6A21\u578B\u540E\u53EF\u4EE5\u8BC6\u522B\u622A\u56FE\uFF1B\u73B0\u5728\u4E5F\u53EF\u4EE5\u628A\u9898\u5E72\u6587\u5B57\u76F4\u63A5\u8D34\u8FDB\u6765\u3002` : opening;
  }
  if (/出.*题|练练/.test(userText)) {
    return buildMockExercise(problem, latestCodeText);
  }
  if (/展开|细一点|再讲|给个提示|一个提示/.test(userText)) {
    return buildHint(problem);
  }
  if (/(^|[，。\s])(完成|做完了|写完了|搞定)([，。！\s]|$)/.test(userText) || /生成.*笔记/.test(userText)) {
    return buildNote(problem, all);
  }
  if (/直接讲解|不要生成.*卡|别生成.*卡/.test(userText)) {
    return buildHint(problem);
  }
  const cardContinuation = /已经理解了知识卡|回到原题，用提问引导/.test(userText);
  const looksLikeCode = /```(?:python|js|javascript|java|cpp|c\+\+|ts|typescript|c)/i.test(userText);
  const looksStuck = /提示|没有思路|不会做|卡住|help|不懂|没理解|更基础/i.test(userText);
  const asksFullCodeReview = /检查代码|给出.*(?:正确|优化).*代码|优化后的代码/.test(userText);
  if (!cardContinuation && looksLikeCode && asksFullCodeReview) {
    return buildMockReview(userText, problem);
  }
  if (!cardContinuation && (looksLikeCode || looksStuck)) {
    return buildMockMicroCards(problem);
  }
  if (/```(?:python|js|javascript|java|cpp|c\+\+|ts|typescript|c)/i.test(userText)) {
    return buildCodeReview(userText, problem);
  }
  if (hasImage) {
    return [
      "\u56FE\u7247\u6536\u5230\u4E86\uFF0C\u4F46\u6F14\u793A\u6A21\u578B\u65E0\u6CD5\u8BFB\u53D6\u56FE\u7247\u91CC\u7684\u5185\u5BB9\u3002",
      "",
      "\u4F60\u53EF\u4EE5\uFF1A",
      "",
      "1. \u628A\u9898\u76EE/\u4EE3\u7801\u7528\u6587\u5B57\u8D34\u8FDB\u6765\uFF1B",
      "2. \u6216\u5728\u300C\u6A21\u578B\u8BBE\u7F6E\u300D\u91CC\u5207\u6362\u5230\u652F\u6301\u89C6\u89C9\u7684\u6A21\u578B\uFF08\u5982 GPT-4o \u7CFB\u5217\uFF09\u3002",
      "",
      "\u5982\u679C\u4F60\u613F\u610F\uFF0C\u6211\u4E5F\u53EF\u4EE5\u5148\u6839\u636E\u4F60\u6587\u5B57\u63CF\u8FF0\u7684\u76EE\u6807\uFF0C\u7EE7\u7EED\u7ED9\u4F60\u9012\u8FDB\u63D0\u793A\u3002"
    ].join("\n");
  }
  if (/提示|没有思路|不会做|卡住|help/i.test(userText)) {
    return buildHint(problem);
  }
  if (assistantCount === 1) {
    return [
      "\u53EF\u4EE5\u5148\u4E0D\u5199\u5B8C\u6574\u4EE3\u7801\u3002\u6211\u4EEC\u5148\u7EA6\u5B9A\u4E00\u4E2A\u5C0F\u76EE\u6807\uFF1A",
      "",
      "**\u628A\u300C\u8F93\u5165 \u2192 \u4E2D\u95F4\u72B6\u6001 \u2192 \u8F93\u51FA\u300D\u7528\u81EA\u5DF1\u7684\u8BDD\u5199\u51FA\u6765\u3002**",
      "",
      "\u4F8B\u5982\uFF0C\u7528\u4E00\u884C\u6587\u5B57\u63CF\u8FF0\uFF1A\u5BF9\u6BCF\u4E00\u4E2A ______\uFF0C\u6211\u7EF4\u62A4 ______\uFF0C\u6700\u540E\u8F93\u51FA ______\u3002",
      "",
      "\u5B8C\u6210\u8FD9\u4E2A\u586B\u7A7A\u540E\uFF0C\u518D\u8003\u8651\u7528\u54EA\u79CD\u5FAA\u73AF\u3002\u4F60\u613F\u610F\u5148\u8BD5\u7740\u586B\u4E00\u586B\u5417\uFF1F"
    ].join("\n");
  }
  return [
    "\u6211\u4EEC\u7EE7\u7EED\u5F80\u524D\u632A\u4E00\u6B65\u3002",
    "",
    masterySentence([]) + " \u5148\u522B\u6C42\u4E00\u6B21\u5199\u5BF9\uFF0C\u5148\u5199\u51FA\u4E00\u4E2A\u300C\u54EA\u6015\u4F4E\u6548\u4F46\u6B63\u786E\u300D\u7684\u7248\u672C\uFF0C\u518D\u8C08\u4F18\u5316\u3002",
    "",
    "\u4F60\u53EF\u4EE5\u544A\u8BC9\u6211\uFF1A\u73B0\u5728\u5361\u5728**\u601D\u8DEF**\u3001**\u8FB9\u754C**\uFF0C\u8FD8\u662F**\u4EE3\u7801\u5B9E\u73B0**\uFF1F\u6211\u6309\u5BF9\u5E94\u7684\u65B9\u5411\u7ED9\u4F60\u4E0B\u4E00\u5C42\u63D0\u793A\u3002"
  ].join("\n");
}
function contextLine(context, label) {
  const match = String(context || "").match(new RegExp(`${label}[\uFF1A:]\\s*([^\\n]+)`));
  return match?.[1]?.trim() || "";
}
function firstCodeBlock(context) {
  const match = String(context || "").match(/```([a-zA-Z+#]*)\r?\n([\s\S]*?)```/);
  if (!match) return null;
  const language = (match[1] || "python").toLowerCase();
  const supported = /^(python|py|javascript|js|typescript|ts|cpp|c\+\+|java|c|go)$/.test(language) ? language : "python";
  const normalizedLanguage = supported === "py" ? "python" : supported === "js" ? "javascript" : supported === "ts" ? "typescript" : supported === "c++" ? "cpp" : supported;
  return { language: normalizedLanguage, code: match[2].trim().slice(0, 3e3) };
}
function reviewTopic(context) {
  const known = contextLine(context, "\u9898\u76EE");
  const knowledge = contextLine(context, "\u77E5\u8BC6\u70B9");
  const firstPoint = knowledge.split(/[、,，]/)[0]?.replace(/（[^）]*）/g, "").trim();
  if (/两数之和|two.?sum/i.test(known)) return { topic: "\u4E24\u6570\u4E4B\u548C", point: firstPoint || "\u54C8\u5E0C\u8868\u67E5\u627E" };
  if (/日期|闰年/i.test(known)) return { topic: "\u65E5\u671F\u8F6C\u5E74\u5185\u7B2C\u51E0\u5929", point: firstPoint || "\u95F0\u5E74\u5224\u65AD\u89C4\u5219" };
  if (/括号|parenthes/i.test(known)) return { topic: "\u6709\u6548\u62EC\u53F7", point: firstPoint || "\u6808\u7684\u5148\u8FDB\u540E\u51FA" };
  if (/链表/i.test(known)) return { topic: "\u94FE\u8868\u9898", point: firstPoint || "\u6307\u9488\u4FEE\u6539\u987A\u5E8F" };
  return {
    topic: known ? clip(cleanText(known), 18) : "\u8FD9\u9053\u9898",
    point: firstPoint || "\u6838\u5FC3\u601D\u8DEF"
  };
}
function buildMockReviewCards(context) {
  const { topic, point } = reviewTopic(context);
  const codeBlock = firstCodeBlock(context);
  const fallbackCode = "def solve(nums, target):\n    seen = {}\n    for i, value in enumerate(nums):\n        need = target - value\n        if need in seen:\n            return [seen[need], i]\n        seen[value] = i\n    return []\n";
  const snippet = codeBlock?.code || fallbackCode;
  const language = codeBlock?.language || "python";
  return [
    {
      mode: "explain",
      pointName: point,
      title: `${point} \xB7 \u89C4\u5219\u590D\u8FF0`,
      prompt: `\u4E0D\u770B\u5BF9\u8BDD\uFF0C\u7528\u81EA\u5DF1\u7684\u8BDD\u89E3\u91CA\u300C${point}\u300D\u3002\u8BF7\u8BF4\u6E05\uFF1A\u5B83\u89E3\u51B3\u4EC0\u4E48\u95EE\u9898\u3001\u4F9D\u8D56\u7684\u5173\u952E\u6761\u4EF6\u662F\u4EC0\u4E48\u3001\u5728\u4EC0\u4E48\u60C5\u51B5\u4E0B\u4F1A\u5931\u6548\u3002`,
      reference: `\u53C2\u8003\u5B66\u4E60\u8BB0\u5F55\u4E2D\u5173\u4E8E\u300C${point}\u300D\u7684\u8BB2\u89E3\uFF0C\u4EE5\u53CA\u300C${topic}\u300D\u7684\u901A\u7528\u89E3\u6CD5\u3002\u68C0\u67E5\u81EA\u5DF1\u662F\u5426\u8BF4\u6E05\u4E86\u5B9A\u4E49\u3001\u6761\u4EF6\u548C\u8FB9\u754C\uFF0C\u5E76\u4E0E\u5BF9\u8BDD\u4E2D\u7684\u89E3\u91CA\u5BF9\u7167\u3002`,
      hints: ["\u5148\u7528\u81EA\u5DF1\u7684\u8BDD\u8BF4\u51FA\u5B83\u89E3\u51B3\u4EC0\u4E48\u95EE\u9898\u3002", "\u518D\u8865\u5145\u4E00\u4E2A\u8FB9\u754C\u6761\u4EF6\u6216\u53CD\u4F8B\u3002"],
      rubric: ["\u8BF4\u6E05\u5B9A\u4E49\u6216\u4F5C\u7528", "\u8BF4\u6E05\u5173\u952E\u6761\u4EF6", "\u80FD\u6307\u51FA\u8FB9\u754C\u6216\u53CD\u4F8B"]
    },
    {
      mode: "trace",
      title: `${topic} \xB7 \u624B\u63A8\u53D8\u91CF`,
      prompt: "\u9010\u8F6E\u63A8\u6F14\u4E0B\u9762\u4EE3\u7801\u7684\u5173\u952E\u53D8\u91CF\u3002\u8BF7\u5199\u51FA\u6BCF\u4E00\u8F6E\u7684 i\u3001value\u3001need\uFF0C\u4EE5\u53CA\u5FAA\u73AF\u7ED3\u675F\u6216\u8FD4\u56DE\u65F6\u7684\u72B6\u6001\u4E0E\u7ED3\u679C\u3002",
      reference: "\u6309\u4EE3\u7801\u9010\u884C\u6267\u884C\uFF1A\u8BB0\u5F55\u5FAA\u73AF\u524D\u7684\u521D\u59CB\u72B6\u6001\u3001\u6BCF\u4E00\u8F6E\u53D8\u91CF\u5982\u4F55\u66F4\u65B0\u3001\u5FAA\u73AF\u9000\u51FA\u6216\u8FD4\u56DE\u7684\u6761\u4EF6\u3002\u4EE5\u4EE3\u7801\u5B9E\u9645\u6267\u884C\u7ED3\u679C\u4E3A\u51C6\u3002",
      snippet,
      language,
      hints: ["\u5148\u5199\u5FAA\u73AF\u5F00\u59CB\u524D\u7684\u521D\u59CB\u72B6\u6001\u3002", "\u6BCF\u8F6E\u7ED3\u675F\u65F6\u66F4\u65B0\u4E00\u6B21 seen\uFF0C\u518D\u8FDB\u5165\u4E0B\u4E00\u8F6E\u3002"],
      rubric: ["\u521D\u59CB\u72B6\u6001\u6B63\u786E", "\u6BCF\u8F6E\u53D8\u91CF\u66F4\u65B0\u6B63\u786E", "\u80FD\u8BF4\u6E05\u9000\u51FA\u6216\u8FD4\u56DE\u6761\u4EF6"]
    },
    {
      mode: "code",
      title: `${topic} \xB7 \u9ED8\u5199\u4EE3\u7801`,
      prompt: "\u4E0D\u770B\u5386\u53F2\u8BB0\u5F55\uFF0C\u91CD\u65B0\u5199\u51FA\u8FD9\u9053\u9898\u7684\u6838\u5FC3\u89E3\u6CD5\uFF0C\u5E76\u8BF4\u660E\u65F6\u95F4\u3001\u7A7A\u95F4\u590D\u6742\u5EA6\u3002AI \u53EA\u505A\u903B\u8F91\u5BA1\u67E5\uFF0C\u4E0D\u8FD0\u884C\u4EE3\u7801\uFF0C\u4E5F\u4E0D\u4F9D\u8D56\u7F16\u8BD1\u5668\u6216\u6D4B\u8BD5\u7ED3\u679C\u3002",
      reference: codeBlock?.code || "\u53C2\u8003\u590D\u4E60\u7B14\u8BB0\u4E2D\u7684\u6700\u7EC8\u6B63\u786E\u4EE3\u7801\uFF1B\u91CD\u70B9\u5BF9\u7167\u5FAA\u73AF\u4E0D\u53D8\u91CF\u7684\u7EF4\u62A4\u3001\u7D22\u5F15\u66F4\u65B0\u987A\u5E8F\u548C\u8FB9\u754C\u5904\u7406\u3002",
      language,
      hints: ["\u5148\u5199\u51FD\u6570\u7B7E\u540D\u548C\u8F93\u5165\u8F93\u51FA\u3002", "\u518D\u5199\u4E3B\u5FAA\u73AF\u3001\u72B6\u6001\u66F4\u65B0\u548C\u8FB9\u754C\u8FD4\u56DE\u3002"],
      rubric: ["\u6838\u5FC3\u601D\u8DEF\u6B63\u786E", "\u8FB9\u754C\u5904\u7406\u5B8C\u6574", "\u590D\u6742\u5EA6\u8BF4\u660E\u51C6\u786E"]
    }
  ];
}
function gradeMockReview(card, answer) {
  const text = String(answer || "").trim();
  const mode = card?.mode || "explain";
  const short = text.length < 12;
  const mentionsReasoning = /因为|所以|复杂度|条件|边界|循环|索引|返回|时间|空间/.test(text);
  const codeLike = /(^|\n)\s*(def |class |function |for |while |if |return |int |void )/m.test(text);
  let verdict = "partial";
  let score = 62;
  let suggestedRating = "hard";
  let feedback = "\u5185\u5BB9\u57FA\u672C\u5230\u4F4D\uFF0C\u4F46\u8FD8\u7F3A\u5C11\u4E00\u4E2A\u5173\u952E\u6761\u4EF6\u6216\u8FB9\u754C\u8BF4\u660E\u3002\u8BD5\u7740\u628A\u201C\u4E3A\u4EC0\u4E48\u201D\u8BB2\u51FA\u6765\uFF0C\u800C\u4E0D\u53EA\u662F\u63CF\u8FF0\u6B65\u9AA4\u3002";
  const missing = ["\u5173\u952E\u6761\u4EF6/\u539F\u56E0", "\u4E00\u4E2A\u8FB9\u754C\u6216\u53CD\u4F8B"];
  if (short) {
    verdict = "incorrect";
    score = 28;
    suggestedRating = "again";
    feedback = "\u56DE\u7B54\u8FD8\u592A\u77ED\uFF0C\u6682\u65F6\u770B\u4E0D\u51FA\u662F\u5426\u771F\u6B63\u638C\u63E1\u3002\u5148\u5199\u4E0B\u4F60\u7684\u6838\u5FC3\u7ED3\u8BBA\uFF0C\u518D\u8865\u4E00\u4E2A\u539F\u56E0\u6216\u4F8B\u5B50\u3002";
  } else if (mode === "code") {
    if (codeLike && text.length > 55) {
      verdict = "correct";
      score = 84;
      suggestedRating = "good";
      feedback = "\u7ED3\u6784\u4E0A\u5DF2\u7ECF\u5305\u542B\u53EF\u6267\u884C\u7684\u89E3\u6CD5\u3002\u8BF7\u518D\u81EA\u67E5\uFF1A\u7A7A\u8F93\u5165\u3001\u91CD\u590D\u5143\u7D20\u3001\u7D22\u5F15\u66F4\u65B0\u987A\u5E8F\uFF0C\u4EE5\u53CA\u590D\u6742\u5EA6\u662F\u5426\u8BF4\u660E\u6E05\u695A\u3002";
    } else {
      verdict = "partial";
      score = 58;
      suggestedRating = "hard";
      feedback = "\u6587\u5B57\u63CF\u8FF0\u6709\u4E86\uFF0C\u4F46\u8FD8\u4E0D\u50CF\u4E00\u4EFD\u5B8C\u6574\u4EE3\u7801\u3002\u8865\u4E0A\u51FD\u6570\u7B7E\u540D\u3001\u4E3B\u5FAA\u73AF\u548C\u8FD4\u56DE\u6761\u4EF6\uFF0C\u518D\u5BF9\u7167\u590D\u4E60\u7B14\u8BB0\u68C0\u67E5\u3002";
    }
  } else if (mentionsReasoning && text.length > 35) {
    verdict = "correct";
    score = 86;
    suggestedRating = "good";
    feedback = "\u7ED3\u8BBA\u3001\u539F\u56E0\u548C\u5173\u952E\u6761\u4EF6\u57FA\u672C\u90FD\u8986\u76D6\u5230\u4E86\u3002\u53EF\u4EE5\u518D\u8865\u4E00\u4E2A\u53CD\u4F8B\uFF0C\u68C0\u9A8C\u81EA\u5DF1\u662F\u5426\u771F\u6B63\u7406\u89E3\u8FB9\u754C\u3002";
  }
  return {
    verdict,
    score,
    feedback: `${feedback}\uFF08\u6F14\u793A\u6A21\u5F0F\u4E3A\u542F\u53D1\u5F0F\u6279\u6539\uFF0C\u771F\u5B9E\u6A21\u578B\u4F1A\u505A\u66F4\u7EC6\u7684\u903B\u8F91\u5BA1\u67E5\u3002\uFF09`,
    missing: verdict === "correct" ? ["\u8FB9\u754C\u53CD\u4F8B\uFF08\u53EF\u9009\uFF09"] : missing,
    suggestedRating
  };
}

// extension/src/hostApi.mjs
var ApiError = class extends Error {
  constructor(message, status = 0, code = "request_failed", detail = "") {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
};
function serializeError(error) {
  if (error instanceof ApiError) {
    return { message: error.message, status: error.status, code: error.code, detail: error.detail };
  }
  return {
    message: String(error?.message || "\u6A21\u578B\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002").slice(0, 500),
    status: 502,
    code: "unknown_error",
    detail: String(error?.stack || error || "").slice(0, 400)
  };
}
function createAbortError() {
  const error = new Error("Aborted");
  error.name = "AbortError";
  return error;
}
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
function normalizeBaseUrl(baseUrl) {
  const raw = String(baseUrl || "").trim();
  if (raw.startsWith("mock://")) return raw;
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new ApiError("API Base URL \u683C\u5F0F\u4E0D\u6B63\u786E\uFF0C\u5E94\u4EE5 http:// \u6216 https:// \u5F00\u5934\u3002", 400, "invalid_base_url");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ApiError("API Base URL \u53EA\u652F\u6301 http/https\u3002", 400, "invalid_base_url");
  }
  return url.toString();
}
function chatEndpointFor(baseUrl) {
  if (baseUrl.startsWith("mock://")) return baseUrl;
  const url = new URL(baseUrl);
  const pathname = url.pathname.replace(/\/+$/, "");
  if (/\/chat\/completions$/.test(pathname)) {
    url.pathname = pathname;
    return url.toString();
  }
  if (/\/v\d+$/.test(pathname)) {
    url.pathname = `${pathname}/chat/completions`;
  } else {
    url.pathname = `${pathname}/v1/chat/completions`.replace(/\/{2,}/g, "/");
  }
  return url.toString();
}
function normalizeConfig(input = {}) {
  return {
    id: String(input.id || ""),
    name: String(input.name || "\u672A\u547D\u540D\u6A21\u578B").slice(0, 60),
    baseUrl: normalizeBaseUrl(input.baseUrl),
    apiKey: String(input.apiKey || "").trim(),
    model: String(input.model || "deepseek-chat").trim(),
    temperature: typeof input.temperature === "number" && Number.isFinite(input.temperature) ? Math.min(2, Math.max(0, input.temperature)) : 0.6,
    stream: input.stream !== false
  };
}
function normalizeMessageContent(content) {
  if (typeof content === "string") return content.slice(0, 12e4);
  if (!Array.isArray(content)) return "";
  const parts = [];
  for (const part of content.slice(0, 20)) {
    if (!part || typeof part !== "object") continue;
    if (part.type === "text" && typeof part.text === "string") {
      parts.push({ type: "text", text: part.text.slice(0, 12e4) });
      continue;
    }
    if (part.type === "image_url" && part.image_url && typeof part.image_url.url === "string" && /^data:image\//.test(part.image_url.url) && part.image_url.url.length <= 8e6) {
      parts.push({ type: "image_url", image_url: { url: part.image_url.url } });
    }
  }
  return parts;
}
function normalizeMessages(input) {
  if (!Array.isArray(input) || input.length === 0) {
    throw new ApiError("\u5BF9\u8BDD\u6D88\u606F\u4E3A\u7A7A\u3002", 400, "empty_messages");
  }
  if (input.length > 80) {
    throw new ApiError("\u5F53\u524D\u4F1A\u8BDD\u6D88\u606F\u8FC7\u591A\uFF0C\u8BF7\u65B0\u5EFA\u4E00\u4E2A\u9898\u76EE\u4F1A\u8BDD\u518D\u7EE7\u7EED\u3002", 400, "too_many_messages");
  }
  return input.filter((m) => m && (m.role === "user" || m.role === "assistant" || m.role === "system")).map((m) => ({ role: m.role, content: normalizeMessageContent(m.content) })).filter((m) => typeof m.content === "string" ? m.content.length > 0 : m.content.length > 0);
}
function friendlyUpstreamError(status, rawText) {
  let providerMessage = "";
  try {
    const parsed = JSON.parse(rawText);
    providerMessage = String(
      parsed?.error?.message || parsed?.message || parsed?.error?.code || parsed?.error || ""
    );
  } catch {
    providerMessage = String(rawText || "").slice(0, 500);
  }
  providerMessage = providerMessage.replace(/\s+/g, " ").trim().slice(0, 500);
  if (status === 401 || status === 403) {
    return new ApiError(
      "\u6A21\u578B\u9274\u6743\u5931\u8D25\uFF1A\u8BF7\u68C0\u67E5 API Key \u662F\u5426\u6B63\u786E\u3001\u662F\u5426\u6709\u8BE5\u6A21\u578B\u7684\u6743\u9650\u3002",
      status,
      "auth_failed",
      providerMessage
    );
  }
  if (status === 402 || /余额不足|insufficient.?quota|insufficient.?balance|quota.*exceeded/i.test(providerMessage)) {
    return new ApiError("\u8D26\u6237\u4F59\u989D\u4E0D\u8DB3\u6216\u989D\u5EA6\u5DF2\u7528\u5C3D\uFF0C\u8BF7\u5145\u503C\u6216\u66F4\u6362 API Key\u3002", 402, "insufficient_balance", providerMessage);
  }
  if (status === 429) {
    return new ApiError("\u8BF7\u6C42\u592A\u9891\u7E41\u6216\u8D85\u51FA\u901F\u7387\u9650\u5236\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002", 429, "rate_limited", providerMessage);
  }
  if (status === 404) {
    return new ApiError(
      "\u63A5\u53E3\u5730\u5740\u4E0D\u5B58\u5728\uFF08404\uFF09\u3002\u8BF7\u68C0\u67E5 Base URL\uFF1B\u4E5F\u53EF\u4EE5\u76F4\u63A5\u586B\u5199\u5B8C\u6574\u7684 /chat/completions \u5730\u5740\u3002",
      404,
      "endpoint_not_found",
      providerMessage
    );
  }
  if (status === 400 || status === 422) {
    return new ApiError(
      `\u6A21\u578B\u670D\u52A1\u62D2\u7EDD\u4E86\u8BF7\u6C42\uFF1A${providerMessage || "\u8BF7\u68C0\u67E5\u6A21\u578B\u540D\u79F0\u4E0E\u8BF7\u6C42\u53C2\u6570\u3002"}`,
      400,
      "upstream_rejected",
      providerMessage
    );
  }
  return new ApiError(
    `\u6A21\u578B\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528\uFF08HTTP ${status}\uFF09\u3002${providerMessage ? `\u4E0A\u6E38\u4FE1\u606F\uFF1A${providerMessage}` : ""}`,
    502,
    "upstream_error",
    providerMessage
  );
}
function authHeaders(config) {
  const apiKey = config.apiKey || "";
  if (!apiKey) {
    throw new ApiError("\u5C1A\u672A\u586B\u5199 API Key\u3002\u8BF7\u6253\u5F00\u53F3\u4E0A\u89D2\u300C\u6A21\u578B\u8BBE\u7F6E\u300D\u586B\u5199\u3002", 400, "missing_api_key");
  }
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
    Accept: "text/event-stream, application/json"
  };
}
function completionPayload(config, messages, overrides = {}) {
  return {
    model: config.model,
    messages,
    temperature: config.temperature,
    stream: overrides.stream ?? config.stream,
    ...overrides.extra
  };
}
function readCompletionContent(payload) {
  const choices = payload?.choices;
  if (!Array.isArray(choices) || !choices.length) return "";
  const first = choices[0];
  const content = first?.message?.content ?? first?.delta?.content ?? "";
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map((part) => typeof part === "string" ? part : part?.text || "").join("");
  }
  return "";
}
async function fetchCompletion(config, messages, overrides = {}) {
  const controller = new AbortController();
  let timedOut = false;
  const timeoutMs = overrides.timeoutMs || 45e3;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const headers = authHeaders(config);
  let response;
  try {
    response = await fetch(chatEndpointFor(config.baseUrl), {
      method: "POST",
      headers,
      body: JSON.stringify(completionPayload(config, messages, overrides)),
      signal: controller.signal,
      redirect: "error"
    });
  } catch (error) {
    if (error?.name === "AbortError" && timedOut) {
      throw new ApiError("\u6A21\u578B\u8BF7\u6C42\u8D85\u65F6\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u6216\u7A0D\u540E\u518D\u8BD5\u3002", 504, "timeout");
    }
    throw new ApiError(
      "\u65E0\u6CD5\u8FDE\u63A5\u6A21\u578B\u670D\u52A1\uFF0C\u8BF7\u68C0\u67E5 Base URL\u3001\u7F51\u7EDC\u8FDE\u63A5\u6216\u4EE3\u7406\u8BBE\u7F6E\u3002",
      502,
      "network_error",
      String(error?.cause?.code || error?.message || error).slice(0, 300)
    );
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw friendlyUpstreamError(response.status, text);
  }
  return response;
}
function readDelta(payload) {
  const choice = payload?.choices?.[0];
  const content = choice?.delta?.content ?? choice?.message?.content ?? "";
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map((part) => typeof part === "string" ? part : part?.text || "").join("");
  }
  return "";
}
async function streamChat(config, messages, options = {}) {
  const { onDelta = () => {
  }, signal, mockDelayMs = 12 } = options;
  if (config.baseUrl.startsWith("mock://")) {
    const text = buildMockReply(messages);
    let cursor = 0;
    while (cursor < text.length) {
      if (signal?.aborted) throw createAbortError();
      const size = 4 + Math.floor(Math.random() * 5);
      const chunk = text.slice(cursor, cursor + size);
      cursor += size;
      onDelta(chunk);
      if (mockDelayMs > 0) await sleep(mockDelayMs);
    }
    if (signal?.aborted) throw createAbortError();
    return text;
  }
  const headers = authHeaders(config);
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener("abort", onAbort, { once: true });
  }
  let response;
  try {
    response = await fetch(chatEndpointFor(config.baseUrl), {
      method: "POST",
      headers,
      body: JSON.stringify(completionPayload(config, messages, { stream: true })),
      signal: controller.signal,
      redirect: "error"
    });
  } catch (error) {
    signal?.removeEventListener("abort", onAbort);
    if (signal?.aborted) throw createAbortError();
    if (error?.name === "AbortError") throw createAbortError();
    throw new ApiError(
      "\u65E0\u6CD5\u8FDE\u63A5\u6A21\u578B\u670D\u52A1\uFF0C\u8BF7\u68C0\u67E5 Base URL\u3001\u7F51\u7EDC\u8FDE\u63A5\u6216\u4EE3\u7406\u8BBE\u7F6E\u3002",
      502,
      "network_error",
      String(error?.cause?.code || error?.message || error).slice(0, 300)
    );
  }
  if (!response.ok) {
    signal?.removeEventListener("abort", onAbort);
    const text = await response.text().catch(() => "");
    throw friendlyUpstreamError(response.status, text);
  }
  const contentType = response.headers.get("content-type") || "";
  let streamed = "";
  try {
    if (!contentType.includes("text/event-stream")) {
      const payload = await response.json().catch(() => null);
      const content = readCompletionContent(payload);
      if (content) {
        streamed = content;
        onDelta(content);
      } else {
        throw new ApiError("\u6A21\u578B\u8FD4\u56DE\u4E86\u7A7A\u5185\u5BB9\uFF0C\u8BF7\u68C0\u67E5\u6A21\u578B\u540D\u79F0\u6216\u7A0D\u540E\u518D\u8BD5\u3002", 502, "empty_completion");
      }
      return streamed;
    }
    const reader = response.body?.getReader();
    if (!reader) return "";
    const decoder = new TextDecoder();
    let buffer = "";
    let finished = false;
    const handleData = (rawData) => {
      const data = rawData.trim();
      if (!data) return;
      if (data === "[DONE]") {
        finished = true;
        return;
      }
      let payload;
      try {
        payload = JSON.parse(data);
      } catch {
        return;
      }
      if (payload.error) {
        const message = String(payload.error?.message || "\u6A21\u578B\u670D\u52A1\u8FD4\u56DE\u4E86\u9519\u8BEF\u3002").slice(0, 300);
        throw new ApiError(`\u6A21\u578B\u670D\u52A1\u51FA\u9519\uFF1A${message}`, 502, "upstream_stream_error", message);
      }
      const delta = readDelta(payload);
      if (delta) {
        streamed += delta;
        onDelta(delta);
      }
    };
    try {
      while (!finished) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let newline = buffer.indexOf("\n");
        while (newline !== -1) {
          const line = buffer.slice(0, newline).replace(/\r$/, "");
          buffer = buffer.slice(newline + 1);
          if (line.startsWith("data:")) handleData(line.slice(5));
          if (finished) break;
          newline = buffer.indexOf("\n");
        }
      }
      buffer += decoder.decode();
      const tail = buffer.trim();
      if (!finished && tail.startsWith("data:")) handleData(tail.slice(5));
    } finally {
      reader.releaseLock?.();
    }
  } catch (error) {
    if (signal?.aborted || error?.name === "AbortError") throw createAbortError();
    throw error;
  } finally {
    signal?.removeEventListener("abort", onAbort);
  }
  return streamed;
}
async function requestTitle(config, problemInput) {
  const problem = String(problemInput || "").slice(0, 6e3);
  if (!problem.trim()) {
    throw new ApiError("\u9898\u76EE\u5185\u5BB9\u4E3A\u7A7A\uFF0C\u65E0\u6CD5\u751F\u6210\u6807\u9898\u3002", 400, "empty_problem");
  }
  if (config.baseUrl.startsWith("mock://")) {
    return mockTitle(problem);
  }
  const response = await fetchCompletion(
    config,
    [
      {
        role: "system",
        content: "\u4F60\u662F\u4F1A\u8BDD\u6807\u9898\u751F\u6210\u5668\u3002\u8BF7\u6839\u636E\u7528\u6237\u63D0\u4F9B\u7684\u7B97\u6CD5\u9898\uFF0C\u751F\u6210\u4E00\u4E2A\u4E0D\u8D85\u8FC7 15 \u4E2A\u6C49\u5B57\u7684\u4E2D\u6587\u77ED\u6807\u9898\u3002\u53EA\u8F93\u51FA\u6807\u9898\u672C\u8EAB\uFF0C\u4E0D\u8981\u5F15\u53F7\u3001\u6807\u70B9\u3001\u89E3\u91CA\u6216\u4EFB\u4F55\u524D\u7F00\u3002\u7A81\u51FA\u7B97\u6CD5\u4E3B\u9898\u3002"
      },
      { role: "user", content: problem }
    ],
    { stream: false, timeoutMs: 25e3, extra: { max_tokens: 40, temperature: 0.2 } }
  );
  const payload = await response.json().catch(() => null);
  let title = readCompletionContent(payload).replace(/```[\s\S]*?```/g, " ").replace(/^(标题|题目|title)\s*[:：]\s*/i, "").replace(/["'“”‘’`]/g, "").replace(/\s+/g, "").trim();
  title = Array.from(title).slice(0, 15).join("");
  return title || mockTitle(problem);
}
async function testModel(config) {
  const startedAt = Date.now();
  if (config.baseUrl.startsWith("mock://")) {
    return {
      ok: true,
      content: "\u6F14\u793A\u6A21\u578B\u5DF2\u5C31\u7EEA\uFF0C\u65E0\u9700 API Key\u3002",
      model: DEMO_MODEL_NAME,
      latencyMs: Date.now() - startedAt
    };
  }
  const response = await fetchCompletion(
    config,
    [
      { role: "system", content: "\u4F60\u662F\u8FDE\u63A5\u6D4B\u8BD5\u52A9\u624B\u3002\u53EA\u56DE\u590D\u56DB\u4E2A\u5B57\uFF1A\u8FDE\u63A5\u6210\u529F" },
      { role: "user", content: "\u8BF7\u56DE\u590D\uFF1A\u8FDE\u63A5\u6210\u529F" }
    ],
    { stream: false, timeoutMs: 3e4, extra: { max_tokens: 16, temperature: 0 } }
  );
  const payload = await response.json().catch(() => null);
  const content = readCompletionContent(payload);
  if (!content) {
    throw new ApiError("\u8FDE\u63A5\u6210\u529F\uFF0C\u4F46\u6A21\u578B\u8FD4\u56DE\u5185\u5BB9\u4E3A\u7A7A\u3002\u8BF7\u68C0\u67E5\u6A21\u578B\u540D\u79F0\u3002", 502, "empty_completion");
  }
  return {
    ok: true,
    content: content.slice(0, 100),
    model: config.model,
    latencyMs: Date.now() - startedAt
  };
}
var REVIEW_MODES = /* @__PURE__ */ new Set(["explain", "trace", "code"]);
var REVIEW_RATINGS = /* @__PURE__ */ new Set(["again", "hard", "good", "easy"]);
var REVIEW_VERDICTS = /* @__PURE__ */ new Set(["correct", "partial", "incorrect"]);
var REVIEW_LANGUAGES = /* @__PURE__ */ new Set(["python", "javascript", "typescript", "cpp", "java", "c", "go"]);
function decodeJsonBlock(raw) {
  const text = String(raw || "").trim();
  let candidate = text;
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) candidate = fenced[1].trim();
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new ApiError("\u6A21\u578B\u8FD4\u56DE\u7684\u590D\u4E60\u5361\u683C\u5F0F\u4E0D\u6B63\u786E\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", 502, "invalid_review_json");
  }
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    throw new ApiError("\u6A21\u578B\u8FD4\u56DE\u7684\u590D\u4E60\u5361\u683C\u5F0F\u4E0D\u6B63\u786E\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", 502, "invalid_review_json");
  }
}
function stringList(raw, maxItems, maxLength) {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => String(item || "").trim()).filter(Boolean).slice(0, maxItems).map((item) => item.slice(0, maxLength));
}
function normalizeReviewCardDraft(raw) {
  if (!raw || typeof raw !== "object") return null;
  const item = raw;
  const mode = REVIEW_MODES.has(item.mode) ? item.mode : "explain";
  const prompt = String(item.prompt || "").trim().slice(0, 3e3);
  const reference = String(item.reference || "").trim().slice(0, 8e3);
  if (!prompt || !reference) return null;
  const language = REVIEW_LANGUAGES.has(String(item.language || "").toLowerCase()) ? String(item.language).toLowerCase() : void 0;
  return {
    mode,
    title: (String(item.title || "").trim() || "\u590D\u4E60\u5361").slice(0, 80),
    prompt,
    reference,
    hints: stringList(item.hints, 3, 180),
    rubric: stringList(item.rubric, 5, 180),
    snippet: String(item.snippet || "").trim().slice(0, 5e3) || void 0,
    language,
    pointName: String(item.pointName || "").trim().slice(0, 60) || void 0
  };
}
function normalizeReviewGrade(raw) {
  if (!raw || typeof raw !== "object") {
    throw new ApiError("\u6A21\u578B\u6CA1\u6709\u8FD4\u56DE\u6709\u6548\u7684\u6279\u6539\u7ED3\u679C\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", 502, "invalid_review_grade");
  }
  const verdict = REVIEW_VERDICTS.has(raw.verdict) ? raw.verdict : "partial";
  const suggestedRating = REVIEW_RATINGS.has(raw.suggestedRating) ? raw.suggestedRating : verdict === "correct" ? "good" : verdict === "partial" ? "hard" : "again";
  const numericScore = Number(raw.score);
  return {
    verdict,
    score: Number.isFinite(numericScore) ? Math.max(0, Math.min(100, Math.round(numericScore))) : 60,
    feedback: String(raw.feedback || "").trim().slice(0, 1e3) || "AI \u6CA1\u6709\u7ED9\u51FA\u5177\u4F53\u53CD\u9988\uFF0C\u8BF7\u5BF9\u7167\u53C2\u8003\u7B54\u6848\u518D\u68C0\u67E5\u4E00\u904D\u3002",
    missing: stringList(raw.missing, 5, 160),
    suggestedRating
  };
}
async function requestReviewCards(config, contextInput) {
  const context = String(contextInput || "").trim().slice(0, 18e3);
  if (!context) {
    throw new ApiError("\u5F53\u524D\u4F1A\u8BDD\u8FD8\u6CA1\u6709\u8DB3\u591F\u5185\u5BB9\u6765\u751F\u6210\u590D\u4E60\u5361\u3002", 400, "empty_review_context");
  }
  if (config.baseUrl.startsWith("mock://")) {
    return buildMockReviewCards(context);
  }
  const system = [
    "\u4F60\u662F\u7B97\u6CD5\u5B66\u4E60\u590D\u4E60\u5361\u751F\u6210\u5668\u3002\u6839\u636E\u7528\u6237\u7684\u5B66\u4E60\u8BB0\u5F55\uFF0C\u751F\u6210 1-3 \u5F20\u539F\u5B50\u5316\u3001\u53EF\u72EC\u7ACB\u4F5C\u7B54\u7684\u590D\u4E60\u5361\u3002",
    "\u53EA\u8F93\u51FA\u4E25\u683C JSON\uFF0C\u4E0D\u8981 markdown \u4EE3\u7801\u56F4\u680F\uFF0C\u4E0D\u8981\u89E3\u91CA\u3002JSON \u7ED3\u6784\uFF1A",
    '{"cards":[{"mode":"explain|trace|code","title":"\u77ED\u6807\u9898","pointName":"\u5BF9\u5E94\u77E5\u8BC6\u70B9",',
    '"prompt":"\u53EA\u5448\u73B0\u95EE\u9898\uFF0C\u4E0D\u80FD\u5305\u542B\u7B54\u6848","reference":"\u6807\u51C6\u7B54\u6848/\u53C2\u8003\u4EE3\u7801/\u53C2\u8003\u63A8\u6F14",',
    '"hints":["2-3 \u6761\u9012\u8FDB\u63D0\u793A"],"rubric":["2-4 \u6761\u8BC4\u5206\u8981\u70B9"],',
    '"snippet":"\u4EC5 trace \u6A21\u5F0F\u9700\u8981\uFF1A\u8981\u63A8\u6F14\u7684\u77ED\u4EE3\u7801","language":"\u4EC5 code \u6A21\u5F0F\u9700\u8981\uFF1Apython/javascript/typescript/cpp/java/c/go"}]}',
    "\u8981\u6C42\uFF1A",
    "1. explain \u5361\u8981\u6C42\u7528\u6237\u590D\u8FF0\u6982\u5FF5\u3001\u5173\u952E\u6761\u4EF6\u6216\u539F\u56E0\uFF1B",
    "2. trace \u5361\u7ED9\u51FA\u4E00\u6BB5 5-15 \u884C\u4EE3\u7801\uFF0C\u8981\u6C42\u7528\u6237\u9010\u8F6E\u63A8\u6F14\u53D8\u91CF\uFF1B",
    "3. code \u5361\u8981\u6C42\u7528\u6237\u4E0D\u770B\u7B54\u6848\u91CD\u5199\u6838\u5FC3\u4EE3\u7801\uFF1Bprompt \u4E0D\u80FD\u51FA\u73B0\u5B8C\u6574\u89E3\u6CD5\u3002",
    "4. \u5185\u5BB9\u5FC5\u987B\u6765\u81EA\u5B66\u4E60\u8BB0\u5F55\uFF0C\u4E0D\u8981\u51ED\u7A7A\u6269\u5C55\uFF1B\u82E5\u6750\u6599\u4E0D\u8DB3\uFF0C\u5C11\u751F\u6210\u51E0\u5F20\u3002",
    "5. \u6240\u6709\u6587\u672C\u4F7F\u7528\u4E2D\u6587\uFF1Breference \u53EF\u4EE5\u5305\u542B\u4EE3\u7801\u3002"
  ].join("\n");
  const user = `\u4EE5\u4E0B\u662F\u5B66\u4E60\u8BB0\u5F55\uFF1A

${context}

\u8BF7\u751F\u6210\u590D\u4E60\u5361\u3002`;
  const response = await fetchCompletion(
    config,
    [
      { role: "system", content: system },
      { role: "user", content: user }
    ],
    { stream: false, timeoutMs: 6e4, extra: { max_tokens: 2200, temperature: 0.35 } }
  );
  const payload = await response.json().catch(() => null);
  const content = readCompletionContent(payload);
  if (!content.trim()) {
    throw new ApiError("\u6A21\u578B\u6CA1\u6709\u8FD4\u56DE\u590D\u4E60\u5361\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", 502, "empty_review_cards");
  }
  const parsed = decodeJsonBlock(content);
  const rawCards = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.cards) ? parsed.cards : [];
  const cards = rawCards.map(normalizeReviewCardDraft).filter(Boolean).slice(0, 3);
  if (!cards.length) {
    throw new ApiError("\u6A21\u578B\u6CA1\u6709\u751F\u6210\u53EF\u7528\u7684\u590D\u4E60\u5361\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", 502, "invalid_review_cards");
  }
  return cards;
}
async function reviewGrade(config, card, answerInput) {
  const answer = String(answerInput || "").trim().slice(0, 12e3);
  if (!card || !REVIEW_MODES.has(card.mode)) {
    throw new ApiError("\u590D\u4E60\u5361\u5185\u5BB9\u4E0D\u6B63\u786E\uFF0C\u65E0\u6CD5\u6279\u6539\u3002", 400, "invalid_review_card");
  }
  if (!answer) {
    throw new ApiError("\u5148\u5199\u4E0B\u4F60\u7684\u7B54\u6848\uFF0C\u518D\u4EA4\u7ED9 AI \u6279\u6539\u3002", 400, "empty_review_answer");
  }
  if (config.baseUrl.startsWith("mock://")) {
    return gradeMockReview(card, answer);
  }
  const system = [
    "\u4F60\u662F\u4E25\u683C\u4F46\u514B\u5236\u7684\u7B97\u6CD5\u590D\u4E60\u5361\u6279\u6539\u5668\u3002\u6839\u636E\u5361\u7247\u95EE\u9898\u548C\u53C2\u8003\u7B54\u6848\uFF0C\u8BC4\u4EF7\u7528\u6237\u7B54\u6848\u3002",
    "\u7279\u522B\u8981\u6C42\uFF1A\u4EE3\u7801\u9898\u53EA\u505A\u903B\u8F91\u5BA1\u67E5\uFF0C\u4E0D\u8FD0\u884C\u4EE3\u7801\u3001\u4E0D\u4F9D\u8D56\u7F16\u8BD1\u5668\u6216\u6D4B\u8BD5\u7ED3\u679C\uFF0C\u4E5F\u4E0D\u80FD\u58F0\u79F0\u201C\u7F16\u8BD1\u901A\u8FC7/\u6D4B\u8BD5\u901A\u8FC7\u201D\u3002",
    "\u4E0D\u8981\u76F4\u63A5\u8D34\u51FA\u5B8C\u6574\u6B63\u786E\u7B54\u6848\uFF1B\u5148\u6307\u51FA\u7528\u6237\u505A\u5BF9\u4E86\u4EC0\u4E48\uFF0C\u518D\u6307\u51FA\u7F3A\u5931\u6216\u9519\u8BEF\uFF0C\u6700\u540E\u7ED9\u4E00\u4E2A\u4E0B\u4E00\u6B65\u63D0\u793A\u3002",
    "\u53EA\u8F93\u51FA\u4E25\u683C JSON\uFF0C\u4E0D\u8981 markdown \u4EE3\u7801\u56F4\u680F\u3002\u7ED3\u6784\uFF1A",
    '{"verdict":"correct|partial|incorrect","score":0-100,"feedback":"2-4 \u53E5\u5177\u4F53\u53CD\u9988",',
    '"missing":["\u6700\u591A 4 \u6761\u672A\u8986\u76D6\u8981\u70B9"],"suggestedRating":"again|hard|good|easy"}',
    "\u8BC4\u5206\u6807\u51C6\uFF1A\u601D\u8DEF\u6B63\u786E\u4E14\u8FB9\u754C\u5B8C\u6574\u4E3A correct\uFF1B\u601D\u8DEF\u63A5\u8FD1\u4F46\u7F3A\u5173\u952E\u6761\u4EF6\u4E3A partial\uFF1B\u6838\u5FC3\u9519\u8BEF\u4E3A incorrect\u3002",
    "suggestedRating\uFF1Aincorrect=again\uFF0Cpartial=hard\uFF0Ccorrect=good\uFF0C\u7B54\u5F97\u5B8C\u6574\u4E14\u80FD\u4E3E\u53CD\u4F8B= easy\u3002"
  ].join("\n");
  const cardForPrompt = {
    mode: card.mode,
    title: String(card.title || "").slice(0, 120),
    prompt: String(card.prompt || "").slice(0, 3e3),
    reference: String(card.reference || "").slice(0, 8e3),
    rubric: Array.isArray(card.rubric) ? card.rubric.slice(0, 5) : []
  };
  const user = [
    "\u3010\u590D\u4E60\u5361\u3011",
    JSON.stringify(cardForPrompt, null, 2),
    "",
    "\u3010\u7528\u6237\u7B54\u6848\u3011",
    answer,
    "",
    "\u8BF7\u53EA\u8FD4\u56DE\u6279\u6539 JSON\u3002"
  ].join("\n");
  const response = await fetchCompletion(
    config,
    [
      { role: "system", content: system },
      { role: "user", content: user }
    ],
    { stream: false, timeoutMs: 45e3, extra: { max_tokens: 900, temperature: 0.2 } }
  );
  const payload = await response.json().catch(() => null);
  const content = readCompletionContent(payload);
  if (!content.trim()) {
    throw new ApiError("\u6A21\u578B\u6CA1\u6709\u8FD4\u56DE\u6279\u6539\u7ED3\u679C\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", 502, "empty_review_grade");
  }
  const parsed = decodeJsonBlock(content);
  return normalizeReviewGrade(parsed);
}

// extension/src/host.mjs
var SECRET_MASK = "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022";
var SECRET_PREFIX = "shijie.apiKey.";
var STATE_FILE = "state.json";
var PROFILE_FILE = "profile.json";
var LEVELS = /* @__PURE__ */ new Set(["beginner", "intermediate", "advanced"]);
var DEPTHS = /* @__PURE__ */ new Set(["brief", "standard", "deep"]);
function normalizeProfile(raw) {
  if (!raw || typeof raw !== "object") return null;
  return {
    level: LEVELS.has(raw.level) ? raw.level : "intermediate",
    depth: DEPTHS.has(raw.depth) ? raw.depth : "standard"
  };
}
function statePathFor(stateDir) {
  return import_node_path.default.join(stateDir, STATE_FILE);
}
function profilePathFor(stateDir) {
  return import_node_path.default.join(stateDir, PROFILE_FILE);
}
async function readJson(filePath) {
  try {
    const raw = await import_promises.default.readFile(filePath, "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
async function writeJson(filePath, value) {
  await import_promises.default.mkdir(import_node_path.default.dirname(filePath), { recursive: true });
  await import_promises.default.writeFile(filePath, JSON.stringify(value, null, 2), "utf8");
}
function createHost({ stateDir, secrets, post, getTheme: getTheme2 }) {
  const stateFile = statePathFor(stateDir);
  const profileFile = profilePathFor(stateDir);
  const streams = /* @__PURE__ */ new Map();
  let knownConfigIds = /* @__PURE__ */ new Set();
  let opChain = Promise.resolve();
  const enqueue = (task) => {
    const run = opChain.then(task, task);
    opChain = run.catch(() => {
    });
    return run;
  };
  async function resolveConfig(rawConfig) {
    const config = normalizeConfig(rawConfig || {});
    if (config.baseUrl.startsWith("mock://")) return config;
    if (!config.apiKey || config.apiKey === SECRET_MASK) {
      const id = config.id || String(rawConfig?.id || "");
      config.apiKey = id ? await secrets.get(SECRET_PREFIX + id).catch(() => void 0) || "" : "";
    }
    return config;
  }
  async function getBootPayload() {
    let state = await readJson(stateFile);
    let data = null;
    if (state && typeof state === "object") {
      const rawConfigs = Array.isArray(state.configs) ? state.configs : [];
      const maskedConfigs = [];
      const keylessConfigs = [];
      const ids = /* @__PURE__ */ new Set();
      let migrated = false;
      for (const raw of rawConfigs) {
        if (!raw || typeof raw !== "object") continue;
        const id = String(raw.id || "");
        if (!id) continue;
        ids.add(id);
        let hasSecret = false;
        const legacyKey = typeof raw.apiKey === "string" ? raw.apiKey.trim() : "";
        if (legacyKey && legacyKey !== SECRET_MASK) {
          await secrets.store(SECRET_PREFIX + id, legacyKey).catch(() => {
          });
          migrated = true;
          hasSecret = true;
        } else if (legacyKey === SECRET_MASK) {
          migrated = true;
          hasSecret = Boolean(await secrets.get(SECRET_PREFIX + id).catch(() => void 0));
        } else {
          hasSecret = Boolean(await secrets.get(SECRET_PREFIX + id).catch(() => void 0));
        }
        const keyless = { ...raw, apiKey: "" };
        keylessConfigs.push(keyless);
        maskedConfigs.push({ ...raw, apiKey: hasSecret ? SECRET_MASK : "" });
      }
      knownConfigIds = ids;
      if (migrated) {
        await writeJson(stateFile, { ...state, configs: keylessConfigs }).catch(() => {
        });
      }
      data = {
        version: 1,
        sessions: Array.isArray(state.sessions) ? state.sessions : [],
        configs: maskedConfigs,
        activeConfigId: state.activeConfigId ?? null,
        reviewCards: Array.isArray(state.reviewCards) ? state.reviewCards : []
      };
    }
    const rawProfile = await readJson(profileFile);
    return {
      data,
      profile: normalizeProfile(rawProfile),
      theme: getTheme2?.() || "light"
    };
  }
  async function handlePersistData(data) {
    if (!data || typeof data !== "object") return;
    const previous = await readJson(stateFile);
    const previousIds = new Set(
      Array.isArray(previous?.configs) ? previous.configs.map((config) => String(config?.id || "")).filter(Boolean) : []
    );
    const nextIds = /* @__PURE__ */ new Set();
    const keylessConfigs = [];
    for (const raw of Array.isArray(data.configs) ? data.configs : []) {
      if (!raw || typeof raw !== "object") continue;
      const id = String(raw.id || "");
      if (!id) continue;
      nextIds.add(id);
      const typedKey = typeof raw.apiKey === "string" ? raw.apiKey.trim() : "";
      if (typedKey && typedKey !== SECRET_MASK) {
        await secrets.store(SECRET_PREFIX + id, typedKey).catch(() => {
        });
      }
      keylessConfigs.push({ ...raw, apiKey: "" });
    }
    for (const id of previousIds) {
      if (!nextIds.has(id)) await secrets.delete(SECRET_PREFIX + id).catch(() => {
      });
    }
    knownConfigIds = nextIds;
    const sessions = Array.isArray(data.sessions) ? data.sessions : [];
    const reviewCards = Array.isArray(data.reviewCards) ? data.reviewCards : [];
    const activeConfigId = data.activeConfigId ?? null;
    const stripKeys = (configs) => (Array.isArray(configs) ? configs : []).map((config) => {
      if (!config || typeof config !== "object") return config;
      const { apiKey: _apiKey, ...rest } = config;
      return rest;
    });
    const contentChanged = Boolean(previous) && (JSON.stringify(previous.sessions ?? []) !== JSON.stringify(sessions) || JSON.stringify(previous.reviewCards ?? []) !== JSON.stringify(reviewCards) || (previous.activeConfigId ?? null) !== activeConfigId || JSON.stringify(stripKeys(previous.configs)) !== JSON.stringify(stripKeys(keylessConfigs)));
    const updatedAt = !previous ? 0 : contentChanged ? Date.now() : Number(previous.updatedAt) || 0;
    await writeJson(stateFile, {
      version: 1,
      sessions,
      configs: keylessConfigs,
      activeConfigId,
      reviewCards,
      updatedAt
    });
  }
  async function handlePersistProfile(profile) {
    const normalized = normalizeProfile(profile) || { level: "intermediate", depth: "standard" };
    const previous = await readJson(profileFile);
    const previousProfile = normalizeProfile(previous);
    const changed = Boolean(previousProfile) && (previousProfile.level !== normalized.level || previousProfile.depth !== normalized.depth);
    const updatedAt = !previous ? 0 : changed ? Date.now() : Number(previous?.updatedAt) || 0;
    return writeJson(profileFile, { ...normalized, updatedAt });
  }
  async function getSyncSnapshot() {
    const state = await readJson(stateFile);
    const rawProfile = await readJson(profileFile);
    const stateUpdatedAt = Number(state?.updatedAt) || 0;
    const profileUpdatedAt = Number(rawProfile?.updatedAt) || 0;
    return {
      version: 1,
      updatedAt: Math.max(stateUpdatedAt, profileUpdatedAt),
      sessions: Array.isArray(state?.sessions) ? state.sessions : [],
      reviewCards: Array.isArray(state?.reviewCards) ? state.reviewCards : [],
      profile: normalizeProfile(rawProfile)
    };
  }
  function applySyncSnapshot(snapshot) {
    return enqueue(async () => {
      if (!snapshot || typeof snapshot !== "object") return { ok: false };
      const previous = await readJson(stateFile);
      const previousConfigs = Array.isArray(previous?.configs) ? previous.configs : [];
      const sessions = Array.isArray(snapshot.sessions) ? snapshot.sessions : [];
      const reviewCards = Array.isArray(snapshot.reviewCards) ? snapshot.reviewCards : [];
      const previousProfile = normalizeProfile(await readJson(profileFile));
      const nextProfile = normalizeProfile(snapshot.profile) || previousProfile;
      const now = Date.now();
      await writeJson(stateFile, {
        version: 1,
        sessions,
        configs: previousConfigs,
        activeConfigId: previous?.activeConfigId ?? previousConfigs[0]?.id ?? null,
        reviewCards,
        updatedAt: now
      });
      if (nextProfile) await writeJson(profileFile, { ...nextProfile, updatedAt: now });
      post({
        type: "sync-apply",
        sessions,
        reviewCards,
        ...nextProfile ? { profile: nextProfile } : {},
        updatedAt: now
      });
      return { ok: true, updatedAt: now };
    });
  }
  function postRpcResult(id, result) {
    post({ type: "rpc-result", id, result });
  }
  function postRpcError(id, error) {
    post({ type: "rpc-error", id, error: serializeError(error) });
  }
  async function handleRpc(id, method, params) {
    try {
      let result;
      switch (method) {
        case "title": {
          const config = await resolveConfig(params?.config);
          result = { title: await requestTitle(config, params?.problem) };
          break;
        }
        case "testModel": {
          const config = await resolveConfig(params?.config);
          result = await testModel(config);
          break;
        }
        case "reviewCards": {
          const config = await resolveConfig(params?.config);
          result = { cards: await requestReviewCards(config, params?.context) };
          break;
        }
        case "reviewGrade": {
          const config = await resolveConfig(params?.config);
          result = { grade: await reviewGrade(config, params?.card, params?.answer) };
          break;
        }
        default:
          throw new ApiError(`\u672A\u77E5\u8BF7\u6C42\uFF1A${String(method)}`, 400, "unknown_method");
      }
      postRpcResult(id, result);
    } catch (error) {
      postRpcError(id, error);
    }
  }
  function beginStream(id, rawConfig, rawMessages) {
    const controller = new AbortController();
    streams.set(id, controller);
    (async () => {
      try {
        const config = await resolveConfig(rawConfig);
        const messages = normalizeMessages(rawMessages);
        await streamChat(config, messages, {
          signal: controller.signal,
          onDelta: (delta) => post({ type: "stream-delta", id, delta })
        });
        if (!controller.signal.aborted) post({ type: "stream-done", id });
      } catch (error) {
        if (controller.signal.aborted || error?.name === "AbortError") return;
        post({ type: "stream-error", id, error: serializeError(error) });
      } finally {
        if (streams.get(id) === controller) streams.delete(id);
      }
    })();
  }
  async function handleMessage(message) {
    if (!message || typeof message !== "object") return;
    switch (message.type) {
      case "ready":
        return;
      case "persist-data":
        return enqueue(() => handlePersistData(message.data));
      case "persist-profile":
        return enqueue(() => handlePersistProfile(message.profile));
      case "rpc":
        return handleRpc(message.id, message.method, message.params);
      case "stream-start":
        beginStream(String(message.id ?? ""), message.config, message.messages);
        return;
      case "stream-cancel": {
        const controller = streams.get(String(message.id ?? ""));
        controller?.abort();
        return;
      }
      default:
        return;
    }
  }
  function dispose() {
    for (const controller of streams.values()) controller.abort();
    streams.clear();
  }
  return {
    handleMessage,
    getBootPayload,
    getSyncSnapshot,
    applySyncSnapshot,
    dispose
  };
}

// extension/src/extension.mjs
var panel = null;
var host = null;
var panelCreating = null;
var webviewReady = false;
var pendingContexts = [];
function getTheme() {
  const kind = vscode.window.activeColorTheme?.kind;
  return kind === vscode.ColorThemeKind.Dark || kind === vscode.ColorThemeKind.HighContrast ? "dark" : "light";
}
function renderHtml(template, mediaRoot, webview, boot) {
  const nonce = import_node_crypto.default.randomBytes(16).toString("base64");
  const mediaUri = vscode.Uri.joinPath(mediaRoot);
  let html = template.replace(/(src|href)="(\.?\/?[^":]+)"/g, (match, attr, target) => {
    if (/^(https?:|data:|blob:|#)/i.test(target)) return match;
    const relative = target.replace(/^\.\//, "").replace(/^\//, "");
    if (!relative) return match;
    const uri = webview.asWebviewUri(vscode.Uri.joinPath(mediaUri, ...relative.split("/")));
    return `${attr}="${uri}"`;
  });
  html = html.replace(/<script>/g, `<script nonce="${nonce}">`);
  const bootJson = JSON.stringify(boot).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
  const csp = [
    "default-src 'none'",
    `img-src ${webview.cspSource} data: blob: https:`,
    `style-src ${webview.cspSource} 'unsafe-inline'`,
    `script-src ${webview.cspSource} 'nonce-${nonce}'`,
    `font-src ${webview.cspSource} data:`,
    "connect-src 'none'",
    "media-src 'none'",
    "base-uri 'none'",
    "form-action 'none'"
  ].join("; ");
  const headExtras = [
    `<meta http-equiv="Content-Security-Policy" content="${csp}" />`,
    `<script id="shijie-ide-boot" type="application/json" nonce="${nonce}">${bootJson}</script>`
  ].join("\n    ");
  html = html.replace("</head>", `    ${headExtras}
  </head>`);
  return html;
}
function postToWebview(message) {
  if (!panel) return;
  Promise.resolve(panel.webview.postMessage(message)).catch(() => {
  });
}
function pushContext(payload) {
  const message = { type: "context", ...payload };
  if (panel && webviewReady) {
    postToWebview(message);
  } else {
    pendingContexts.push(message);
  }
}
function flushPending() {
  if (!panel || !webviewReady || !pendingContexts.length) return;
  const latest = pendingContexts[pendingContexts.length - 1];
  pendingContexts = [];
  postToWebview(latest);
}
async function ensurePanel(context) {
  if (panel) {
    panel.reveal(vscode.ViewColumn.Beside, false);
    return panel;
  }
  if (panelCreating) return panelCreating;
  panelCreating = (async () => {
    const mediaRoot = vscode.Uri.joinPath(context.extensionUri, "media");
    const webviewRoot = vscode.Uri.joinPath(mediaRoot, "webview");
    const indexFile = import_node_path2.default.join(webviewRoot.fsPath, "index.html");
    let template;
    try {
      template = await import_promises2.default.readFile(indexFile, "utf8");
    } catch {
      vscode.window.showErrorMessage(
        "\u62FE\u9636\u6269\u5C55\u754C\u9762\u5C1A\u672A\u6784\u5EFA\u3002\u8BF7\u5728 algo-tutor \u76EE\u5F55\u8FD0\u884C npm run build:extension \u540E\u91CD\u8BD5\u3002"
      );
      return null;
    }
    const created = vscode.window.createWebviewPanel(
      "shijie.tutor",
      "\u62FE\u9636",
      { viewColumn: vscode.ViewColumn.Beside, preserveFocus: false },
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [mediaRoot]
      }
    );
    panel = created;
    webviewReady = false;
    pendingContexts = [];
    const hostInstance = createHost({
      stateDir: context.globalStorageUri.fsPath,
      secrets: context.secrets,
      post: postToWebview,
      getTheme
    });
    host = hostInstance;
    created.webview.onDidReceiveMessage((message) => {
      if (message?.type === "ready") {
        webviewReady = true;
        flushPending();
      }
      hostInstance.handleMessage(message).catch((error) => {
        console.error("[shijie] host message failed", error);
      });
    });
    created.onDidDispose(() => {
      hostInstance.dispose();
      if (host === hostInstance) {
        host = null;
        panel = null;
        webviewReady = false;
        pendingContexts = [];
      }
    });
    try {
      const boot = await hostInstance.getBootPayload();
      created.webview.html = renderHtml(template, webviewRoot, created.webview, boot);
    } catch (error) {
      console.error("[shijie] panel boot failed", error);
      created.dispose();
      throw error;
    }
    return created;
  })();
  try {
    return await panelCreating;
  } finally {
    panelCreating = null;
  }
}
function readSelectionContext() {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    vscode.window.showWarningMessage("\u8BF7\u5148\u6253\u5F00\u4E00\u4E2A\u4EE3\u7801\u6587\u4EF6\u5E76\u9009\u4E2D\u4E00\u6BB5\u4EE3\u7801\u3002");
    return null;
  }
  const selection = editor.selection;
  if (selection.isEmpty) {
    vscode.window.showWarningMessage("\u8BF7\u5148\u5728\u7F16\u8F91\u5668\u4E2D\u9009\u4E2D\u4E00\u6BB5\u4EE3\u7801\u3002");
    return null;
  }
  const raw = editor.document.getText(selection);
  if (!raw.trim()) {
    vscode.window.showWarningMessage("\u9009\u4E2D\u7684\u5185\u5BB9\u4E3A\u7A7A\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9\u4E00\u6BB5\u4EE3\u7801\u3002");
    return null;
  }
  const code = raw.length > 3e4 ? `${raw.slice(0, 3e4)}
\u2026\uFF08\u5DF2\u622A\u65AD\uFF09` : raw;
  let fileName = "";
  try {
    fileName = vscode.workspace.asRelativePath(editor.document.uri, false) || import_node_path2.default.basename(editor.document.fileName);
  } catch {
    fileName = import_node_path2.default.basename(editor.document.fileName || "selection");
  }
  const startLine = selection.start.line + 1;
  const endLine = selection.end.character === 0 && selection.end.line > selection.start.line ? selection.end.line : selection.end.line + 1;
  return {
    fileName: fileName || "selection",
    language: editor.document.languageId || "plaintext",
    code,
    startLine,
    endLine,
    importedAt: Date.now()
  };
}
async function askSelection(context, mode, prompt) {
  const selection = readSelectionContext();
  if (!selection) return;
  const created = await ensurePanel(context);
  if (!created) return;
  created.reveal(vscode.ViewColumn.Beside, false);
  pushContext({ context: selection, mode, prompt, token: Date.now() });
}
function activate(context) {
  const disposables = [
    vscode.commands.registerCommand("shijie.openTutor", () => {
      ensurePanel(context).catch((error) => {
        console.error("[shijie] openTutor failed", error);
        vscode.window.showErrorMessage("\u6253\u5F00\u62FE\u9636\u9762\u677F\u5931\u8D25\uFF0C\u8BF7\u67E5\u770B\u6269\u5C55\u5BBF\u4E3B\u65E5\u5FD7\u3002");
      });
    }),
    vscode.commands.registerCommand("shijie.explainSelection", () => {
      askSelection(context, "quick", "\u89E3\u91CA\u8FD9\u6BB5\u4EE3\u7801\u3002").catch((error) => {
        console.error("[shijie] explainSelection failed", error);
        vscode.window.showErrorMessage("\u53D1\u9001\u9009\u4E2D\u4EE3\u7801\u5931\u8D25\uFF0C\u8BF7\u67E5\u770B\u6269\u5C55\u5BBF\u4E3B\u65E5\u5FD7\u3002");
      });
    }),
    vscode.commands.registerCommand("shijie.diagnoseSelection", () => {
      askSelection(context, "diagnose", "\u68C0\u67E5\u8FD9\u6BB5\u4EE3\u7801\u54EA\u91CC\u6709\u95EE\u9898\u3002").catch((error) => {
        console.error("[shijie] diagnoseSelection failed", error);
        vscode.window.showErrorMessage("\u53D1\u9001\u9009\u4E2D\u4EE3\u7801\u5931\u8D25\uFF0C\u8BF7\u67E5\u770B\u6269\u5C55\u5BBF\u4E3B\u65E5\u5FD7\u3002");
      });
    }),
    vscode.commands.registerCommand("shijie.reviewSelection", () => {
      askSelection(context, "review", "\u590D\u76D8\u8FD9\u6BB5\u4EE3\u7801\uFF1A\u5206\u6790\u601D\u8DEF\u3001\u6307\u51FA\u95EE\u9898\uFF0C\u5E76\u7ED9\u51FA\u4F18\u5316\u540E\u7684\u4EE3\u7801\u3002").catch(
        (error) => {
          console.error("[shijie] reviewSelection failed", error);
          vscode.window.showErrorMessage("\u53D1\u9001\u9009\u4E2D\u4EE3\u7801\u5931\u8D25\uFF0C\u8BF7\u67E5\u770B\u6269\u5C55\u5BBF\u4E3B\u65E5\u5FD7\u3002");
        }
      );
    })
  ];
  context.subscriptions.push(...disposables);
}
function deactivate() {
  host?.dispose();
  host = null;
  panel?.dispose();
  panel = null;
  webviewReady = false;
  pendingContexts = [];
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  activate,
  deactivate
});
