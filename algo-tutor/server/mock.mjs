/**
 * server/mock.mjs
 * ---------------------------------------------------------------------------
 * 「演示模型」的本地剧本。
 *
 * 它只做一件事：在不填写任何 API Key 的情况下，让整个产品流程可以完整体验：
 *   题目 → title 块 → knowledge 块 → 选择掌握程度 → 讲解 → 引导 → 贴代码 → 完成 → 笔记
 *
 * 它刻意复用与真实模型完全相同的协议（title / knowledge / knowledge-result），
 * 因此前端不需要为演示模式写任何特殊分支。
 * ---------------------------------------------------------------------------
 */

const FENCE = '```';

export const DEMO_MODEL_NAME = '演示助教';

function clip(text, max = 15) {
  const chars = Array.from(text);
  return chars.length > max ? `${chars.slice(0, max).join('')}` : text;
}

function cleanText(text) {
  return String(text || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*_`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function mockTitle(problem) {
  const text = cleanText(problem);
  const raw = String(problem || '');
  const rules = [
    [/日期|闰年|一年中|一年中的第/, '日期转年内第几天'],
    [/请检查这段.*代码|代码纠错/, '代码纠错'],
    [/两数之和|two.?sum|目标值\s*target|target\s*.*(两个|下标)/i, '两数之和'],
    [/三数|中间值/, '三数取中间值'],
    [/反转链表|链表反转/, '反转链表'],
    [/括号|parenthes/i, '有效括号判断'],
    [/最长.*子串|substring/i, '最长无重复子串'],
    [/二分|旋转数组|binary/i, '旋转数组二分查找'],
    [/爬楼梯|台阶/, '爬楼梯方案数'],
    [/合并.*区间|interval/i, '合并区间'],
    [/回文|palindrom/i, '回文串判断'],
  ];
  for (const [pattern, title] of rules) {
    // 题目正文里常带 ``` 代码块；cleanText 会去掉围栏内的代码，标题匹配时也看一眼原文，
    // 这样「请帮我看看这段代码」+ two_sum 代码块也能得到「两数之和」。
    if (pattern.test(text) || pattern.test(raw)) return title;
  }
  const fallback = text.slice(0, 15);
  return fallback || '新的算法练习';
}

function pickPoints(problem) {
  const text = cleanText(problem);
  if (/日期|闰年|一年中|一年中的第/.test(text)) {
    return [
      { id: 1, name: '闰年判断规则', role: '决定二月是 28 天还是 29 天，影响后续累计', check: '能独立写出闰年判断的完整条件吗？' },
      { id: 2, name: '月份天数累计', role: '把整月天数先相加，再补上当月的日号', check: '能说清月份天数怎么累计吗？' },
      { id: 3, name: '边界与输入处理', role: '处理一月、十二月下标和非法日期', check: '能自己列出日期题的边界吗？' },
    ];
  }
  if (/链表/.test(text)) {
    return [
      { id: 1, name: '链表节点与指针', role: '确定 next 指针的起点和终止条件', check: '能说清指针从哪开始、何时停吗？' },
      { id: 2, name: '指针修改顺序', role: '先保存后继再改指针，防止链表断裂', check: '能独立写出指针修改顺序吗？' },
      { id: 3, name: '空链表与单节点边界', role: '处理空链表、单节点和尾节点的指针', check: '能处理空链表和单节点吗？' },
    ];
  }
  if (/两数之和|two.?sum|目标值\s*target/i.test(text)) {
    return [
      { id: 1, name: '哈希表查找', role: '把已遍历元素的查找从 O(n) 降到 O(1)', check: '能说清哈希表在这里省掉了哪层循环吗？' },
      { id: 2, name: '一边遍历一边建表', role: '每个元素只扫一次，查完就写入 seen', check: '能独立写出一边遍历一边建表吗？' },
      { id: 3, name: '重复元素与索引边界', role: '避免同一个元素被用两次并保留下标', check: '能避免同一元素被用两次吗？' },
    ];
  }
  if (/括号|parenthes/i.test(text)) {
    return [
      { id: 1, name: '栈的先进后出', role: '用后进先出匹配最近的未闭合左括号', check: '能说清为什么这题用栈吗？' },
      { id: 2, name: '左右括号配对规则', role: '决定遇到右括号时应该弹出哪一个左括号', check: '能独立写出左右括号配对吗？' },
      { id: 3, name: '空串与奇偶长度边界', role: '处理空串、提前出现的右括号和长度奇偶', check: '能处理空串和提前出现的右括号吗？' },
    ];
  }
  return [
    { id: 1, name: '题意拆解与不变量', role: '固定输入输出与过程中始终成立的条件', check: '能独立说出这题要维护的不变量吗？' },
    { id: 2, name: '数据结构选择', role: '让每一步操作都落在可接受的复杂度内', check: '能说清为什么选这个数据结构吗？' },
    { id: 3, name: '边界条件与复杂度', role: '避免漏掉空输入、单元素和极端数据', check: '能列出这题的边界和复杂度吗？' },
  ];
}

function contentToText(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .map((part) => {
      if (part?.type === 'text') return String(part.text || '');
      if (part?.type === 'image_url') return '[用户上传了图片]';
      return '';
    })
    .filter(Boolean)
    .join('\n');
}

function contentHasImage(content) {
  return (
    Array.isArray(content) &&
    content.some((part) => part?.type === 'image_url')
  );
}

function extractLatestUser(messages) {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i]?.role === 'user') return contentToText(messages[i].content);
  }
  return '';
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
      // 忽略不完整的历史块。
    }
  }
  return [];
}

