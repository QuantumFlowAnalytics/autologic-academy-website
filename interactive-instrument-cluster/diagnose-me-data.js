/* TraceMethod Diagnose Me! — scenario data, version 1.0
 * All readings and test outcomes below are illustrative SIMULATED training data.
 * They are not OEM specifications and must not be used to diagnose a real vehicle.
 */
(function (global) {
  'use strict';

  const scenarios = [
    {
      id: 'p0300-misfire',
      title: 'Random / Multiple Cylinder Misfire',
      shortTitle: 'P0300 · Random misfire',
      difficulty: 'Intermediate',
      system: 'Engine management',
      vehicle: {
        profile: 'Generic 2.0 L naturally aspirated petrol · inline-four',
        applicability: 'Illustrative training vehicle only; not an OEM-specific procedure.',
        powertrain: 'ICE',
        cylinders: 4
      },
      customerComplaint: 'The driver reports an uneven idle and occasional hesitation when pulling away. The amber malfunction indicator lamp is illuminated.',
      targetIndicator: {
        id: 'mil-check-engine',
        clusterCode: 'MIL',
        label: 'Check Engine (MIL)',
        dtc: 'P0300',
        description: 'The engine control module has stored a random/multiple-cylinder misfire code.'
      },
      dtcs: [
        { code: 'P0300', description: 'Random / Multiple Cylinder Misfire Detected', module: 'ECM', status: 'Current / stored', meaning: 'The misfire monitor has detected misfire activity that does not identify a single cylinder as the only affected cylinder.' }
      ],
      operatingConditions: [
        { label: 'Engine speed', value: '820 RPM', note: 'Warm idle' },
        { label: 'Coolant temperature', value: '92 °C', note: 'Engine at operating temperature in this scenario' },
        { label: 'Calculated load', value: '18%', note: 'At the recorded idle condition' },
        { label: 'System voltage', value: '14.1 V', note: 'Charging system simulation value' }
      ],
      telemetry: [
        { id: 'rpm', label: 'Engine speed', value: '820', unit: 'RPM', interpretation: 'Warm idle speed for this training scenario.', source: 'Simulated ECM parameter' },
        { id: 'coolant', label: 'Coolant temperature', value: '92', unit: '°C', interpretation: 'The engine is represented as fully warm.', source: 'Simulated ECM parameter' },
        { id: 'load', label: 'Calculated load', value: '18', unit: '%', interpretation: 'Low calculated load at the recorded operating point.', source: 'Simulated ECM parameter' },
        { id: 'stft-b1', label: 'STFT Bank 1', value: '+12.4', unit: '%', interpretation: 'The ECU is applying positive short-term fuel correction. This is a clue, not proof of an intake leak.', source: 'Simulated ECM parameter' },
        { id: 'ltft-b1', label: 'LTFT Bank 1', value: '+14.8', unit: '%', interpretation: 'The learned fuel correction is positive. Consider operating history and adaptation before interpreting it.', source: 'Simulated ECM parameter' },
        { id: 'o2-b1s1', label: 'Upstream O2 B1S1', value: '0.12–0.84', unit: 'V', interpretation: 'A switching range is plausible for a conventional narrowband zirconia sensor in closed loop. Activity alone does not prove accuracy.', source: 'Simulated narrowband sensor signal' },
        { id: 'misfire-cyl1', label: 'Cylinder 1 misfire count', value: '2', unit: 'counts', observationWindow: '10-second warm-idle capture', interpretation: 'Lower count than cylinders 2 and 3 in this illustrative observation window. The vehicle-specific monitor strategy still governs interpretation.', source: 'Simulated ECM misfire monitor' },
        { id: 'misfire-cyl2', label: 'Cylinder 2 misfire count', value: '18', unit: 'counts', observationWindow: '10-second warm-idle capture', interpretation: 'Higher count than cylinders 1 and 4 in this illustrative observation window. The time window and monitor strategy matter.', source: 'Simulated ECM misfire monitor' },
        { id: 'misfire-cyl3', label: 'Cylinder 3 misfire count', value: '14', unit: 'counts', observationWindow: '10-second warm-idle capture', interpretation: 'Higher count than cylinders 1 and 4 in this illustrative observation window. This does not by itself prove a shared cause.', source: 'Simulated ECM misfire monitor' },
        { id: 'misfire-cyl4', label: 'Cylinder 4 misfire count', value: '1', unit: 'counts', observationWindow: '10-second warm-idle capture', interpretation: 'Lower count than cylinders 2 and 3 in this illustrative observation window. The vehicle-specific monitor strategy still governs interpretation.', source: 'Simulated ECM misfire monitor' }
      ],
      evidenceSummary: 'Misfire activity is concentrated on cylinders 2 and 3 in the illustrative capture. Both short- and long-term fuel corrections are positive at warm idle. The upstream narrowband oxygen-sensor signal is active, but that does not establish sensor accuracy or prove the cause of the misfire.',
      evidenceCautions: [
        'Misfire counts must be interpreted with their observation interval, engine speed and the vehicle-specific monitor strategy.',
        'A misfire can leave excess oxygen in the exhaust and influence fuel-trim interpretation.',
        'Positive fuel trims indicate fuel correction in the adding-fuel direction; they do not identify the cause.',
        'A narrowband sensor switching pattern demonstrates activity, not definitive accuracy.'
      ],
      hypotheses: [
        { id: 'unmetered-air', title: 'Unmetered air / intake leak', position: 'Leading hypothesis to investigate', supports: 'Positive fuel correction at idle and an idle-sensitive pattern would support an air leak downstream of the airflow measurement point.', against: 'No physical leak has yet been demonstrated. Fuel trims alone are insufficient.', status: 'Unconfirmed' },
        { id: 'ignition', title: 'Ignition fault affecting one or more cylinders', position: 'Alternative hypothesis', supports: 'Misfire counts can result from weak ignition, plug condition, coil faults or poor electrical supply.', against: 'No ignition component test has yet been completed.', status: 'Unconfirmed' },
        { id: 'fuel-delivery', title: 'Fuel delivery or injector fault', position: 'Alternative hypothesis', supports: 'Insufficient delivery or injector imbalance can cause lean operation and misfire.', against: 'Fuel pressure, delivery and injector balance have not yet been measured.', status: 'Unconfirmed' },
        { id: 'mechanical', title: 'Mechanical condition / valve sealing', position: 'Alternative hypothesis', supports: 'Low compression, valve leakage or a mechanical timing issue can produce cylinder-specific misfire.', against: 'No compression or leak-down evidence is available yet.', status: 'Unconfirmed' }
      ],
      firstQuestion: {
        prompt: 'What is the most useful next screening test with the evidence currently available?',
        instruction: 'Choose the test that helps distinguish an idle-sensitive air leak from other causes before replacing components.',
        options: [
          { id: 'a', text: 'Compare fuel trims at warm idle and a steady raised RPM (approximately 2,500 RPM)', correct: true, feedback: 'Correct. Comparing correction at two controlled operating points can reveal whether the positive correction is strongest at idle. It is a screening test, not confirmation of a leak.' },
          { id: 'b', text: 'Clear the DTCs immediately and road-test without recording freeze-frame data', correct: false, feedback: 'This removes useful evidence and does not identify the cause. Record DTC status, freeze-frame and relevant data before clearing anything.' },
          { id: 'c', text: 'Replace all spark plugs and ignition coils', correct: false, feedback: 'This is parts replacement without a discriminating test. Inspect and test ignition components before deciding that they have failed.' },
          { id: 'd', text: 'Replace the upstream oxygen sensor because its voltage changes', correct: false, feedback: 'A changing signal is not evidence that the sensor has failed. First establish sensor type, response plausibility and whether the exhaust mixture is genuinely lean.' }
        ]
      },
      testSequence: [
        {
          id: 'fuel-trim-rpm-comparison',
          title: 'Fuel-trim comparison: idle versus raised RPM',
          purpose: 'Assess whether positive fuel correction is substantially greater at idle than at a steady raised engine speed.',
          equipment: 'Compatible scan tool with live-data recording; suitable safe stationary test conditions.',
          procedure: [
            'Confirm the engine is fully warm and operating in closed loop.',
            'Record STFT and LTFT at stable idle, noting RPM, load and other relevant conditions.',
            'Hold the engine at the specified steady raised speed for the training vehicle, approximately 2,500 RPM, and record the same parameters.',
            'Compare the change in correction. Do not treat one value or a universal percentage as a pass/fail threshold.'
          ],
          result: {
            title: 'Idle-sensitive correction pattern observed',
            readings: [
              { label: 'STFT at warm idle', value: '+12.4%' },
              { label: 'STFT at steady 2,500 RPM', value: '+3.2%' },
              { label: 'LTFT during comparison', value: '+14.8% (learned value; adaptation may change slowly)' }
            ],
            interpretation: 'Short-term correction reduces as engine speed and airflow increase. In this scenario that supports investigating an idle-sensitive unmetered-air leak. It does not prove a leak or identify its location.',
            outcome: 'Supports the unmetered-air hypothesis; proceed to a physical leak test.',
            nextTestId: 'intake-smoke-test'
          }
        },
        {
          id: 'intake-smoke-test',
          title: 'Controlled intake smoke test',
          purpose: 'Locate an external intake tract or manifold leak downstream of the metered-air point.',
          equipment: 'Approved automotive smoke machine, suitable adaptors and vehicle-specific isolation instructions.',
          procedure: [
            'Follow the training vehicle procedure to isolate the intake tract and introduce smoke at the specified low test pressure.',
            'Observe the intake duct, manifold joints, seals and connected vacuum circuits.',
            'Record the exact leak location. Do not exceed the equipment or vehicle pressure limit.'
          ],
          result: {
            title: 'Leak physically located in the simulated vehicle',
            readings: [
              { label: 'Smoke observation', value: 'Visible smoke at intake manifold gasket near runners 2–3' },
              { label: 'Ignition swap', value: 'Not required to establish this demonstrated leak; no ignition fault is assumed ruled out solely by omission' }
            ],
            interpretation: 'The smoke test provides direct physical evidence of an intake leak at the stated location in this illustrative training vehicle. The location is scenario-specific and must not be generalised to other engines.',
            outcome: 'Intake leak identified. Repair the specified gasket, then verify under comparable operating conditions.',
            nextTestId: null
          }
        }
      ],
      repair: {
        action: 'Replace the leaking intake manifold gasket using the training vehicle procedure and specified tightening sequence.',
        verification: [
          'Repeat the smoke test and confirm no visible leakage remains.',
          'Allow fuel adaptation to stabilise as appropriate, then compare STFT/LTFT at the same operating conditions.',
          'Recheck cylinder misfire data over a defined monitor interval.',
          'Confirm DTC status and relevant readiness/monitor completion after the prescribed verification drive.'
        ],
        postRepair: [
          { label: 'STFT at matched warm idle', value: '+1.2%' },
          { label: 'LTFT after adaptation period', value: '+2.0%' },
          { label: 'Misfire counters', value: 'No further counts during the defined verification interval' },
          { label: 'DTC status', value: 'P0300 did not return during the scenario verification drive' }
        ]
      },
      conclusion: {
        title: 'Intake manifold gasket leak — verified in this simulated scenario',
        explanation: 'The raised-RPM comparison supported an idle-sensitive air-leak hypothesis. The smoke test then physically located leakage at the specified manifold gasket. After the simulated repair, the leak test passed, fuel correction returned close to zero under matched conditions and misfire activity did not recur during the defined verification interval.',
        status: 'Verified by the recorded simulated test sequence',
        limitations: 'This is a pre-authored training outcome. It is not a diagnosis of a real vehicle and does not prove that every P0300 or adjacent-cylinder misfire is caused by an intake gasket.'
      },
      alternativeRoutes: [
        { title: 'If the smoke test finds no intake leak', condition: 'The intake tract passes the smoke test, but cylinder 2 and 3 misfire activity remains.', nextTest: 'Investigate ignition: inspect plug condition and coil supply/ground; where the coil design permits, perform a controlled coil swap and see whether the misfire follows the component.', purpose: 'A misfire that follows a component supports an ignition-component fault. If it remains on the same cylinders, continue with injector and mechanical tests.' },
        { title: 'If ignition testing does not isolate the fault', condition: 'Misfire activity remains on the same cylinders and ignition performance is satisfactory.', nextTest: 'Perform an injector balance or suitable injector electrical/flow test, followed by relative compression and cylinder leak-down testing where indicated.', purpose: 'These tests help distinguish fuel delivery from cylinder sealing or mechanical faults. Use the vehicle-specific procedure and specifications.' }
      ],
      learningObjectives: [
        'Distinguish an observed misfire from its possible causes.',
        'Interpret positive fuel correction without assuming causation.',
        'Use an operating-point comparison as a screening test.',
        'Use a physical test to locate and verify an intake leak.',
        'Confirm a repair using repeatable post-repair evidence.'
      ]
    },
    {
      id: 'p0171-lean-bank1',
      title: 'System Too Lean — Bank 1',
      shortTitle: 'P0171 · System too lean',
      difficulty: 'Intermediate',
      system: 'Engine management',
      vehicle: {
        profile: 'Generic 2.0 L naturally aspirated petrol · MAF-equipped training vehicle',
        applicability: 'Illustrative training vehicle only. The stated reference values apply only to this scenario.',
        powertrain: 'ICE',
        cylinders: 4
      },
      customerComplaint: 'The driver reports a slightly uneven idle and reduced response. The amber malfunction indicator lamp is illuminated.',
      targetIndicator: {
        id: 'mil-check-engine',
        clusterCode: 'MIL',
        label: 'Check Engine (MIL)',
        dtc: 'P0171',
        description: 'The engine control module has detected fuel correction beyond its lean-system calibration threshold for Bank 1.'
      },
      dtcs: [
        { code: 'P0171', description: 'System Too Lean — Bank 1', module: 'ECM', status: 'Current / stored', meaning: 'The control system has reached a calibrated fuel-correction limit or threshold indicating a lean-suggesting condition on Bank 1.' }
      ],
      operatingConditions: [
        { label: 'Engine speed', value: '790 RPM', note: 'Warm idle' },
        { label: 'Coolant temperature', value: '90 °C', note: 'Engine at operating temperature in this scenario' },
        { label: 'Calculated load', value: '16%', note: 'At the recorded idle condition' },
        { label: 'System voltage', value: '14.0 V', note: 'Charging system simulation value' }
      ],
      telemetry: [
        { id: 'rpm', label: 'Engine speed', value: '790', unit: 'RPM', interpretation: 'Warm idle speed for this training scenario.', source: 'Simulated ECM parameter' },
        { id: 'coolant', label: 'Coolant temperature', value: '90', unit: '°C', interpretation: 'The engine is represented as fully warm.', source: 'Simulated ECM parameter' },
        { id: 'stft-b1', label: 'STFT Bank 1', value: '+9.8', unit: '%', interpretation: 'Positive short-term correction; the ECU is adding fuel relative to its base calculation.', source: 'Simulated ECM parameter' },
        { id: 'ltft-b1', label: 'LTFT Bank 1', value: '+19.5', unit: '%', interpretation: 'Positive learned correction. Its significance depends on the vehicle calibration and operating conditions.', source: 'Simulated ECM parameter' },
        { id: 'o2-b1s1', label: 'Upstream O2 B1S1', value: '0.08–0.22', unit: 'V', interpretation: 'A low narrowband signal is lean-suggesting, but does not alone prove actual mixture or sensor accuracy.', source: 'Simulated conventional narrowband signal' },
        { id: 'battery', label: 'System voltage', value: '14.0', unit: 'V', interpretation: 'Illustrative charging-system reading; not a diagnosis of the fuel fault.', source: 'Simulated ECM parameter' }
      ],
      evidenceSummary: 'Bank 1 fuel correction is positive and the conventional narrowband upstream oxygen-sensor signal is biased low in this capture. These observations justify checking airflow, intake integrity and fuel delivery. The sensor trace alone cannot distinguish a genuine lean mixture from an exhaust leak, sensor issue or other influence.',
      evidenceCautions: [
        'A low narrowband voltage is a lean-suggesting signal, not proof of the root cause.',
        'Confirm sensor type and closed-loop status before interpreting voltage.',
        'MAF reference values and fuel-pressure specifications are vehicle-specific; the values used in the test below are defined only for this simulated training vehicle.',
        'Check for exhaust leaks upstream of the sensor and misfire effects if the evidence is inconsistent.'
      ],
      hypotheses: [
        { id: 'post-maf-leak', title: 'Unmetered air downstream of the MAF', position: 'Leading hypothesis to investigate', supports: 'Positive correction and an idle-sensitive response can support air entering downstream of the MAF.', against: 'No physical leak has yet been located.', status: 'Unconfirmed' },
        { id: 'maf-under-report', title: 'MAF under-reporting airflow', position: 'Alternative hypothesis', supports: 'An airflow sensor that under-reports incoming air can cause the ECU to calculate insufficient base fuel.', against: 'Airflow plausibility has not yet been checked.', status: 'Unconfirmed' },
        { id: 'low-fuel-delivery', title: 'Insufficient fuel pressure or delivery', position: 'Alternative hypothesis', supports: 'Low pressure or volume can produce a lean condition, especially under load.', against: 'Fuel pressure and delivery have not yet been measured.', status: 'Unconfirmed' },
        { id: 'sensor-or-exhaust', title: 'Oxygen-sensor signal or upstream exhaust leak', position: 'Alternative hypothesis', supports: 'A biased signal or exhaust leak can mislead mixture interpretation.', against: 'No independent plausibility check has been completed.', status: 'Unconfirmed' }
      ],
      firstQuestion: {
        prompt: 'Which initial test set best separates an airflow-measurement issue or unmetered air from low fuel delivery?',
        instruction: 'Use measurements from the same operating conditions and the training vehicle specifications. Do not replace a sensor based only on its displayed voltage.',
        options: [
          { id: 'a', text: 'Check MAF airflow plausibility and measure fuel pressure at idle and under the specified load', correct: true, feedback: 'Correct. This compares the airflow calculation with fuel delivery under defined conditions. It helps separate an airflow or air-leak issue from inadequate fuel supply.' },
          { id: 'b', text: 'Replace the catalytic converter', correct: false, feedback: 'A lean-system code does not establish a catalyst fault. The air and fuel causes must be investigated first.' },
          { id: 'c', text: 'Disconnect the battery to erase adaptive memory', correct: false, feedback: 'Resetting adaptations removes useful evidence and does not repair the cause. Record the data and test first.' },
          { id: 'd', text: 'Replace the oxygen sensor because its voltage is low', correct: false, feedback: 'A low narrowband signal can reflect a genuinely lean exhaust, an exhaust leak, sensor bias or other conditions. Establish plausibility before replacement.' }
        ]
      },
      testSequence: [
        {
          id: 'maf-fuel-pressure-check',
          title: 'MAF plausibility and fuel-pressure check',
          purpose: 'Compare measured airflow with the scenario-specific reference and check fuel pressure under controlled operating conditions.',
          equipment: 'Scan tool with live MAF data; suitable fuel-pressure equipment and safe manufacturer-approved test procedure.',
          procedure: [
            'Confirm engine temperature, RPM, load and closed-loop status before recording MAF data.',
            'Compare MAF airflow with the reference range supplied for this training vehicle only.',
            'Measure fuel pressure at idle and under the specified load; compare with the training vehicle specification.',
            'Do not apply these example values to another make, model or engine.'
          ],
          result: {
            title: 'Airflow plausible; fuel pressure within this scenario reference',
            readings: [
              { label: 'MAF at warm idle', value: '2.4 g/s (scenario reference: 2.0–3.0 g/s)' },
              { label: 'Fuel pressure at idle', value: '3.6 bar (scenario reference: 3.5–4.0 bar)' },
              { label: 'Fuel pressure under specified load', value: '3.5 bar (scenario reference: 3.5–4.0 bar)' }
            ],
            interpretation: 'For this simulated vehicle only, the recorded MAF and fuel-pressure values are within the supplied training references. This makes a gross MAF under-reporting or low-pressure fault less likely in this scenario, but does not rule out every airflow, fuel-volume or intermittent fault.',
            outcome: 'Proceed to a controlled intake smoke test to check for unmetered air downstream of the MAF.',
            nextTestId: 'intake-smoke-test'
          }
        },
        {
          id: 'intake-smoke-test',
          title: 'Intake tract smoke test downstream of the MAF',
          purpose: 'Check the intake duct and manifold for air entering downstream of the metered-air point.',
          equipment: 'Approved automotive smoke machine, suitable adaptors and vehicle-specific test instructions.',
          procedure: [
            'Isolate the intake tract using the specified training vehicle procedure.',
            'Introduce smoke at the equipment and vehicle-approved test pressure.',
            'Inspect duct joints, breather connections, manifold seals and vacuum connections.',
            'Record the precise location and repeat the test after repair.'
          ],
          result: {
            title: 'Unmetered-air leak located',
            readings: [
              { label: 'Smoke observation', value: 'Visible smoke at a split post-MAF intake duct coupling' },
              { label: 'Leak location', value: 'Downstream of the MAF sensor in the simulated intake tract' }
            ],
            interpretation: 'The smoke test physically identifies an air leak downstream of the airflow measurement point. This is direct evidence for the cause in this training scenario.',
            outcome: 'Repair the leaking coupling and verify fuel correction at matched operating conditions.',
            nextTestId: null
          }
        }
      ],
      repair: {
        action: 'Replace the split post-MAF intake duct coupling and secure all specified connections.',
        verification: [
          'Repeat the smoke test and confirm the intake tract is sealed.',
          'Recheck STFT and LTFT at the same warm-idle and raised-load conditions.',
          'Confirm the upstream sensor response is plausible for its identified sensor type.',
          'Complete the prescribed verification drive and check DTC and monitor status.'
        ],
        postRepair: [
          { label: 'STFT at matched warm idle', value: '+1.4%' },
          { label: 'LTFT after adaptation period', value: '+3.2%' },
          { label: 'Smoke test', value: 'No visible leakage' },
          { label: 'DTC status', value: 'P0171 did not return during the scenario verification drive' }
        ]
      },
      conclusion: {
        title: 'Post-MAF intake duct leak — verified in this simulated scenario',
        explanation: 'The initial airflow and fuel-pressure checks were within the scenario-specific references. The smoke test then physically located a split coupling downstream of the MAF. After the simulated repair, the intake passed the smoke test and fuel correction returned close to zero under matched conditions.',
        status: 'Verified by the recorded simulated test sequence',
        limitations: 'This is a pre-authored training outcome. It is not a real vehicle diagnosis. The MAF and pressure reference values are not universal specifications.'
      },
      alternativeRoutes: [
        { title: 'If the intake smoke test finds no leak', condition: 'The intake tract passes the smoke test but positive correction remains.', nextTest: 'Check for an exhaust leak upstream of the oxygen sensor and verify the sensor type, heater operation and response plausibility using the correct test method.', purpose: 'This helps distinguish a misleading oxygen-sensor signal or exhaust dilution from a genuine mixture fault.' },
        { title: 'If sensor and exhaust checks are satisfactory', condition: 'Airflow and sensor signals are plausible but the lean correction persists, particularly under load.', nextTest: 'Measure fuel pressure and delivery volume under the specified load; assess injector balance and MAF signal integrity against exact vehicle data.', purpose: 'This investigates inadequate fuel delivery, injector restriction or airflow measurement error without assuming a universal pressure or airflow threshold.' }
      ],
      learningObjectives: [
        'Interpret P0171 as a system-level lean indication rather than a failed-component diagnosis.',
        'Understand the limitations of a narrowband oxygen-sensor voltage.',
        'Compare airflow and fuel-pressure measurements against applicable specifications.',
        'Use a smoke test to locate unmetered air downstream of the MAF.',
        'Verify the repair under comparable operating conditions.'
      ]
    }
  ];

  global.DIAGNOSE_ME_SCENARIOS = Object.freeze(scenarios);
})(window);
