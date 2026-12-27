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
    assert.ok(scenario.alternativeRoutes.length >= 2);
    assert.ok(scenario.alternativeRoutes.every(route => route.condition && route.nextTest && route.purpose));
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
  assert.match(html, /id="dm-live-telemetry-grid"/);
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


function createInteractionHarness() {
  const rootHandlers = {};
  const lampHandlers = {};
  const externalHandlers = {};
  const journeyItems = Array.from({ length: 4 }, () => ({
    attributes: {},
    getAttribute(name) { return this.attributes[name] || null; },
    setAttribute(name, value) { this.attributes[name] = value; }
  }));
  const root = {
    innerHTML: '',
    lastFocused: null,
    addEventListener(name, handler) { rootHandlers[name] = handler; },
    querySelector(selector) {
      const self = this;
      return { focus() { self.lastFocused = selector; } };
    },
    scrollIntoView() {}
  };
  const lampGrid = {
    addEventListener(name, handler) { lampHandlers[name] = handler; }
  };
  const tryButton = {
    addEventListener(name, handler) { externalHandlers[name] = handler; }
  };
  const telemetryGrid = { innerHTML: '' };
  const document = {
    getElementById(id) {
      if (id === 'diagnoseMe') return root;
      if (id === 'lampGrid') return lampGrid;
      if (id === 'dm-try-another') return tryButton;
      if (id === 'dm-live-telemetry-grid') return telemetryGrid;
      return null;
    },
    querySelectorAll(selector) {
      return selector === '[data-journey-stage]' ? journeyItems : [];
    }
  };
  const window = { DIAGNOSE_ME_SCENARIOS: scenarios };
  vm.runInNewContext(appSource, { window, document }, { filename: 'diagnose-me.js' });

  function rootClick(selector, attribute, value) {
    const matched = {
      disabled: false,
      getAttribute(name) { return name === attribute ? value : null; }
    };
    const target = {
      closest(query) { return query === selector ? matched : null; }
    };
    rootHandlers.click({ target });
  }

  return { root, rootHandlers, lampHandlers, externalHandlers, journeyItems, telemetryGrid, window, rootClick };
}

test('P0300 interaction completes all four stages in the required order', () => {
  const ui = createInteractionHarness();
  ui.rootClick('[data-scenario-id]', 'data-scenario-id', 'p0300-misfire');
  assert.match(ui.root.innerHTML, /STAGE 1/);
  assert.match(ui.root.innerHTML, /Review diagnostic evidence/);
  assert.match(ui.telemetryGrid.innerHTML, /\+12\.4/);

  ui.rootClick('[data-action]', 'data-action', 'next-evidence');
  assert.equal(ui.window.TraceMethodDiagnoseMe.getState().stage, 1);
  assert.match(ui.root.innerHTML, /STAGE 2/);
  assert.match(ui.root.innerHTML, /STFT Bank 1/);

  ui.rootClick('[data-action]', 'data-action', 'next-evidence');
  assert.equal(ui.window.TraceMethodDiagnoseMe.getState().stage, 2);
  assert.match(ui.root.innerHTML, /STAGE 3/);
  assert.match(ui.root.innerHTML, /Check answer/);
  assert.equal(ui.root.lastFocused, '[data-option-id="a"]');

  ui.rootClick('[data-option-id]', 'data-option-id', 'b');
  ui.rootClick('[data-action]', 'data-action', 'check-answer');
  assert.match(ui.root.innerHTML, /Not the best next test/);
  assert.equal(ui.window.TraceMethodDiagnoseMe.getState().wrongAnswers, 1);

  ui.rootClick('[data-option-id]', 'data-option-id', 'a');
  ui.rootClick('[data-action]', 'data-action', 'check-answer');
  assert.match(ui.root.innerHTML, /Correct selection/);
  assert.match(ui.root.innerHTML, /Idle-sensitive correction pattern observed/);
  assert.match(ui.root.innerHTML, /NEXT TARGETED TEST/);

  ui.rootClick('[data-action]', 'data-action', 'run-next-test');
  assert.match(ui.root.innerHTML, /Required test sequence completed/);
  ui.rootClick('[data-action]', 'data-action', 'view-conclusion');
  assert.equal(ui.window.TraceMethodDiagnoseMe.getState().stage, 3);
  assert.match(ui.root.innerHTML, /Intake manifold gasket leak/);
  assert.match(ui.root.innerHTML, /Post-repair verification/);
  assert.match(ui.root.innerHTML, /What if the tests had not found this fault/);
});

test('P0171 scenario can be selected and completed independently', () => {
  const ui = createInteractionHarness();
  ui.rootClick('[data-scenario-id]', 'data-scenario-id', 'p0171-lean-bank1');
  assert.match(ui.root.innerHTML, /System Too Lean/);
  assert.match(ui.telemetryGrid.innerHTML, /\+19\.5/);
  ui.rootClick('[data-action]', 'data-action', 'next-evidence');
  ui.rootClick('[data-action]', 'data-action', 'next-evidence');
  ui.rootClick('[data-option-id]', 'data-option-id', 'a');
  ui.rootClick('[data-action]', 'data-action', 'check-answer');
  assert.match(ui.root.innerHTML, /Airflow plausible; fuel pressure within this scenario reference/);
  ui.rootClick('[data-action]', 'data-action', 'run-next-test');
  ui.rootClick('[data-action]', 'data-action', 'view-conclusion');
  assert.match(ui.root.innerHTML, /Post-MAF intake duct leak/);
});

test('Try Another Scenario resets the challenge to the scenario picker', () => {
  const ui = createInteractionHarness();
  ui.rootClick('[data-scenario-id]', 'data-scenario-id', 'p0300-misfire');
  ui.externalHandlers.click();
  assert.equal(ui.window.TraceMethodDiagnoseMe.getState().scenarioId, null);
  assert.match(ui.root.innerHTML, /Choose a diagnostic challenge/);
});

test('selecting the MIL warning tile launches the P0300 challenge', () => {
  const ui = createInteractionHarness();
  const lamp = {
    querySelector(selector) {
      return selector === '.code' ? { textContent: 'MIL · ICE' } : null;
    }
  };
  ui.lampHandlers.click({
    target: {
      closest(selector) { return selector === 'button.lamp' ? lamp : null; }
    }
  });
  assert.equal(ui.window.TraceMethodDiagnoseMe.getState().scenarioId, 'p0300-misfire');
  assert.match(ui.root.innerHTML, /Random \/ Multiple Cylinder Misfire/);
});


test('mobile layout places the guided diagnostic challenge before the cockpit', () => {
  assert.match(css, /@media\(max-width:820px\)[\s\S]*?#diagnoseMe\{order:1\}[\s\S]*?\.diagnose-cockpit-column\{order:2\}/);
  assert.match(css, /min-height:48px/);
  assert.match(css, /@media\(max-width:480px\)[\s\S]*?\.dm-telemetry-grid\{grid-template-columns:1fr\}/);
});

test('beginner glossary and professional interpretation guidance are present', () => {
  assert.match(appSource, /plain-English guide/);
  assert.match(appSource, /Short-term fuel trim/);
  assert.match(appSource, /Long-term fuel trim/);
  assert.match(appSource, /Professional interpretation/);
  assert.match(appSource, /OEM test specifications/);
});
