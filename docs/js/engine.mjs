/**
 * TraceMind 核心认知诊断与苏格拉底脚手架引擎
 * 纯客户端、零外部依赖、支持题库精准步级偏离定位 + 自定义自由解题步骤启发式分析。
 */

import { PROBLEMS } from './problems.mjs';

const CUSTOM_HEURISTICS = [
  {
    id: 'unjustified-leap',
    title: 'Unjustified Reasoning Leap ("Obviously / Simply")',
    nodeId: 'justification',
    pattern: /\b(obviously|clearly|simply|just|trivially|obviously\s+equals)\b/i,
    summary: 'Used an assertive shortcut word without stating the theorem, invariant, or algebraic rule justifying the transition.',
    scaffolding: [
      { tier: 1, label: 'Conceptual Nudge', prompt: 'Which specific definition, law, or invariant connects the previous step to this one?' },
      { tier: 2, label: 'Counterexample Stress-Test', prompt: 'If a classmate disagreed with this jump, what single intermediate equation or check would convince them?' },
      { tier: 3, label: 'Guided Repair', prompt: 'Replace the shortcut word with the explicit rule name and the intermediate expression.' }
    ]
  },
  {
    id: 'division-domain-gap',
    title: 'Unchecked Domain / Zero-Division Assumption',
    nodeId: 'assumptions',
    pattern: /divide\s+(both\s+sides\s+)?by\s+[a-z(]|\/\s*\(?[a-z]\b/i,
    negativePattern: /!=?\s*0|≠\s*0|non-?zero|domain/i,
    summary: 'Divided by a variable expression without checking whether that expression could equal zero (which drops valid roots or creates undefined values).',
    scaffolding: [
      { tier: 1, label: 'Conceptual Nudge', prompt: 'Could the expression you are dividing by ever equal zero?' },
      { tier: 2, label: 'Counterexample Stress-Test', prompt: 'In x² = x, dividing both sides by x gives x = 1, silently losing the valid solution x = 0.' },
      { tier: 3, label: 'Guided Repair', prompt: 'Explicitly branch on the zero case (or factor instead of dividing) before simplifying.' }
    ]
  },
  {
    id: 'boundary-condition-missing',
    title: 'Missing Edge / Boundary Verification',
    nodeId: 'verification',
    pattern: /\b(always|for\s+all|never\s+fails|works\s+every\s+time)\b/i,
    negativePattern: /base\s*case|edge\s*case|boundary|empty|n\s*=\s*0|θ\s*=\s*0/i,
    summary: 'Made a universal claim without testing extreme or boundary inputs (0, 1, empty set, negative values, or limit angles).',
    scaffolding: [
      { tier: 1, label: 'Conceptual Nudge', prompt: 'What happens to your claim at the smallest or most extreme valid input?' },
      { tier: 2, label: 'Counterexample Stress-Test', prompt: 'Plug in a degenerate case (0, 1, empty input, or 90°) to see whether your expression still behaves sensibly.' },
      { tier: 3, label: 'Guided Repair', prompt: 'Add a quick boundary check showing your formula or loop holds at the edge cases.' }
    ]
  },
  {
    id: 'correlation-causation',
    title: 'Converse / Causation Inversion',
    nodeId: 'logic',
    pattern: /\b(therefore\s+causes|proves\s+that.*caused|so\s+the\s+reverse\s+is\s+true)\b/i,
    summary: 'Treated an observed association or one-way implication (A → B) as proof of causation or its converse (B → A).',
    scaffolding: [
      { tier: 1, label: 'Conceptual Nudge', prompt: 'Does A implying B automatically guarantee that B implies A, or could a third factor explain both?' },
      { tier: 2, label: 'Counterexample Stress-Test', prompt: 'If it rains, the sidewalk is wet (A → B). Does a wet sidewalk prove it rained (B → A), or could a sprinkler be on?' },
      { tier: 3, label: 'Guided Repair', prompt: 'State the direction of the implication explicitly and note any confounding variable or converse condition.' }
    ]
  }
];

/**
 * 将用户输入的原始多行文本拆分为干净的步骤数组
 */
export function parseSteps(rawText) {
  if (Array.isArray(rawText)) {
    return rawText.map((s) => String(s ?? '').trim()).filter(Boolean);
  }
  return String(rawText ?? '')
    .split(/\r?\n+/)
    .map((line) => line.replace(/^\s*(?:step\s*\d+[:.)\-]?|\d+[.)\-]|[-*•])\s*/i, '').trim())
    .filter(Boolean);
}