const MASTERY_LABEL = {
  high: '高',
  medium: '中',
  low: '低',
  none: '不会',
};

function masterySentence(results) {
  if (!results?.length) return '先按你的节奏来。';
  const labels = results.map((r) => MASTERY_LABEL[r.mastery] || '未选择');
  return `收到，${labels.join(' / ')}，我记下了。`;
}

function explainPoint(name) {
  if (name.includes('闰年')) {
    return [
      '### 先讲「闰年判断」',
      '',
      '**它解决什么问题？** 二月有时 28 天、有时 29 天，所以「这一年到底怎么算」必须先有一个确定的规则。',
      '',
      '**规则可以写成一句人话：** 能被 4 整除，但不能被 100 整除的是闰年；例外是能被 400 整除的，仍然是闰年。',
      '',
      '```text',
      'leap = (year % 4 == 0 and year % 100 != 0) or (year % 400 == 0)',
      '```',
      '',
      '**最小例子：** 2024 是闰年；1900 不是；2000 是。',
      '',
      '**常见误区：** 只写 `year % 4 == 0`。这样 1900 会被误判为闰年，测试里很容易漏掉。',
      '',
      '先别急着写完整代码。你能用一句话说明：为什么 1900 和 2000 的结论不同吗？',
    ].join('\n');
  }
  if (name.includes('月份') || name.includes('天数')) {
    return [
      '### 先讲「月份天数累计」',
      '',
      '**核心动作：** 如果要求第 n 天，可以把「之前所有完整月份的天数」先加起来，再加上当月的日号。',
      '',
      '**最小例子：** 3 月 5 日 = 1 月天数 + 2 月天数 + 5。2 月天数由闰年决定，所以闰年判断是这一步的前置条件。',
      '',
      '**常见误区：** 用 12 个 `if` 硬编码，或者下标从 0 开始却把月份当成了 1 开始。',
      '',
      '如果已经知道每个月的天数，你会选择数组、前缀和，还是循环累加？各自的好处是什么？',
    ].join('\n');
  }
  if (name.includes('指针')) {
    return [
      '### 先讲「指针修改顺序」',
      '',
      '**为什么顺序重要？** 修改 `next` 之前，如果先把 `cur = cur.next`，原来的下一个节点就找不到了，链表会断。',
      '',
      '**一个安全的记忆法：** 先用临时变量记住下一个节点，再改指向，最后整体向前移动。',
      '',
      '**常见误区：** 三个指针的赋值顺序写反，或者循环结束后返回了 `head` 而不是新的头节点。',
      '',
      '你能先画一条 `1 → 2 → 3 → null` 的链表，然后口述第一步要改哪条箭头吗？',
    ].join('\n');
  }
  if (name.includes('哈希')) {
    return [
      '### 先讲「一边遍历一边建表」',
      '',
      '**它解决什么问题？** 把「找另一个数」从遍历变成 O(1) 的查表，整体复杂度从 O(n²) 降到 O(n)。',
      '',
      '**关键顺序：** 先查 `target - current` 是否出现过，再把当前值放进表里。反过来会把同一个元素用两次。',
      '',
      '**常见误区：** 忘记存下标；或者先全部建表，结果遇到重复元素时覆盖了错误的位置。',
      '',
      '如果数组是 `[3, 3]`、目标是 `6`，你的表里应该保留哪一个下标？为什么？',
    ].join('\n');
  }
  if (name.includes('栈') || name.includes('括号')) {
    return [
      '### 先讲「栈与括号配对」',
      '',
      '**为什么需要栈？** 左括号是「先来的要等后来的」，也就是后进先出；这正好是栈的性质。',
      '',
      '**最小例子：** `([])` 中，遇到 `]` 时最近一个未匹配的左括号必须是 `[`。',
      '',
      '**常见误区：** 只检查数量相等，不检查嵌套顺序；或者最后忘了判断栈是否为空。',
      '',
      '对于字符串 `([)]`，你能指出是哪一步配对失败吗？',
    ].join('\n');
  }
  return [
    `### 先讲「${name}」`,
    '',
    '**它解决什么问题？** 把它放回题目里看：这个知识点负责帮你减少哪一种重复计算，或者保证哪一条不变量始终成立。',
    '',
    '**最小例子：** 先用 3～5 个元素的小样例手算一次，把每一步的中间状态写出来。你会发现真正需要维护的信息通常只有一两个变量。',
    '',
    '**常见误区：** 只记结论不看适用条件；样例只测正常情况，漏掉空输入、单元素和极值。',
    '',
    '你能先用自己的话复述这个知识点在本题中负责哪一小步吗？',
  ].join('\n');
}

function buildOpening(problem) {
  const points = pickPoints(problem);
  const title = mockTitle(problem);
  return [
    `${FENCE}title`,
    title,
    FENCE,
    '',
    '这道题先不急着写代码。我们把它拆成几个可以分别攻克的小问题，你只需要根据自己的真实情况选择掌握程度。',
    '',
    `${FENCE}knowledge`,
    JSON.stringify({ points }),
    FENCE,
    '',
    '> 选择完四个按钮后点「确认掌握程度」，我会按你的选择安排讲解和引导。完全不会也没关系，这正是我们开始的地方。',
  ].join('\n');
}

