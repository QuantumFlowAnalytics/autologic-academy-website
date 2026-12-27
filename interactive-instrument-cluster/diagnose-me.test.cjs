'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const base = __dirname;
const html = fs.readFileSync(path.join(base, 'index.html'), 'utf8');
const dataSource = fs.readFileSync(path.join(base, 'diagnose-me-data.js'), 'utf8');
const appSource = fs.readFileSync(path.join(base, 'diagnose-me.js'), 'utf8');
const css = fs.readFileSync(path.join(base, 'diagnose-me.css'), 'utf8');

const sandbox = { window: {} };
vm.runInNewContext(dataSource, sandbox, { filename: 'diagnose-me-data.js' });
const scenarios = sandbox.window.DIAGNOSE_ME_SCENARIOS;

test('scenario data loads and contains the two initial training cases', () => {
  assert.ok(Array.isArray(scenarios));
  assert.deepEqual(Array.from(scenarios, scenario => scenario.id).sort(), [
    'p0171-lean-bank1',
    'p0300-misfire'
  ]);
});

test('each scenario has a unique identifier and matching warning/DTC identity', () => {
  const ids = scenarios.map(scenario => scenario.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const scenario of scenarios) {
    assert.ok(scenario.title);
    assert.ok(scenario.vehicle.profile);
    assert.ok(scenario.customerComplaint);
    assert.equal(scenario.targetIndicator.clusterCode, 'MIL');
    assert.ok(scenario.dtcs.some(dtc => dtc.code === scenario.targetIndicator.dtc));
    assert.ok(scenario.evidenceSummary);
    assert.ok(scenario.evidenceCautions.length >= 2);
  }
});

test('each first-stage question has four unique options and exactly one correct answer', () => {
  for (const scenario of scenarios) {
    const options = scenario.firstQuestion.options;
    assert.equal(options.length, 4, scenario.id);
    assert.equal(new Set(options.map(option => option.id)).size, 4, scenario.id);
    assert.equal(options.filter(option => option.correct).length, 1, scenario.id);
    assert.ok(options.every(option => option.text && option.feedback), scenario.id);
  }
});

test('each diagnostic test has a procedure, result and valid next-test link', () => {
  for (const scenario of scenarios) {
    const tests = scenario.testSequence;
    assert.ok(tests.length >= 2, scenario.id);
    const testIds = tests.map(item => item.id);
    assert.equal(new Set(testIds).size, testIds.length, scenario.id);
    tests.forEach((item, index) => {
      assert.ok(item.title && item.purpose && item.equipment, item.id);
      assert.ok(item.procedure.length >= 2, item.id);
      assert.ok(item.result.title && item.result.interpretation && item.result.outcome, item.id);
      assert.ok(item.result.readings.length >= 1, item.id);
      const expectedNext = tests[index + 1] ? tests[index + 1].id : null;
      assert.equal(item.result.nextTestId, expectedNext, item.id);
    });
  }
});

test('P0300 misfire counts include all cylinders and an explicit observation window', () => {
  const scenario = scenarios.find(item => item.id === 'p0300-misfire');
  const counters = scenario.telemetry.filter(item => item.id.startsWith('misfire-cyl'));
  assert.equal(counters.length, 4);
  assert.ok(counters.every(item => item.observationWindow === '10-second warm-idle capture'));
});

test('each scenario contains repair verification, conclusion and learning objectives', () => {
  for (const scenario of scenarios) {
    assert.ok(scenario.repair.action);
    assert.ok(scenario.repair.verification.length >= 3);
    assert.ok(scenario.repair.postRepair.length >= 2);
    assert.ok(scenario.conclusion.title);
    assert.ok(scenario.conclusion.explanation);
    assert.ok(scenario.conclusion.limitations);
    assert.ok(scenario.learningObjectives.length >= 3);
  }
});

test('cockpit integration references the original V21 fascia and all three local modules', () => {
  assert.match(html, /src="fascia-v21\.png"/);
  assert.match(html, /href="diagnose-me\.css"/);
  assert.match(html, /src="diagnose-me-data\.js"/);
  assert.match(html, /src="diagnose-me\.js"/);
  assert.match(html, /id="diagnoseMe"/);
  assert.match(html, /class="diagnose-layout"/);
  assert.match(html, /id="dm-journey-strip"/);
  assert.match(html, /id="dm-try-another"/);
});

test('the new layout has mobile breakpoints and reduced-motion support', () => {
  assert.match(css, /@media\(max-width:820px\)/);
  assert.match(css, /@media\(max-width:480px\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test('interactive module is isolated and includes required progression controls', () => {
  assert.match(appSource, /next-evidence/);
  assert.match(appSource, /check-answer/);
  assert.match(appSource, /run-next-test/);
  assert.match(appSource, /view-conclusion/);
  assert.match(appSource, /another-scenario/);
  assert.match(appSource, /aria-pressed/);
  assert.match(appSource, /SIMULATED TRAINING DATA/);
});