/**
 * 对预置题库中的题目执行步级 X 光诊断
 */
export function diagnoseTrace(problemId, rawSteps) {
  const problem = PROBLEMS.find((p) => p.id === problemId);
  if (!problem) {
    throw new Error(`Unknown problemId: ${problemId}`);
  }

  const steps = parseSteps(rawSteps);
  if (steps.length === 0) {
    return {
      mode: 'curated',
      problemId: problem.id,
      problemTitle: problem.title,
      subject: problem.subject,
      status: 'empty',
      firstDivergenceIndex: -1,
      stepResults: [],
      misconception: null,
      scaffolding: [],
      graphStates: buildGraphStates(problem.conceptGraph, null, false),
      readyForTransfer: false,
      summary: 'Enter at least one reasoning step to run TraceMind X-Ray.'
    };
  }

  const fullText = steps.join(' \n ');
  let matchedMisconception = null;
  let firstDivergenceIndex = -1;

  for (const m of problem.misconceptions) {
    const hasNegativeProtection = m.negativePattern && m.negativePattern.test(fullText);
    if (hasNegativeProtection) continue;

    const hitIndex = steps.findIndex((step) => m.pattern.test(step));
    if (hitIndex !== -1) {
      matchedMisconception = m;
      firstDivergenceIndex = hitIndex;
      break;
    }
  }

  const masteryHits = problem.masteryMatchers.filter((regex) => regex.test(fullText)).length;
  const isMastery = !matchedMisconception && masteryHits === problem.masteryMatchers.length;

  const stepResults = steps.map((text, index) => {
    if (matchedMisconception) {
      if (index < firstDivergenceIndex) {
        return {
          index,
          text,
          status: 'valid',
          tag: 'Sound Setup',
          note: 'Consistent with the problem setup before the divergence point.'
        };
      }
      if (index === firstDivergenceIndex) {
        return {
          index,
          text,
          status: 'divergence',
          tag: 'First Divergence',
          note: matchedMisconception.summary
        };
      }
      return {
        index,
        text,
        status: 'downstream',
        tag: 'Downstream Effect',
        note: `Propagates the error introduced in Step ${firstDivergenceIndex + 1}. Repair Step ${firstDivergenceIndex + 1} first.`
      };
    }

    if (isMastery) {
      return {
        index,
        text,
        status: 'valid',
        tag: 'Verified Step',
        note: 'Aligned with the underlying conceptual invariant.'
      };
    }

    // 既没有触发明显误区，也尚未完整覆盖所有关键推导要素
    const isLast = index === steps.length - 1;
    return {
      index,
      text,
      status: isLast ? 'warning' : 'valid',
      tag: isLast ? 'Incomplete Proof' : 'Plausible Step',
      note: isLast
        ? 'No fatal misconception detected, but key justification steps are still missing before unlocking the Transfer Check.'
        : 'Reasonable intermediate progress.'
    };
  });

  const fallbackScaffolding = [
    {
      tier: 1,
      label: 'Conceptual Nudge',
      prompt: `Re-read the learning goal: ${problem.learningObjective}`
    },
    {
      tier: 2,
      label: 'Counterexample Stress-Test',
      prompt: 'Test your final expression on a simple concrete number or boundary case to verify it behaves as expected.'
    },
    {
      tier: 3,
      label: 'Guided Repair',
      prompt: 'Add one explicit step showing the core rule/invariant and final simplified expression.'
    }
  ];

  const status = matchedMisconception
    ? 'divergence'
    : isMastery
      ? 'mastery-candidate'
      : 'incomplete';

  return {
    mode: 'curated',
    problemId: problem.id,
    problemTitle: problem.title,
    subject: problem.subject,
    status,
    firstDivergenceIndex,
    stepResults,
    misconception: matchedMisconception
      ? {
          id: matchedMisconception.id,
          title: matchedMisconception.title,
          rootNodeId: matchedMisconception.rootNodeId,
          impactedNodeIds: matchedMisconception.impactedNodeIds,
          summary: matchedMisconception.summary
        }
      : null,
    scaffolding: matchedMisconception ? matchedMisconception.scaffolding : isMastery ? [] : fallbackScaffolding,
    graphStates: buildGraphStates(problem.conceptGraph, matchedMisconception, isMastery),
    readyForTransfer: isMastery,
    summary: matchedMisconception
      ? `Divergence isolated at Step ${firstDivergenceIndex + 1}: ${matchedMisconception.title}. Answer remains locked—use the Socratic ladder to repair your trace.`
      : isMastery
        ? 'Reasoning trace is conceptually sound! Complete the Transfer Check below to earn Verified Mastery.'
        : 'Partial reasoning trace detected. Expand your justification with explicit invariants or boundary checks.'
  };
}