function buildAfterKnowledge(problem, userText, messages) {
  const results = extractKnowledgeResults(userText) || [];
  const points = extractKnowledgePoints(messages);
  const nameById = new Map(points.map((p) => [Number(p.id), p.name]));
  const weak = results.filter((r) => r.mastery === 'low' || r.mastery === 'none');
  const strong = results.filter((r) => r.mastery === 'high' || r.mastery === 'medium');

  const pieces = [masterySentence(results)];
  if (strong.length) {
    pieces.push(
      `你标记为「${strong
        .map((r) => `${nameById.get(Number(r.id)) || `知识点 ${r.id}`}（${MASTERY_LABEL[r.mastery]}）`)
        .join('、')}」的部分，我就不展开讲了，后面会直接用。`,
    );
  }

  if (weak.length) {
    const firstName = nameById.get(Number(weak[0].id)) || '这个知识点';
    pieces.push('', explainPoint(firstName));
    if (weak.length > 1) {
      const rest = weak
        .slice(1)
        .map((r) => nameById.get(Number(r.id)) || `知识点 ${r.id}`)
        .join('、');
      pieces.push('', `另外 ${rest} 我也会在后面的步骤里逐步补上，不会一次塞给你。`);
    }
  } else {
    pieces.push('', '你的基础看起来不错。那我就直接从最容易卡住的地方开始提问。');
  }

  pieces.push(
    '',
    '---',
    '',
    '### 回到题目：先只做第一步',
    '',
    '暂时不要写完整函数。先回答我两个问题：',
    '',
    '1. 这道题的输入有哪几种边界情况？请至少说出两种。',
    '2. 你打算用什么变量保存「目前为止的答案」？它每一步如何更新？',
    '',
    '先想 30 秒，把想法用一两句话告诉我就行。',
  );
  return pieces.join('\n');
}

