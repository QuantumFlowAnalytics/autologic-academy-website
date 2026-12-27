/* TraceMethod Diagnose Me! — isolated customer interaction module.
 * No dependencies. Reads scenario content from diagnose-me-data.js.
 */
(function (global) {
  'use strict';

  const scenarios = global.DIAGNOSE_ME_SCENARIOS;
  const root = document.getElementById('diagnoseMe');
  if (!root || !Array.isArray(scenarios) || !scenarios.length) return;

  const state = {
    scenarioId: null,
    stage: 0,
    selectedOptionId: null,
    completedTestIds: [],
    feedback: null,
    wrongAnswers: 0,
    started: false
  };

  const escapeHtml = function (value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (character) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character];
    });
  };

  const currentScenario = function () {
    return scenarios.find(function (scenario) { return scenario.id === state.scenarioId; }) || null;
  };

  const button = function (label, action, className, disabled) {
    return '<button type="button" class="' + (className || 'dm-button') + '" data-action="' + escapeHtml(action) + '"' +
      (disabled ? ' disabled' : '') + '>' + label + '</button>';
  };

  const list = function (items) {
    return '<ul class="dm-list">' + items.map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; }).join('') + '</ul>';
  };

  const renderProgress = function () {
    const labels = ['Choose a warning', 'Review evidence', 'Select a test', 'See explanation'];
    return '<ol class="dm-progress" aria-label="Diagnostic challenge progress">' +
      labels.map(function (label, index) {
        const status = index < state.stage ? 'complete' : index === state.stage ? 'current' : 'upcoming';
        return '<li class="dm-progress-step ' + status + '" aria-current="' + (index === state.stage ? 'step' : 'false') + '">' +
          '<span class="dm-step-number">' + (index + 1) + '</span><span>' + label + '</span></li>';
      }).join('') + '</ol>';
  };

  const renderScenarioPicker = function () {
    return '<div class="dm-intro"><p class="dm-kicker">STAGE 1 · IDENTIFY THE FAULT</p>' +
      '<h3>Choose a diagnostic challenge</h3>' +
      '<p>Select a scenario to begin. TraceMethod will guide you through the complaint, evidence, test selection and conclusion. You can work through the plain-English explanation first, then open the technical details as your confidence grows.</p></div>' +
      '<div class="dm-pro-note"><strong>For every level:</strong> You do not need to know the answer in advance. Follow the evidence, choose a test and learn why it is appropriate. Professionals can inspect the measurement interpretation, test rationale and alternative diagnostic routes.</div>' +
      '<div class="dm-scenario-list">' + scenarios.map(function (scenario) {
        return '<button type="button" class="dm-scenario-choice" data-scenario-id="' + escapeHtml(scenario.id) + '">' +
          '<span class="dm-scenario-code">' + escapeHtml(scenario.targetIndicator.dtc) + '</span>' +
          '<span class="dm-scenario-title">' + escapeHtml(scenario.title) + '</span>' +
          '<span class="dm-scenario-meta">' + escapeHtml(scenario.difficulty) + ' · ' + escapeHtml(scenario.system) + '</span>' +
          '<span class="dm-scenario-arrow" aria-hidden="true">›</span></button>';
      }).join('') + '</div>';
  };

  const renderStageOne = function (scenario) {
    return '<div class="dm-intro"><p class="dm-kicker">STAGE 1 · IDENTIFY THE FAULT</p>' +
      '<h3>' + escapeHtml(scenario.title) + '</h3>' +
      '<p class="dm-lead">' + escapeHtml(scenario.customerComplaint) + '</p></div>' +
      '<div class="dm-fault-banner"><span class="dm-warning-symbol" aria-hidden="true">⚠</span><div><strong>' +
      escapeHtml(scenario.targetIndicator.label) + ' · ' + escapeHtml(scenario.targetIndicator.dtc) +
      '</strong><span>' + escapeHtml(scenario.targetIndicator.description) + '</span></div></div>' +
      '<div class="dm-profile"><span>TRAINING VEHICLE</span><strong>' + escapeHtml(scenario.vehicle.profile) +
      '</strong><small>' + escapeHtml(scenario.vehicle.applicability) + '</small></div>' +
      '<div class="dm-dtc-list">' + scenario.dtcs.map(function (dtc) {
        return '<div class="dm-dtc-row"><strong>' + escapeHtml(dtc.code) + '</strong><span>' +
          escapeHtml(dtc.description) + '</span><em>' + escapeHtml(dtc.status) + '</em></div>';
      }).join('') + '</div>' +
      '<p class="dm-guidance">Your task is to establish why the warning is present. The code identifies the system-level fault; it does not, by itself, identify a failed component.</p>' +
      button('Review diagnostic evidence <span aria-hidden="true">→</span>', 'next-evidence', 'dm-button dm-button-primary');
  };

  const renderStageTwo = function (scenario) {
    return '<div class="dm-intro"><p class="dm-kicker">STAGE 2 · REVIEW THE EVIDENCE</p>' +
      '<h3>What is the vehicle telling us?</h3><p>Review the measurements before choosing a test. Values below belong to this simulated training case.</p></div>' +
      '<div class="dm-condition-grid">' + scenario.operatingConditions.map(function (item) {
        return '<div class="dm-condition"><span>' + escapeHtml(item.label) + '</span><strong>' + escapeHtml(item.value) +
          '</strong><small>' + escapeHtml(item.note) + '</small></div>';
      }).join('') + '</div>' +
      '<div class="dm-section-heading">Live diagnostic measurements <span>SIMULATED DATA</span></div>' +
      '<div class="dm-telemetry-grid">' + scenario.telemetry.map(function (item) {
        return '<details class="dm-reading"><summary><span>' + escapeHtml(item.label) + '</span><strong>' +
          escapeHtml(item.value) + ' <small>' + escapeHtml(item.unit) + '</small></strong></summary>' +
          '<p>' + escapeHtml(item.interpretation) + '</p><small class="dm-source">Source: ' + escapeHtml(item.source) +
          (item.observationWindow ? ' · Observation window: ' + escapeHtml(item.observationWindow) : '') + '</small></details>';
      }).join('') + '</div>' +
      '<details class="dm-glossary"><summary>New to these measurements? Open the plain-English guide</summary>' +
      '<p><strong>RPM:</strong> Engine speed, measured in revolutions per minute.</p>' +
      '<p><strong>Coolant temperature:</strong> The measured engine-coolant temperature. Check warm-up state before comparing readings.</p>' +
      '<p><strong>Calculated load:</strong> The ECU estimate of engine load; it is not a direct torque measurement.</p>' +
      '<p><strong>STFT:</strong> Short-term fuel trim — the ECU’s immediate correction to fuelling.</p>' +
      '<p><strong>LTFT:</strong> Long-term fuel trim — the learned/adaptive fuelling correction.</p>' +
      '<p><strong>O2 / lambda sensor:</strong> An exhaust sensor used by the ECU to assess mixture. Sensor type and control strategy determine how its signal should be interpreted.</p>' +
      '<p><strong>Misfire count:</strong> Events detected by the ECU misfire monitor during the stated capture window. Counts are not automatically comparable between vehicles or scan tools.</p>' +
      '</details>' +
      '<div class="dm-pro-note"><strong>Professional interpretation:</strong> Compare like-for-like operating conditions, confirm sensor type and ECU strategy, use OEM test specifications, and treat fuel trims and DTCs as evidence rather than component verdicts.</div>' +
      '<div class="dm-evidence"><h4>Evidence summary</h4><p>' + escapeHtml(scenario.evidenceSummary) + '</p></div>' +
      '<div class="dm-section-heading">Possible explanations <span>NOT YET CONFIRMED</span></div>' +
      '<div class="dm-hypotheses">' + scenario.hypotheses.map(function (item) {
        return '<details class="dm-hypothesis"><summary><strong>' + escapeHtml(item.title) + '</strong><span>' +
          escapeHtml(item.position) + '</span></summary><p><b>Supporting evidence:</b> ' + escapeHtml(item.supports) +
          '</p><p><b>Evidence still needed / limitations:</b> ' + escapeHtml(item.against) + '</p></details>';
      }).join('') + '</div>' +
      '<div class="dm-cautions"><h4>Interpretation limits</h4>' + list(scenario.evidenceCautions) + '</div>' +
      button('Choose a diagnostic test <span aria-hidden="true">→</span>', 'next-evidence', 'dm-button dm-button-primary');
  };

  const renderTestResult = function (test, index) {
    const result = test.result;
    return '<article class="dm-test-result"><div class="dm-test-result-head"><span>TEST ' + (index + 1) +
      ' COMPLETED · SIMULATED RESULT</span><h4>' + escapeHtml(result.title) + '</h4></div>' +
      '<p class="dm-test-purpose"><b>Purpose:</b> ' + escapeHtml(test.purpose) + '</p>' +
      '<p class="dm-test-purpose"><b>Equipment:</b> ' + escapeHtml(test.equipment) + '</p>' +
      '<div class="dm-test-procedure"><b>Procedure performed</b>' + list(test.procedure) + '</div>' +
      '<div class="dm-result-readings">' + result.readings.map(function (reading) {
        return '<div><span>' + escapeHtml(reading.label) + '</span><strong>' + escapeHtml(reading.value) + '</strong></div>';
      }).join('') + '</div><p>' + escapeHtml(result.interpretation) + '</p>' +
      '<div class="dm-outcome"><b>Finding:</b> ' + escapeHtml(result.outcome) + '</div></article>';
  };

  const renderStageThree = function (scenario) {
    const completed = state.completedTestIds.map(function (id) {
      return scenario.testSequence.find(function (test) { return test.id === id; });
    }).filter(Boolean);

    if (!completed.length) {
      const question = scenario.firstQuestion;
      return '<div class="dm-intro"><p class="dm-kicker">STAGE 3 · INVESTIGATE</p><h3>Choose the next diagnostic test</h3>' +
        '<p>' + escapeHtml(question.instruction) + '</p></div><div class="dm-question"><h4>' +
        escapeHtml(question.prompt) + '</h4><div class="dm-options">' +
        question.options.map(function (option) {
          return '<button type="button" class="dm-option ' + (state.selectedOptionId === option.id ? 'selected' : '') +
            '" data-option-id="' + escapeHtml(option.id) + '" aria-pressed="' + (state.selectedOptionId === option.id) + '">' +
            '<span class="dm-option-letter">' + escapeHtml(option.id.toUpperCase()) + '</span><span>' +
            escapeHtml(option.text) + '</span></button>';
        }).join('') + '</div></div>' +
        (state.feedback ? '<div class="dm-feedback ' + (state.feedback.correct ? 'positive' : 'needs-review') +
          '" role="status"><strong>' + (state.feedback.correct ? 'Correct selection' : 'Not the best next test') +
          '</strong><p>' + escapeHtml(state.feedback.text) + '</p></div>' : '') +
        '<div class="dm-test-method"><h4>What happens next?</h4><p>When you select the most appropriate test, TraceMethod will show the simulated procedure, measurements and interpretation. You will then perform a follow-up test before reaching a conclusion.</p></div>' +
        button('Check answer <span aria-hidden="true">→</span>', 'check-answer', 'dm-button dm-button-primary', !state.selectedOptionId);
    }

    let output = '<div class="dm-intro"><p class="dm-kicker">STAGE 3 · INVESTIGATE</p><h3>Diagnostic test sequence</h3>' +
      '<p>Read each result carefully. A screening result supports or weakens a hypothesis; it does not automatically prove a root cause.</p></div>';
    if (state.feedback && state.feedback.correct) {
      output += '<div class="dm-feedback positive" role="status"><strong>Correct selection</strong><p>' +
        escapeHtml(state.feedback.text) + '</p></div>';
    }
    completed.forEach(function (test, index) { output += renderTestResult(test, index); });

    if (completed.length < scenario.testSequence.length) {
      const nextTest = scenario.testSequence[completed.length];
      output += '<article class="dm-next-test"><span class="dm-kicker">NEXT TARGETED TEST</span><h4>' +
        escapeHtml(nextTest.title) + '</h4><p><b>Purpose:</b> ' + escapeHtml(nextTest.purpose) +
        '</p><p><b>Equipment:</b> ' + escapeHtml(nextTest.equipment) + '</p><h5>Procedure</h5>' +
        list(nextTest.procedure) + button('Run simulated test <span aria-hidden="true">→</span>', 'run-next-test', 'dm-button dm-button-primary');
    } else {
      output += '<div class="dm-feedback positive" role="status"><strong>Required test sequence completed</strong>' +
        '<p>All prescribed simulated tests have returned results. Review the evidence and proceed to the conclusion.</p></div>' +
        button('View diagnostic conclusion <span aria-hidden="true">→</span>', 'view-conclusion', 'dm-button dm-button-primary');
    }
    return output;
  };

  const renderStageFour = function (scenario) {
    const score = Math.max(0, 100 - (state.wrongAnswers * 20));
    return '<div class="dm-intro"><p class="dm-kicker">STAGE 4 · CONCLUDE AND VERIFY</p>' +
      '<h3>Diagnostic conclusion</h3><p>The conclusion below is based on the completed simulated tests, not on the DTC alone.</p></div>' +
      '<div class="dm-conclusion"><span class="dm-verified-label">SIMULATED TEST SEQUENCE · VERIFIED OUTCOME</span><h4>' +
      escapeHtml(scenario.conclusion.title) + '</h4><p>' + escapeHtml(scenario.conclusion.explanation) +
      '</p><small>' + escapeHtml(scenario.conclusion.status) + '</small></div>' +
      '<div class="dm-section-heading">Repair action</div><div class="dm-repair"><p>' +
      escapeHtml(scenario.repair.action) + '</p><h4>Post-repair verification</h4>' + list(scenario.repair.verification) +
      '<div class="dm-post-repair">' + scenario.repair.postRepair.map(function (item) {
        return '<div><span>' + escapeHtml(item.label) + '</span><strong>' + escapeHtml(item.value) + '</strong></div>';
      }).join('') + '</div></div>' +
      '<div class="dm-cautions"><h4>Important limitation</h4><p>' + escapeHtml(scenario.conclusion.limitations) + '</p></div>' +
      '<details class="dm-alt-routes"><summary>What if the tests had not found this fault?</summary>' +
      '<p>These are the next evidence-led routes if the simulated findings differ. They are not tests performed in the successful path above.</p>' +
      scenario.alternativeRoutes.map(function (route) {
        return '<article><h5>' + escapeHtml(route.title) + '</h5><p><b>Condition:</b> ' +
          escapeHtml(route.condition) + '</p><p><b>Next investigation:</b> ' + escapeHtml(route.nextTest) +
          '</p><p><b>Purpose:</b> ' + escapeHtml(route.purpose) + '</p></article>';
      }).join('') + '</details>' +
      '<div class="dm-learning"><h4>What you have learned</h4>' + list(scenario.learningObjectives) + '</div>' +
      '<div class="dm-score"><span>Challenge result</span><strong>' + score + '/100</strong><small>' +
      (state.wrongAnswers ? state.wrongAnswers + ' incorrect selection(s) reviewed' : 'First-choice diagnostic selection') + '</small></div>' +
      button('Try another scenario', 'another-scenario', 'dm-button dm-button-primary') +
      button('Restart this scenario', 'restart-scenario', 'dm-button dm-button-secondary');
  };

  const render = function (focusSelector) {
    const scenario = currentScenario();
    let content = '';
    if (state.stage === 0) content = scenario ? renderStageOne(scenario) : renderScenarioPicker();
    if (state.stage === 1 && scenario) content = renderStageTwo(scenario);
    if (state.stage === 2 && scenario) content = renderStageThree(scenario);
    if (state.stage === 3 && scenario) content = renderStageFour(scenario);

    root.innerHTML =
      '<div class="dm-panel-header"><div><span class="dm-brand-kicker">TRACEMETHOD INTERACTIVE LEARNING</span>' +
      '<h2>Diagnose Me!</h2><p>Work through a real-world style diagnostic challenge.</p></div>' +
      '<span class="dm-stage-badge">Step ' + (state.stage + 1) + ' of 4</span></div>' +
      renderProgress() +
      '<div class="dm-stage-content" id="dm-stage-content" aria-live="polite" aria-atomic="false">' + content + '</div>' +
      (state.stage > 0 ? '<div class="dm-navigation">' + button('← Back', 'back', 'dm-button dm-button-secondary') + '</div>' : '') +
      '<p class="dm-simulation-note">SIMULATED TRAINING DATA — NOT CONNECTED TO A VEHICLE</p>';
    const telemetryGrid = document.getElementById('dm-live-telemetry-grid');
    if (telemetryGrid) {
      telemetryGrid.innerHTML = scenario
        ? scenario.telemetry.slice(0, 6).map(function (item) {
            return '<div class="dm-live-reading"><span>' + escapeHtml(item.label) + '</span><strong>' +
              escapeHtml(item.value) + ' ' + escapeHtml(item.unit) + '</strong></div>';
          }).join('')
        : '<p class="dm-live-empty">Choose a diagnostic scenario to load its simulated measurements.</p>';
    }
    const journey = document.querySelectorAll('[data-journey-stage]');
    journey.forEach(function (item) {
      const index = Number(item.getAttribute('data-journey-stage'));
      item.setAttribute('data-state', index < state.stage ? 'complete' : index === state.stage ? 'current' : 'upcoming');
    });
    if (focusSelector && typeof root.querySelector === 'function') {
      const focusTarget = root.querySelector(focusSelector);
      if (focusTarget && typeof focusTarget.focus === 'function') focusTarget.focus();
    }
  };

  const chooseScenario = function (id) {
    if (!scenarios.some(function (scenario) { return scenario.id === id; })) return;
    state.scenarioId = id;
    state.stage = 0;
    state.selectedOptionId = null;
    state.completedTestIds = [];
    state.feedback = null;
    state.wrongAnswers = 0;
    state.started = true;
    render('[data-action="next-evidence"]');
  };

  const checkAnswer = function () {
    const scenario = currentScenario();
    if (!scenario || !state.selectedOptionId) return;
    const option = scenario.firstQuestion.options.find(function (item) { return item.id === state.selectedOptionId; });
    if (!option) return;
    if (!option.correct) {
      state.wrongAnswers += 1;
      state.feedback = { correct: false, text: option.feedback };
      render('[data-action="check-answer"]');
      return;
    }
    state.feedback = { correct: true, text: option.feedback };
    const firstTest = scenario.testSequence[0];
    if (firstTest) state.completedTestIds = [firstTest.id];
    render('[data-action="run-next-test"]');
  };

  const runNextTest = function () {
    const scenario = currentScenario();
    if (!scenario) return;
    const nextTest = scenario.testSequence[state.completedTestIds.length];
    if (!nextTest) return;
    state.completedTestIds.push(nextTest.id);
    state.feedback = null;
    const focusTarget = state.completedTestIds.length < scenario.testSequence.length
      ? '[data-action="run-next-test"]'
      : '[data-action="view-conclusion"]';
    render(focusTarget);
  };

  root.addEventListener('click', function (event) {
    const scenarioButton = event.target.closest('[data-scenario-id]');
    if (scenarioButton) {
      chooseScenario(scenarioButton.getAttribute('data-scenario-id'));
      return;
    }
    const optionButton = event.target.closest('[data-option-id]');
    if (optionButton) {
      state.selectedOptionId = optionButton.getAttribute('data-option-id');
      state.feedback = null;
      render('[data-option-id="' + state.selectedOptionId + '"]');
      return;
    }
    const actionButton = event.target.closest('[data-action]');
    if (!actionButton || actionButton.disabled) return;
    const action = actionButton.getAttribute('data-action');
    if (action === 'check-answer') checkAnswer();
    else if (action === 'next-evidence') {
      if (currentScenario() && state.stage < 2) { state.stage += 1; state.selectedOptionId = null; state.feedback = null; render(state.stage === 2 ? '[data-option-id="a"]' : '[data-action="next-evidence"]'); }
    }
    else if (action === 'run-next-test') runNextTest();
    else if (action === 'view-conclusion') {
      const scenario = currentScenario();
      if (scenario && state.completedTestIds.length === scenario.testSequence.length) {
        state.stage = 3;
        render('[data-action="back"]');
      }
    } else if (action === 'back') {
      if (state.stage > 0) {
        const scenarioForBack = currentScenario();
        state.stage -= 1;
        const focusTarget = state.stage === 2 && scenarioForBack && state.completedTestIds.length === scenarioForBack.testSequence.length
          ? '[data-action="view-conclusion"]'
          : state.stage === 2 ? '[data-action="check-answer"]' : '[data-action="next-evidence"]';
        render(focusTarget);
      }
    } else if (action === 'another-scenario') {
      state.scenarioId = null;
      state.stage = 0;
      state.selectedOptionId = null;
      state.completedTestIds = [];
      state.feedback = null;
      state.wrongAnswers = 0;
      render('[data-scenario-id]');
    } else if (action === 'restart-scenario') {
      const id = state.scenarioId;
      chooseScenario(id);
    }
  });

  const lampGrid = document.getElementById('lampGrid');
  if (lampGrid) {
    lampGrid.addEventListener('click', function (event) {
      const lamp = event.target.closest('button.lamp');
      if (!lamp) return;
      const codeNode = lamp.querySelector('.code');
      const code = codeNode ? codeNode.textContent.split('·')[0].trim() : '';
      if (code === 'MIL') {
        chooseScenario('p0300-misfire');
        root.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  const tryAnotherButton = document.getElementById('dm-try-another');
  if (tryAnotherButton) {
    tryAnotherButton.addEventListener('click', function () {
      state.scenarioId = null;
      state.stage = 0;
      state.selectedOptionId = null;
      state.completedTestIds = [];
      state.feedback = null;
      state.wrongAnswers = 0;
      render('[data-scenario-id]');
      root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  render();
  global.TraceMethodDiagnoseMe = Object.freeze({
    reset: function () {
      state.scenarioId = null;
      state.stage = 0;
      state.selectedOptionId = null;
      state.completedTestIds = [];
      state.feedback = null;
      state.wrongAnswers = 0;
      render('[data-scenario-id]');
    },
    getState: function () {
      return {
        scenarioId: state.scenarioId,
        stage: state.stage,
        completedTestIds: state.completedTestIds.slice(),
        wrongAnswers: state.wrongAnswers
      };
    }
  });
})(window);