/**
 * 对用户自定义题目与自由步骤运行通用跨学科推理诊断
 */
export function diagnoseCustomTrace({ title = 'Custom Reasoning Problem', prompt = '', domain = 'General STEM', steps: rawSteps }) {
  const steps = parseSteps(rawSteps);
  const customGraph = {
    nodes: [
      { id: 'assumptions', label: 'Assumptions & Domain', x: 110, y: 70 },
      { id: 'logic', label: 'Logical Direction', x: 110, y: 190 },
      { id: 'justification', label: 'Rule Justification', x: 315, y: 130 },
      { id: 'verification', label: 'Boundary Check', x: 525, y: 130 }
    ],
    edges: [
      ['assumptions', 'justification'],
      ['logic', 'justification'],
      ['justification', 'verification']
    ]
  };

  if (steps.length === 0) {
    return {
      mode: 'custom',
      problemId: 'custom',
      problemTitle: title,
      subject: domain,
      prompt,
      status: 'empty',
      firstDivergenceIndex: -1,
      stepResults: [],
      misconception: null,
      scaffolding: [],
      conceptGraph: customGraph,
      graphStates: buildGraphStates(customGraph, null, false),
      readyForTransfer: false,
      summary: 'Add at least 2 reasoning steps (one per line) to run General Reasoning X-Ray.'
    };
  }

  const fullText = steps.join(' \n ');
  let matched = null;
  let firstDivergenceIndex = -1;

  for (const h of CUSTOM_HEURISTICS) {
    if (h.negativePattern && h.negativePattern.test(fullText)) continue;
    const idx = steps.findIndex((s) => h.pattern.test(s));
    if (idx !== -1) {
      matched = {
        id: h.id,
        title: h.title,
        rootNodeId: h.nodeId,
        impactedNodeIds: h.nodeId === 'verification' ? [] : ['verification'],
        summary: h.summary,
        scaffolding: h.scaffolding
      };
      firstDivergenceIndex = idx;
      break;
    }
  }

  const isWellStructured = !matched && steps.length >= 3 && steps.every((s) => s.length >= 16);

  const stepResults = steps.map((text, index) => {
    if (matched && index === firstDivergenceIndex) {
      return { index, text, status: 'divergence', tag: 'Reasoning Flag', note: matched.summary };
    }
    if (matched && index > firstDivergenceIndex) {
      return { index, text, status: 'downstream', tag: 'Check After Repair', note: `Re-verify this step once Step ${firstDivergenceIndex + 1} is strengthened.` };
    }
    if (text.length < 16) {
      return { index, text, status: 'warning', tag: 'Needs Explanation', note: 'Very brief step—state the rule or reason behind it.' };
    }
    return { index, text, status: 'valid', tag: 'Clear Step', note: 'Explicit reasoning structure detected.' };
  });

  return {
    mode: 'custom',
    problemId: 'custom',
    problemTitle: title || 'Custom Reasoning Problem',
    subject: domain || 'General STEM',
    prompt,
    status: matched ? 'divergence' : isWellStructured ? 'mastery-candidate' : 'incomplete',
    firstDivergenceIndex,
    stepResults,
    misconception: matched
      ? {
          id: matched.id,
          title: matched.title,
          rootNodeId: matched.rootNodeId,
          impactedNodeIds: matched.impactedNodeIds,
          summary: matched.summary
        }
      : null,
    scaffolding: matched
      ? matched.scaffolding
      : [
          { tier: 1, label: 'Conceptual Nudge', prompt: 'State the explicit theorem, formula, or definition backing your key transition.' },
          { tier: 2, label: 'Counterexample Stress-Test', prompt: 'Test your conclusion against one extreme or boundary case (0, 1, negative, or empty).' },
          { tier: 3, label: 'Guided Repair', prompt: 'Add a final verification line confirming units, domain, or edge cases.' }
        ],
    conceptGraph: customGraph,
    graphStates: buildGraphStates(customGraph, matched, isWellStructured),
    readyForTransfer: false,
    summary: matched
      ? `General X-Ray flagged Step ${firstDivergenceIndex + 1}: ${matched.title}.`
      : isWellStructured
        ? 'Well-structured reasoning trace! No common structural fallacies detected across your steps.'
        : 'Add at least 3 detailed steps (with explicit rules and boundary checks) for a stronger proof.'
  };
}