function buildCodeReview(userText, problem = '') {
  const codeMatch = userText.match(/```(?:python|js|javascript|java|cpp|c\+\+|ts|typescript)?[^\n]*\n([\s\S]*?)```/i);
  const code = codeMatch?.[1] || '';
  const lines = code.split('\n');
  const dateProblem = /日期|闰年|一年中|一年中的第/.test(cleanText(problem));
  const forLine = lines.findIndex((l) => /for\s*\(|while\s*\(|for\s+.+\s+in\s+/.test(l));
  const returnLine = lines.findIndex((l) => /return\b/.test(l));
  const daysLine = lines.findIndex((l) => /days\s*=|\[31\s*,\s*28/.test(l));
  const lineHint = forLine >= 0 ? `第 ${forLine + 1} 行附近` : '循环部分';

  if (dateProblem) {
    return [
      '我看到了你的代码，思路已经是「按月累计」了，方向没问题。先不直接改，我们盯住一个地方一起验证。',
      '',
      daysLine >= 0
        ? `**先看第 ${daysLine + 1} 行的月份天数表：** 二月的天数被固定成了 28。可是你前面已经算过闰年，这个信息在这里用上了吗？`
        : '**先看月份天数表：** 二月的天数是不是固定成了 28？闰年这个条件有没有参与这张表的构造？',
      '',
      returnLine >= 0
        ? `**再看第 ${returnLine + 1} 行的返回值：** 它对前几个月的天数求和后再加上 day，这一步本身是对的。但当前月份的天数不会被加进去——这也是正确的，所以问题更可能只出在二月。`
        : '**再看返回值：** 前几个月的天数求和后加上 day，这个关系本身是对的。问题更可能只出在二月。',
      '',
      '### 用一个最小反例追踪',
      '',
      '拿 `2024-03-01` 跑一遍你的代码：',
      '',
      '- 它应该返回多少？',
      '- 你的 `days` 表给出的前两个月天数之和是多少？',
      '- 两者相差的 1 天，是哪个规则造成的？',
      '',
      '把这三个答案写给我，再自己决定是改表，还是改表构造之前的某个变量。',
    ].join('\n');
  }

  return [
    '我看到了你的代码。先不直接改，我们按执行顺序一起体检。',
    '',
    `**先看 ${lineHint}：** 循环的起点、终点和「是否包含等号」是否和题目定义一致？很多错误不是语法问题，而是循环多走或少走了一次。`,
    '',
    returnLine >= 0
      ? `**再看第 ${returnLine + 1} 行的返回值：** 它返回的是答案本身，还是答案所在的下标 / 节点？类型和题意对得上吗？`
      : '**再看返回值：** 每个分支都有返回值吗？空输入、单元素输入会走到哪个分支？',
    '',
    '### 请你先自检这三项',
    '',
    '- [ ] 用题目给的第一个样例，手动模拟一次，记录循环里关键变量的值。',
    '- [ ] 用一个「最小输入」测试：空、1 个元素、2 个元素。',
    '- [ ] 用一个「边界输入」测试：最大值、重复值、全相同。',
    '',
    '把你在某一组样例上的变量追踪贴给我，我就能更准确地指出偏差发生在哪一步。',
  ].join('\n');
}

/** 代码复盘模式：给出完整的问题定位、修正代码和优化代码。 */
function buildMockReview(userText, problem = '') {
  const fence = userText.match(/```([a-zA-Z+#]*)[^\n]*\n([\s\S]*?)```/);
  let language = (fence?.[1] || 'python').toLowerCase();
  let code = (fence?.[2] || '').replace(/\s+$/, '');
  if (!code) {
    // 剪贴板/文件附件以「--- 附件：… ---」包裹发送，没有代码围栏时也尝试识别其中的代码。
    const attachment = String(userText).match(
      /--- 附件：[^\n]* ---\r?\n([\s\S]*?)\r?\n--- 附件结束 ---/,
    );
    if (attachment?.[1] && /[{}()[\];=]|def |function |class |for\s*\(|while\s*\(/.test(attachment[1])) {
      code = attachment[1].replace(/\s+$/, '');
      language = 'python';
    }
  }
  const twoSum = /two_sum|twoSum/.test(code) || (/两数之和|two.?sum/i.test(cleanText(problem)) && /target/.test(code));

  if (twoSum) {
    return [
      '### 思路分析',
      '',
      '你的思路是枚举所有下标对：外层固定 `i`，内层从 `i + 1` 往后找 `j`，命中 `nums[i] + nums[j] == target` 就返回。方向是对的，先把问题解出来再谈优化，这个顺序没问题。',
      '',
      '### 具体问题',
      '',
      '这段代码本身能通过大多数用例，主要问题不在正确性，而在效率：两层循环是 O(n²) 的枚举。当 `n = 10^5` 时，大约要做 10^10 次比较，会超时。',
      '',
      '### 按原思路修正代码',
      '',
      '```' + language,
      code,
      '```',
      '',
      '按原思路的版本本身是正确的，这里保留；如果实际提交仍报错，把报错信息贴给我。',
      '',
      '### 优化代码',
      '',
      '用哈希表记录「已经见过的值 → 下标」。扫描到 `x` 时，先查 `target - x` 是否出现过：',
      '',
      '```' + language,
      'def two_sum(nums, target):',
      '    seen = {}',
      '    for i, x in enumerate(nums):',
      '        need = target - x',
      '        if need in seen:',
      '            return [seen[need], i]',
      '        seen[x] = i',
      '    return []',
      '```',
      '',
      '每个元素只进一次哈希表，时间 O(n)，空间 O(n)。',
      '',
      '### 边界与复杂度',
      '',
      '- 空数组、只有一个元素：返回 `[]`；',
      '- 有重复值：`[3, 3]`、目标 6，第二次遇到 3 时 `need = 3` 已在表中，返回 `[0, 1]`；',
      '- 题目保证唯一答案时不用考虑多解；若有多解，这个写法返回第一组。',
    ].join('\n');
  }

  return [
    '### 思路分析',
    '',
    '我先按你贴的代码结构看：主体是「遍历 + 条件判断」，思路可以保留，不需要推倒重写。',
    '',
    '### 具体问题',
    '',
    '演示模式不做真实的逐行静态分析，所以我不能凭空断言某一行一定有错。可以先自查这三点：',
    '',
    '- 循环边界是否包含等号、起止是否和题意一致；',
    '- 每个分支是否都有返回值；',
    '- 空输入、单元素、重复值会走到哪。',
    '',
    '### 按原思路修正代码',
    '',
    '```' + language,
    code || '（没有识别到代码块）',
    '```',
    '',
    '如果实际运行时结果不对，把「输入 / 期望输出 / 实际输出」三样贴给我，我就能定位到具体行。',
    '',
    '### 优化方向',
    '',
    '把「每次重新查找」换成一次遍历 + 哈希表 / 前缀和 / 排序双指针，通常能把 O(n²) 降到 O(n) 或 O(n log n)；具体选哪种取决于题目要求。',
    '',
    '### 边界与复杂度',
    '',
    '- 边界：空输入、单元素、重复值、全部相同；',
    '- 复杂度：当前若有两层嵌套循环，时间是 O(n²)，空间 O(1)。',
  ].join('\n');
}

/** 出题/练练：给一道可动手的小任务，而不是再讲一遍知识卡。 */
function buildMockExercise(problem, codeText) {
  if (codeText) {
    return [
      '先来一道小题，别急着改代码。',
      '',
      '拿你刚贴的代码，用最小样例手动走一遍：',
      '',
      '1. 写下前 3 轮循环里，关键变量的值；',
      '2. 指出哪一轮会提前返回，或哪一轮结果开始不对；',
      '3. 如果找不到最小样例，就先自己造一个只有 1–2 个元素的。',
      '',
      '把过程发我，我帮你对。卡住了就说「给个提示」。',
    ].join('\n');
  }
  const shortProblem = problem.replace(/\s+/g, ' ').trim().slice(0, 40);
  return [
    '先来一道小题，别急着看答案。',
    '',
    `用你自己的话，把「${shortProblem}」拆成 3 步，每一步写一句：`,
    '',
    '1. 拿到输入后先做什么；',
    '2. 中间要维护什么状态；',
    '3. 最后怎么得到答案。',
    '',
    '写完后发我，我帮你看哪一步还含糊。卡住了就说「给个提示」。',
  ].join('\n');
}

function buildHint(problem) {
  return [
    '给你一个不涉及最终代码的提示：',
    '',
    '**先回答：题目要求的「答案」在遍历过程中可以用哪一两个量表示？**',
    '',
    '如果你能写出这个量在每一步的更新规则，代码只是把规则翻译出来。先不要考虑语法，用中文写出：',
    '',
    '> 初始时，我令 ______；每处理一个元素，我 ______；全部处理完后，答案是 ______。',
    '',
    '试着把这三个空填上，再贴给我。',
  ].join('\n');
}

/** 快速了解模式：直接给答案，不铺垫、不出知识卡。 */
function buildQuickAnswer(problem, userText) {
  const text = cleanText(`${problem} ${userText}`);
  const topics = [
    [
      /并查集|union.?find/i,
      [
        '一句话：**并查集用「每个元素指向一个代表元」的森林，把「两个元素是否连通」的查询摊到接近 O(1)。**',
        '',
        '最小例子：`parent = [0, 1, 2, 3]`，合并 1 和 2 后令 `parent[1] = 2`；此时 `find(0) != find(2)`，说明 0 和 2 还不连通。',
        '',
        '两个关键优化：**路径压缩**让查过的节点直接指向根；**按大小合并**让树更矮。',
        '',
        '易错点：只写 `find` 不做压缩会退化成链；合并时忘了先找两个元素的根。',
      ].join('\n'),
    ],
    [
      /哈希表|散列表|hash/i,
      [
        '一句话：**哈希表用「键 → 桶」的映射把查找、插入、删除做到平均 O(1)。**',
        '',
        '最小例子：`seen = {}` 记录见过的值；遍历时先查 `target - x` 是否在表里，就能一次遍历解决两数之和。',
        '',
        '代价：最坏情况会退化到 O(n)（大量冲突）；哈希函数要稳定，键通常要可哈希。',
        '',
        '易错点：先查后存，避免同一个元素被用两次。',
      ].join('\n'),
    ],
    [
      /二分|binary/i,
      [
        '一句话：**二分查找每次把有序区间砍掉一半，用 O(log n) 次比较定位目标。**',
        '',
        '最小例子：在 `[1, 3, 5, 7, 9]` 找 7：mid=5 偏小，区间缩到右半；mid=7 命中。',
        '',
        '统一写法：用 `left <= right` 的闭区间，或 `left < right` 的左闭右开区间，二选一后全程保持一致。',
        '',
        '易错点：`mid` 溢出、边界收缩写错导致死循环。',
      ].join('\n'),
    ],
    [
      /动态规划|\bdp\b/i,
      [
        '一句话：**动态规划把大问题拆成重叠子问题，用表保存子问题的答案，避免重复计算。**',
        '',
        '三步：定义状态 `dp[i]` 的含义 → 写状态转移 → 确定初始值和遍历顺序。',
        '',
        '最小例子：爬楼梯 `dp[i] = dp[i-1] + dp[i-2]`，`dp[0]=dp[1]=1`。',
        '',
        '易错点：状态含义没定义清楚就写转移；遍历顺序依赖了还没算出来的状态。',
      ].join('\n'),
    ],
    [
      /栈|stack/i,
      [
        '一句话：**栈是「后进先出」的结构，适合处理最近一次出现的、需要配对或回退的问题。**',
        '',
        '最小例子：有效括号——遇到左括号入栈，遇到右括号检查栈顶是否配对，最后栈必须为空。',
        '',
        '易错点：空栈时弹栈；最后忘了检查栈里还有没有剩余元素。',
      ].join('\n'),
    ],
    [
      /队列|queue/i,
      [
        '一句话：**队列是「先进先出」的结构，适合按层、按到达顺序处理问题。**',
        '',
        '最小例子：BFS 把起点入队，每次取出队首、把未访问的邻居入队，就能按距离一层层扩展。',
        '',
        '易错点：入队时就标记访问，而不是出队时才标记，否则同一节点会重复入队。',
      ].join('\n'),
    ],
    [
      /链表|linked.?list/i,
      [
        '一句话：**链表用节点和指针串起数据，插入删除 O(1)，但按下标访问要 O(n)。**',
        '',
        '最小例子：反转链表时用 `prev / curr / next` 三个指针，先保存 `next`，再让 `curr.next = prev`。',
        '',
        '易错点：改指针前没保存后继导致断链；头节点变化时忘了更新头指针。',
      ].join('\n'),
    ],
    [
      /递归|recursion/i,
      [
        '一句话：**递归把问题缩小成同类子问题，关键是「终止条件 + 每层做什么」。**',
        '',
        '最小例子：`factorial(n) = n * factorial(n-1)`，终止条件 `n <= 1` 返回 1。',
        '',
        '易错点：缺终止条件导致栈溢出；重复计算子问题（可改用记忆化）。',
      ].join('\n'),
    ],
    [
      /时间复杂度|复杂度|big.?o/i,
      [
        '一句话：**时间复杂度描述输入规模 n 变大时，运行步数的增长趋势，只看最高阶项。**',
        '',
        '常见排序：O(1) < O(log n) < O(n) < O(n log n) < O(n²) < O(2ⁿ)。',
        '',
        '最小例子：一层 `for` 是 O(n)，两层嵌套是 O(n²)，每次砍半是 O(log n)。',
        '',
        '易错点：把常数当复杂度；忽略递归的调用次数和每层代价。',
      ].join('\n'),
    ],
  ];
  const hit = topics.find(([pattern]) => pattern.test(text));
  if (hit) return hit[1];
  const topic = clip(
    cleanText(userText)
      .replace(/[？?！!。]/g, '')
      .replace(/^(请问|那|所以|我想知道)/, ''),
    18,
  );
  return [
    `一句话：**理解「${topic || '这个概念'}」，先回答三个问题：它解决什么问题、核心状态或不变量是什么、什么时候不适用。**`,
    '',
    '演示模式只内置了并查集、哈希表、二分、动态规划、栈、队列、链表、递归和复杂度的快速讲解；接上真实模型后，可以直接回答任意知识点。',
    '',
    '想看完整讲解，也可以把题目或代码贴进来。',
  ].join('\n');
}

function buildNote(problem, messages) {
  const results = [];
  for (const message of messages) {
    if (message?.role !== 'user') continue;
    const parsed = extractKnowledgeResults(String(message.content || ''));
    if (parsed) results.splice(0, results.length, ...parsed);
  }
  const points = extractKnowledgePoints(messages);
  const pointById = new Map(points.map((p) => [Number(p.id), p]));
  const priorityFor = (name) => {
    if (/边界|重复|空|严格|易错/.test(name)) return '易错';
    if (/规则|哈希|栈|不变量|通法/.test(name)) return '重点';
    return '';
  };
  const pointDetails = {
    闰年判断规则: {
      intuition: '先固定这一年的二月天数，后面的累加才有依据',
      error: '只写四年一闰，漏掉整百年和四百年的例外',
      correct: '用 (year % 4 == 0 && year % 100 != 0) || year % 400 == 0',
    },
    月份天数累计: {
      intuition: '整月天数先累加，当月的日号最后补',
      error: '月份从 1 开始，但数组下标从 0 开始，容易差一',
      correct: '取 days[month - 1]，不要直接取 days[month]',
    },
    边界与输入处理: {
      intuition: '先把不可能出现的日期挡在外面，再进入计算',
      error: '只检查月份，忘了检查日号是否超过当月天数',
      correct: '先判断月份范围，再按当月天数判断日号',
    },
    哈希表查找: {
      intuition: '记住已经见过的值，查找就不再回头扫',
      error: '只想到存值，忘了还要保存对应的下标',
      correct: '用 seen[value] = index 同时保存值和下标',
    },
    一边遍历一边建表: {
      intuition: '先查 need，再把当前值写入 seen',
      error: '先写 seen 再查 need，可能把当前元素当成答案',
      correct: '保持「先查后写」的顺序',
    },
    重复元素与索引边界: {
      intuition: '每个元素只能用一次，答案要在遍历中确定',
      error: '遇到重复值时返回了同一个下标两次',
      correct: '先查 need，命中就返回 seen[need] 和当前 i',
    },
  };
  const detailFor = (name, mastery) => {
    const detail = pointDetails[name];
    if (!detail) return '';
    if (mastery === '中') return `\n   - 核心直觉：${detail.intuition}`;
    if (mastery === '低' || mastery === '不会') {
      return `\n   - 易错：${detail.error}\n   - 正确做法：${detail.correct}`;
    }
    return '';
  };
  const masteryLine = results.length
    ? results
        .map((r, index) => {
          const point = pointById.get(Number(r.id));
          const name = point?.name || `知识点 ${r.id}`;
          const mastery = MASTERY_LABEL[r.mastery] || '未选择';
          const priority = priorityFor(name);
          const role = point?.role ? `｜本题作用：${point.role}` : '';
          const tags = priority ? ` · ${priority}` : '';
          return `${index + 1}. ${name}（${mastery}${tags}）${role}${detailFor(name, mastery)}`;
        })
        .join('\n')
    : points
        .map((p, index) => {
          const priority = priorityFor(p.name);
          return `${index + 1}. ${p.name}（待复习${priority ? ` · ${priority}` : ''}）${p.role ? `｜本题作用：${p.role}` : ''}`;
        })
        .join('\n');

  const dateProblem = /日期|闰年|一年中|一年中的第/.test(cleanText(problem));
  const code = dateProblem
    ? [
        '```python',
        'def day_of_year(date_str: str) -> int:',
        '    year, month, day = map(int, date_str.split("-"))',
        '    is_leap = (year % 4 == 0 and year % 100 != 0) or (year % 400 == 0)',
        '    days = [31, 29 if is_leap else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]',
        '    return sum(days[: month - 1]) + day',
        '```',
      ].join('\n')
    : [
        '```text',
        '先按「通法」写出函数骨架，再补核心循环；',
        '这里只保留你最终跑通的实现，不要贴测试代码。',
        '```',
      ].join('\n');

  const verification = dateProblem
    ? [
        '手验：用 `2024-03-01` 代入：2024 是闰年，二月 29 天，31 + 29 + 1 = 61。',
        '- `2024-03-01` → `61`（闰年 + 二月 29 天）',
        '- `2023-03-01` → `60`（平年）',
        '- `1900-03-01` → `60`（整百年不闰）',
      ].join('\n')
    : [
        '手验：拿最小样例逐行代入，确认每一步的中间变量。',
        '- 正常样例：手算一遍并核对中间变量；',
        '- 边界样例：空输入、单元素或重复元素；',
        '- 极值样例：数据规模取上限时复杂度是否可接受。',
      ].join('\n');

  const mistakes = dateProblem
    ? [
        '- 闰年规则漏掉「整百年」或「四百年」的例外；',
        '- 月份下标和实际月份差一；',
        '- 只测常规日期，不测年初、年末和 2 月 29 日。',
      ].join('\n')
    : [
        '- 只验证正常样例，漏掉空输入、单元素或重复值；',
        '- 修改指针 / 下标时顺序不对，覆盖了还要用的值；',
        '- 没想清楚循环结束后答案停在哪一个状态。',
      ].join('\n');

  return [
    `# ${mockTitle(problem)}`,
    '',
    '## 一、知识点',
    '',
    masteryLine || '- 暂无知识点记录',
    '',
    '## 二、通法',
    '',
    dateProblem
      ? [
          '1. 先判断闰年，确定二月天数。',
          '2. 用一个数组存每月天数。',
          '3. 累加当月之前的整月天数。',
          '4. 再加上当月日号，返回结果。',
        ].join('\n')
      : [
          '1. 先固定循环不变量：每一轮开始前，哪些信息一定成立。',
          '2. 选择能维护这个不变量的数据结构。',
          '3. 每轮只更新必要状态，处理边界后再继续。',
          '4. 用最小样例和边界样例验证。',
        ].join('\n'),
    '',
    '## 三、代码',
    '',
    code,
    '',
    '## 四、验证',
    '',
    verification,
    '',
    '## 五、易错点',
    '',
    mistakes,
    '',
    '## 六、一句话',
    '',
    dateProblem
      ? '> 先把会变的闰年规则固定下来，剩下就只是按月累加。'
      : '> 先让不变量说清楚，再让代码替它跑起来。',
  ].join('\n');
}

/** 演示模式：用当前题目的知识点生成 2-3 张定向知识卡。 */
function buildMockMicroCards(problem) {
  const points = pickPoints(problem).slice(0, 3);
  const cards = points.map((point, index) => ({
    id: index + 1,
    title: point.name,
    gap: point.role || '这个知识点在本题中的作用还不够清楚',
    seconds: 45,
    content: `先只抓这个知识点在本题里的职责：${point.role || point.name}。把它和题目中的一步操作对应起来，不要急着背完整解法。`,
    question: `用你自己的话说说：${point.name}在这道题里负责什么？`,
    reference: point.role || `${point.name}是这道题的关键步骤之一。`,
    rubric: [`说清 ${point.name} 的作用`, '能把它对应到题目中的操作'],
  }));
  return [
    `先诊断一下：你可能卡在「${points[0]?.name || '知识点应用'}」这一层。`,
    '',
    '```microcards',
    JSON.stringify({ diagnosis: points[0]?.role || '先补一个最小的知识缺口。', cards }),
    '```',
    '',
    '先选一张最接近你卡点的卡，读完回答卡片末尾的问题。',
  ].join('\n');
}

/** 生成一段演示回复的完整文本。 */
export function buildMockReply(messages) {
  const all = Array.isArray(messages) ? messages : [];
  const assistantCount = all.filter((m) => m?.role === 'assistant').length;
  const userText = extractLatestUser(all);
  const latestUser = [...all].reverse().find((m) => m?.role === 'user');
  const hasImage = contentHasImage(latestUser?.content);
  const firstProblem = all.find((m) => m?.role === 'user')?.content || '';
  const problem = contentToText(firstProblem);
  const latestCodeText =
    [...all]
      .filter((message) => message?.role === 'user')
      .reverse()
      .map((message) => contentToText(message?.content || ''))
      .find((text) => /```/.test(text)) || '';
  const systemText = contentToText(
    all.find((m) => m?.role === 'system')?.content || '',
  );
  const mode = /当前模式：([^\n（]+)/.exec(systemText)?.[1]?.trim() || '';

  if (extractKnowledgeResults(userText)) {
    return buildAfterKnowledge(problem, userText, all);
  }
  if (mode === '快速了解') {
    return buildQuickAnswer(problem, userText);
  }
  if (mode === '找错误') {
    if (/```/.test(userText)) return buildCodeReview(userText, problem);
    return [
      '先别急着猜。把这三样贴上来，我就能定位到具体哪一步：',
      '',
      '1. 出错的那段代码（整段，或能复现问题的最小片段）；',
      '2. 你期望的输出；',
      '3. 实际输出或报错信息。',
      '',
      '如果还没有报错、只是结果不对，再补一句：你手动跑过哪个样例？',
    ].join('\n');
  }
  if (mode === '代码复盘') {
    return buildMockReview(latestCodeText || userText, problem);
  }
  if (assistantCount === 0) {
    const opening = buildOpening(problem);
    return hasImage
      ? `${opening}\n\n> 演示模型读不了图片内容。接入支持视觉的模型后可以识别截图；现在也可以把题干文字直接贴进来。`
      : opening;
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
      '图片收到了，但演示模型无法读取图片里的内容。',
      '',
      '你可以：',
      '',
      '1. 把题目/代码用文字贴进来；',
      '2. 或在「模型设置」里切换到支持视觉的模型（如 GPT-4o 系列）。',
      '',
      '如果你愿意，我也可以先根据你文字描述的目标，继续给你递进提示。',
    ].join('\n');
  }
  if (/提示|没有思路|不会做|卡住|help/i.test(userText)) {
    return buildHint(problem);
  }
  if (assistantCount === 1) {
    return [
      '可以先不写完整代码。我们先约定一个小目标：',
      '',
      '**把「输入 → 中间状态 → 输出」用自己的话写出来。**',
      '',
      '例如，用一行文字描述：对每一个 ______，我维护 ______，最后输出 ______。',
      '',
      '完成这个填空后，再考虑用哪种循环。你愿意先试着填一填吗？',
    ].join('\n');
  }
  return [
    '我们继续往前挪一步。',
    '',
    masterySentence([]) +
      ' 先别求一次写对，先写出一个「哪怕低效但正确」的版本，再谈优化。',
    '',
    '你可以告诉我：现在卡在**思路**、**边界**，还是**代码实现**？我按对应的方向给你下一层提示。',
  ].join('\n');
}

/** 以 OpenAI SSE 格式把文本切成小块推送给浏览器。 */
export async function streamMockReply({ messages, res, signal }) {
  const text = buildMockReply(messages);
  const chunks = [];
  let cursor = 0;
  while (cursor < text.length) {
    const size = 2 + Math.floor(Math.random() * 6);
    chunks.push(text.slice(cursor, cursor + size));
    cursor += size;
  }

  for (const chunk of chunks) {
    if (signal?.aborted) return;
    res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: chunk } }] })}\n\n`);
    await new Promise((resolve) => setTimeout(resolve, 16));
  }
  res.write('data: [DONE]\n\n');
}

function contextLine(context, label) {
  const match = String(context || '').match(new RegExp(`${label}[：:]\\s*([^\\n]+)`));
  return match?.[1]?.trim() || '';
}

function firstCodeBlock(context) {
  const match = String(context || '').match(/```([a-zA-Z+#]*)\r?\n([\s\S]*?)```/);
  if (!match) return null;
  const language = (match[1] || 'python').toLowerCase();
  const supported = /^(python|py|javascript|js|typescript|ts|cpp|c\+\+|java|c|go)$/.test(language)
    ? language
    : 'python';
  const normalizedLanguage =
    supported === 'py'
      ? 'python'
      : supported === 'js'
        ? 'javascript'
        : supported === 'ts'
          ? 'typescript'
          : supported === 'c++'
            ? 'cpp'
            : supported;
  return { language: normalizedLanguage, code: match[2].trim().slice(0, 3000) };
}

function reviewTopic(context) {
  const known = contextLine(context, '题目');
  const knowledge = contextLine(context, '知识点');
  const firstPoint = knowledge.split(/[、,，]/)[0]?.replace(/（[^）]*）/g, '').trim();
  if (/两数之和|two.?sum/i.test(known)) return { topic: '两数之和', point: firstPoint || '哈希表查找' };
  if (/日期|闰年/i.test(known)) return { topic: '日期转年内第几天', point: firstPoint || '闰年判断规则' };
  if (/括号|parenthes/i.test(known)) return { topic: '有效括号', point: firstPoint || '栈的先进后出' };
  if (/链表/i.test(known)) return { topic: '链表题', point: firstPoint || '指针修改顺序' };
  return {
    topic: known ? clip(cleanText(known), 18) : '这道题',
    point: firstPoint || '核心思路',
  };
}

/** 演示模式下的复习卡生成：不调用网络，但返回与真实接口完全相同的结构。 */
export function buildMockReviewCards(context) {
  const { topic, point } = reviewTopic(context);
  const codeBlock = firstCodeBlock(context);
  const fallbackCode =
    'def solve(nums, target):\n' +
    '    seen = {}\n' +
    '    for i, value in enumerate(nums):\n' +
    '        need = target - value\n' +
    '        if need in seen:\n' +
    '            return [seen[need], i]\n' +
    '        seen[value] = i\n' +
    '    return []\n';
  const snippet = codeBlock?.code || fallbackCode;
  const language = codeBlock?.language || 'python';

  return [
    {
      mode: 'explain',
      pointName: point,
      title: `${point} · 规则复述`,
      prompt: `不看对话，用自己的话解释「${point}」。请说清：它解决什么问题、依赖的关键条件是什么、在什么情况下会失效。`,
      reference: `参考学习记录中关于「${point}」的讲解，以及「${topic}」的通用解法。检查自己是否说清了定义、条件和边界，并与对话中的解释对照。`,
      hints: ['先用自己的话说出它解决什么问题。', '再补充一个边界条件或反例。'],
      rubric: ['说清定义或作用', '说清关键条件', '能指出边界或反例'],
    },
    {
      mode: 'trace',
      title: `${topic} · 手推变量`,
      prompt: '逐轮推演下面代码的关键变量。请写出每一轮的 i、value、need，以及循环结束或返回时的状态与结果。',
      reference: '按代码逐行执行：记录循环前的初始状态、每一轮变量如何更新、循环退出或返回的条件。以代码实际执行结果为准。',
      snippet,
      language,
      hints: ['先写循环开始前的初始状态。', '每轮结束时更新一次 seen，再进入下一轮。'],
      rubric: ['初始状态正确', '每轮变量更新正确', '能说清退出或返回条件'],
    },
    {
      mode: 'code',
      title: `${topic} · 默写代码`,
      prompt: '不看历史记录，重新写出这道题的核心解法，并说明时间、空间复杂度。AI 只做逻辑审查，不运行代码，也不依赖编译器或测试结果。',
      reference: codeBlock?.code || '参考复习笔记中的最终正确代码；重点对照循环不变量的维护、索引更新顺序和边界处理。',
      language,
      hints: ['先写函数签名和输入输出。', '再写主循环、状态更新和边界返回。'],
      rubric: ['核心思路正确', '边界处理完整', '复杂度说明准确'],
    },
  ];
}

/** 演示模式的 AI 批改占位：只用文本启发式，真实模式会交给模型审查。 */
export function gradeMockReview(card, answer) {
  const text = String(answer || '').trim();
  const mode = card?.mode || 'explain';
  const short = text.length < 12;
  const mentionsReasoning = /因为|所以|复杂度|条件|边界|循环|索引|返回|时间|空间/.test(text);
  const codeLike = /(^|\n)\s*(def |class |function |for |while |if |return |int |void )/m.test(text);

  let verdict = 'partial';
  let score = 62;
  let suggestedRating = 'hard';
  let feedback = '内容基本到位，但还缺少一个关键条件或边界说明。试着把“为什么”讲出来，而不只是描述步骤。';
  const missing = ['关键条件/原因', '一个边界或反例'];

  if (short) {
    verdict = 'incorrect';
    score = 28;
    suggestedRating = 'again';
    feedback = '回答还太短，暂时看不出是否真正掌握。先写下你的核心结论，再补一个原因或例子。';
  } else if (mode === 'code') {
    if (codeLike && text.length > 55) {
      verdict = 'correct';
      score = 84;
      suggestedRating = 'good';
      feedback = '结构上已经包含可执行的解法。请再自查：空输入、重复元素、索引更新顺序，以及复杂度是否说明清楚。';
    } else {
      verdict = 'partial';
      score = 58;
      suggestedRating = 'hard';
      feedback = '文字描述有了，但还不像一份完整代码。补上函数签名、主循环和返回条件，再对照复习笔记检查。';
    }
  } else if (mentionsReasoning && text.length > 35) {
    verdict = 'correct';
    score = 86;
    suggestedRating = 'good';
    feedback = '结论、原因和关键条件基本都覆盖到了。可以再补一个反例，检验自己是否真正理解边界。';
  }

  return {
    verdict,
    score,
    feedback: `${feedback}（演示模式为启发式批改，真实模型会做更细的逻辑审查。）`,
    missing: verdict === 'correct' ? ['边界反例（可选）'] : missing,
    suggestedRating,
  };
}
