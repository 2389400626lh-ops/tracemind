import test from 'node:test';
import assert from 'node:assert/strict';
import { PROBLEMS } from '../docs/js/problems.mjs';
import {
  parseSteps,
  diagnoseTrace,
  diagnoseCustomTrace,
  evaluateTransfer,
  computeSessionMetrics,
  buildDiagnosticReport
} from '../docs/js/engine.mjs';

test('parseSteps strips numbering and blank lines cleanly', () => {
  const parsed = parseSteps('1. First step\n\nStep 2: Second step\n- Third step');
  assert.deepEqual(parsed, ['First step', 'Second step', 'Third step']);
});

test('diagnoseTrace isolates first divergence on flawed calculus chain-rule trace', () => {
  const calc = PROBLEMS.find((p) => p.id === 'calc-chain-rule');
  const res = diagnoseTrace(calc.id, calc.flawedSample);
  assert.equal(res.status, 'divergence');
  assert.equal(res.firstDivergenceIndex, 1);
  assert.equal(res.misconception.id, 'missing-inner-derivative');
  assert.equal(res.stepResults[0].status, 'valid');
  assert.equal(res.stepResults[1].status, 'divergence');
  assert.equal(res.stepResults[2].status, 'downstream');
  assert.equal(res.graphStates['chain-rule'], 'misconception');
  assert.equal(res.scaffolding.length, 3);
  assert.equal(res.readyForTransfer, false);
});

test('diagnoseTrace unlocks transfer check on mastery trace across all curated problems', () => {
  for (const problem of PROBLEMS) {
    const flawed = diagnoseTrace(problem.id, problem.flawedSample);
    assert.equal(flawed.status, 'divergence', `${problem.id} flawedSample should trigger divergence`);

    const mastery = diagnoseTrace(problem.id, problem.masterySample);
    assert.equal(mastery.status, 'mastery-candidate', `${problem.id} masterySample should pass`);
    assert.equal(mastery.readyForTransfer, true);
    assert.equal(mastery.misconception, null);
  }
});

test('diagnoseCustomTrace flags unjustified leap and zero-division assumptions', () => {
  const leap = diagnoseCustomTrace({
    title: 'Algebra Check',
    domain: 'Algebra',
    steps: [
      'Start with x² = x.',
      'Divide both sides by x to simplify.',
      'Obviously x = 1 is the only solution.'
    ]
  });
  assert.equal(leap.status, 'divergence');
  assert.equal(leap.misconception.id, 'unjustified-leap');

  const divZero = diagnoseCustomTrace({
    title: 'Domain Check',
    domain: 'Algebra',
    steps: [
      'Start with x² = x.',
      'Divide both sides by x to obtain x = 1.'
    ]
  });
  assert.equal(divZero.status, 'divergence');
  assert.equal(divZero.misconception.id, 'division-domain-gap');
});

test('evaluateTransfer distinguishes correct transfer from misconception distractor', () => {
  const wrong = evaluateTransfer('prob-bayes-inversion', 'a');
  assert.equal(wrong.passed, false);

  const right = evaluateTransfer('prob-bayes-inversion', 'b');
  assert.equal(right.passed, true);
});

test('computeSessionMetrics and buildDiagnosticReport produce consistent telemetry', () => {
  const history = [
    { problemId: 'calc-chain-rule', status: 'divergence', hintsUsed: 2 },
    { problemId: 'calc-chain-rule', status: 'mastery-candidate', hintsUsed: 0, transferPassed: true },
    { problemId: 'cs-binary-search', status: 'divergence', hintsUsed: 1, transferPassed: false }
  ];
  const metrics = computeSessionMetrics(history);
  assert.equal(metrics.totalRuns, 3);
  assert.equal(metrics.divergenceRate, 67);
  assert.equal(metrics.transferAccuracy, 50);
  assert.equal(metrics.masteredProblems, 1);
  assert.equal(metrics.hintToMasteryRatio, 3);

  const diag = diagnoseTrace('calc-chain-rule', PROBLEMS[0].flawedSample);
  const report = buildDiagnosticReport({ history, currentDiagnosis: diag, generatedAt: '2026-12-14T00:00:00Z' });
  assert.match(report, /TraceMind Diagnostic Brief/);
  assert.match(report, /Chain Rule Inner-Derivative Omission/);
  assert.match(report, /First Divergence/);
});