function buildGraphStates(graph, misconception, isMastery) {
  const states = {};
  for (const node of graph.nodes) {
    if (isMastery) {
      states[node.id] = 'mastered';
    } else if (misconception && node.id === misconception.rootNodeId) {
      states[node.id] = 'misconception';
    } else if (misconception && misconception.impactedNodeIds.includes(node.id)) {
      states[node.id] = 'at-risk';
    } else if (misconception) {
      states[node.id] = 'mastered';
    } else {
      states[node.id] = 'neutral';
    }
  }
  return states;
}

/**
 * 评估同构迁移微测试
 */
export function evaluateTransfer(problemId, selectedOptionId) {
  const problem = PROBLEMS.find((p) => p.id === problemId);
  if (!problem) {
    throw new Error(`Unknown problemId: ${problemId}`);
  }
  const option = problem.transferCheck.options.find((o) => o.id === selectedOptionId);
  if (!option) {
    throw new Error(`Unknown optionId: ${selectedOptionId}`);
  }
  return {
    problemId,
    selectedOptionId,
    passed: Boolean(option.correct),
    feedback: option.feedback
  };
}

/**
 * 实时计算学习评估指标（支撑 Evaluation & Pilot Plan 面板）
 */
export function computeSessionMetrics(history = []) {
  const totalRuns = history.length;
  const divergenceRuns = history.filter((h) => h.status === 'divergence').length;
  const transferAttempts = history.filter((h) => typeof h.transferPassed === 'boolean');
  const transferPasses = transferAttempts.filter((h) => h.transferPassed).length;
  const totalHints = history.reduce((sum, h) => sum + (Number(h.hintsUsed) || 0), 0);
  const masteredProblems = new Set(
    history.filter((h) => h.transferPassed === true).map((h) => h.problemId)
  ).size;

  return {
    totalRuns,
    divergenceRate: totalRuns > 0 ? Math.round((divergenceRuns / totalRuns) * 100) : 0,
    transferAccuracy: transferAttempts.length > 0 ? Math.round((transferPasses / transferAttempts.length) * 100) : null,
    hintToMasteryRatio: masteredProblems > 0 ? Number((totalHints / masteredProblems).toFixed(2)) : totalHints,
    masteredProblems,
    totalCuratedProblems: PROBLEMS.length
  };
}

/**
 * 生成可导出的学情与错因诊断报告（Markdown）
 */
export function buildDiagnosticReport({ history = [], currentDiagnosis = null, generatedAt = new Date().toISOString() }) {
  const metrics = computeSessionMetrics(history);
  const lines = [
    '# TraceMind Diagnostic Brief',
    '',
    `- **Generated**: ${generatedAt}`,
    `- **Privacy Mode**: 100% Client-Side Local Analysis (Zero PII Uploaded)`,
    `- **Reasoning Runs**: ${metrics.totalRuns}`,
    `- **First-Pass Divergence Rate**: ${metrics.divergenceRate}%`,
    `- **Verified Mastery Problems**: ${metrics.masteredProblems} / ${metrics.totalCuratedProblems}`,
    `- **Transfer Check Accuracy**: ${metrics.transferAccuracy === null ? 'Not yet attempted' : `${metrics.transferAccuracy}%`}`,
    `- **Hint-to-Mastery Ratio**: ${metrics.hintToMasteryRatio}`,
    ''
  ];

  if (currentDiagnosis && currentDiagnosis.status !== 'empty') {
    lines.push('## Latest Reasoning X-Ray');
    lines.push(`- **Problem**: ${currentDiagnosis.problemTitle} (${currentDiagnosis.subject})`);
    lines.push(`- **Status**: ${currentDiagnosis.status}`);
    if (currentDiagnosis.misconception) {
      lines.push(`- **Root Misconception**: ${currentDiagnosis.misconception.title}`);
      lines.push(`- **Diagnostic Note**: ${currentDiagnosis.misconception.summary}`);
      lines.push(`- **First Divergence**: Step ${currentDiagnosis.firstDivergenceIndex + 1}`);
    }
    lines.push('');
    lines.push('### Step-by-Step Trace');
    for (const step of currentDiagnosis.stepResults) {
      lines.push(`${step.index + 1}. **[${step.tag}]** ${step.text} — *${step.note}*`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
