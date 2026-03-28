const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "debug_logs");
fs.mkdirSync(outDir, { recursive: true });

const MIME = {
  ".html": "text/html",
  ".json": "application/json",
  ".js": "text/javascript",
  ".css": "text/css",
  ".csv": "text/csv",
  ".png": "image/png",
};

function serveFile(req, res) {
  const u = new URL(req.url, "http://127.0.0.1");
  let p = decodeURIComponent(u.pathname);
  if (p === "/") p = "/simulation_analyse.html";
  const fp = path.join(root, p);
  if (!fp.startsWith(root)) {
    res.writeHead(403);
    res.end("forbidden");
    return;
  }
  fs.readFile(fp, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("not found");
      return;
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(fp)] || "text/plain" });
    res.end(data);
  });
}

const SCENARIOS = [
  {
    name: "S1_free_run_100pct",
    brakeModelMode: "assumed",
    durationSec: 120,
    phases: [{ t: 0, controlMode: "off", throttlePct: 100, manualPwmPct: 0 }],
  },
  {
    name: "S2_manual_pwm40",
    brakeModelMode: "assumed",
    durationSec: 120,
    phases: [{ t: 0, controlMode: "off", throttlePct: 100, manualPwmPct: 40 }],
  },
  {
    name: "S3_manual_pwm75",
    brakeModelMode: "assumed",
    durationSec: 120,
    phases: [{ t: 0, controlMode: "off", throttlePct: 100, manualPwmPct: 75 }],
  },
  {
    name: "S4_rpm_control_profile",
    brakeModelMode: "assumed",
    durationSec: 120,
    phases: [
      { t: 0, controlMode: "rpm", throttlePct: 100, targetRPM: 1200 },
      { t: 40, controlMode: "rpm", throttlePct: 100, targetRPM: 1800 },
      { t: 80, controlMode: "rpm", throttlePct: 100, targetRPM: 900 },
    ],
  },
  {
    name: "S5_brake_power_profile_assumed",
    brakeModelMode: "assumed",
    durationSec: 120,
    phases: [
      { t: 0, controlMode: "brake", throttlePct: 100, targetBrakeW: 120 },
      { t: 40, controlMode: "brake", throttlePct: 100, targetBrakeW: 260 },
      { t: 80, controlMode: "brake", throttlePct: 100, targetBrakeW: 420 },
    ],
  },
  {
    name: "S6_brake_power_profile_math",
    brakeModelMode: "math",
    durationSec: 120,
    phases: [
      { t: 0, controlMode: "brake", throttlePct: 100, targetBrakeW: 120 },
      { t: 40, controlMode: "brake", throttlePct: 100, targetBrakeW: 260 },
      { t: 80, controlMode: "brake", throttlePct: 100, targetBrakeW: 420 },
    ],
  },
];

function toCsv(rows) {
  const header = [
    "time_s",
    "rpm",
    "target_rpm",
    "target_brake_w",
    "target_brake_nm",
    "motor_nm",
    "motor_electric_w",
    "brake_nm",
    "brake_power_w",
    "magnet_electric_w",
    "force_n",
    "ir_temp_c",
    "actuator_pct",
    "control_error_pct",
    "control_error_w",
    "sat_disc1_pct",
    "sat_disc2_pct",
    "uncertainty_pct",
    "pid_p",
    "pid_i",
    "pid_d",
  ];
  const lines = [header.join(",")];
  for (const row of rows) {
    lines.push([
      row.time.toFixed(3),
      row.rpm.toFixed(3),
      row.targetRpm.toFixed(3),
      row.targetBrakeW.toFixed(3),
      row.targetBrakeNm.toFixed(4),
      row.motorNm.toFixed(4),
      (row.motorElectricW || 0).toFixed(4),
      row.brakeNm.toFixed(4),
      row.brakePowerW.toFixed(4),
      row.electricPowerW.toFixed(4),
      row.forceN.toFixed(4),
      row.tempC.toFixed(3),
      row.actuatorPct.toFixed(3),
      row.controlErrorPct.toFixed(3),
      row.controlErrorW.toFixed(3),
      row.satDisc1Pct.toFixed(3),
      row.satDisc2Pct.toFixed(3),
      row.uncertaintyPct.toFixed(3),
      row.pidP.toFixed(5),
      row.pidI.toFixed(5),
      row.pidD.toFixed(5),
    ].join(","));
  }
  return lines.join("\r\n");
}

function avg(rows, key) {
  if (!rows.length) return 0;
  return rows.reduce((s, r) => s + (r[key] || 0), 0) / rows.length;
}

function max(rows, key) {
  if (!rows.length) return 0;
  return rows.reduce((m, r) => Math.max(m, r[key] || 0), -Infinity);
}

function min(rows, key) {
  if (!rows.length) return 0;
  return rows.reduce((m, r) => Math.min(m, r[key] || 0), Infinity);
}

function std(rows, key) {
  if (!rows.length) return 0;
  const mean = avg(rows, key);
  return Math.sqrt(rows.reduce((s, r) => s + Math.pow((r[key] || 0) - mean, 2), 0) / rows.length);
}

function analyzeScenario(name, rows) {
  const tail = rows.slice(-20);
  return {
    name,
    samples: rows.length,
    final_avg_rpm: avg(tail, "rpm"),
    final_avg_brake_nm: avg(tail, "brakeNm"),
    final_avg_brake_w: avg(tail, "brakePowerW"),
    final_avg_motor_electric_w: avg(tail, "motorElectricW"),
    final_avg_magnet_electric_w: avg(tail, "electricPowerW"),
    final_avg_force_n: avg(tail, "forceN"),
    final_avg_temp_c: avg(tail, "tempC"),
    final_avg_pwm_pct: avg(tail, "actuatorPct"),
    max_rpm: max(rows, "rpm"),
    min_rpm: min(rows, "rpm"),
    max_brake_w: max(rows, "brakePowerW"),
    max_force_n: max(rows, "forceN"),
    max_sat_disc1_pct: max(rows, "satDisc1Pct"),
    max_sat_disc2_pct: max(rows, "satDisc2Pct"),
    avg_error_w_abs: avg(rows.map(r => ({ v: Math.abs(r.controlErrorW || 0) })), "v"),
    avg_error_pct_abs: avg(rows.map(r => ({ v: Math.abs(r.controlErrorPct || 0) })), "v"),
    pwm_std: std(rows, "actuatorPct"),
    rpm_std: std(rows, "rpm"),
  };
}

function buildAnalysisText(summary) {
  const lines = [];
  lines.push("Debug-Szenarien | physikalische Auswertung");
  lines.push("");
  for (const item of summary) {
    lines.push(`${item.name}`);
    lines.push(`  Samples: ${item.samples}`);
    lines.push(`  final RPM avg: ${item.final_avg_rpm.toFixed(1)}`);
    lines.push(`  final brake avg: ${item.final_avg_brake_nm.toFixed(2)} Nm | ${item.final_avg_brake_w.toFixed(1)} W`);
    lines.push(`  final motor electric avg: ${item.final_avg_motor_electric_w.toFixed(1)} W | magnet electric avg: ${item.final_avg_magnet_electric_w.toFixed(1)} W`);
    lines.push(`  final force avg: ${item.final_avg_force_n.toFixed(2)} N`);
    lines.push(`  final IR avg: ${item.final_avg_temp_c.toFixed(1)} C`);
    lines.push(`  max sat d1/d2: ${item.max_sat_disc1_pct.toFixed(0)} % / ${item.max_sat_disc2_pct.toFixed(0)} %`);
    lines.push(`  avg abs error: ${item.avg_error_w_abs.toFixed(1)} W | ${item.avg_error_pct_abs.toFixed(1)} %`);
    lines.push(`  pwm std: ${item.pwm_std.toFixed(2)} | rpm std: ${item.rpm_std.toFixed(1)}`);
    lines.push("");
  }
  return lines.join("\n");
}

(async () => {
  const server = http.createServer(serveFile);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  const browser = await chromium.launch({
    headless: true,
    executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${port}/simulation_analyse.html`, { waitUntil: "load" });
  await page.waitForTimeout(1500);

  const summaries = [];

  for (const scenario of SCENARIOS) {
    const result = await page.evaluate((scenarioArg) => {
      function applyPhase(phase) {
        if (typeof phase.controlMode === "string") ui.controlMode.value = phase.controlMode;
        if (typeof phase.throttlePct === "number") setInputPair("throttlePct", phase.throttlePct);
        if (typeof phase.manualPwmPct === "number") setInputPair("manualPwmPct", phase.manualPwmPct);
        if (typeof phase.targetRPM === "number") setInputPair("targetRPM", phase.targetRPM);
        if (typeof phase.targetBrakeW === "number") setInputPair("brakeTargetNm", phase.targetBrakeW);
        syncStateFromInputs();
      }

      ui.logEnabled.checked = true;
      if (typeof scenarioArg.brakeModelMode === "string") ui.brakeModelMode.value = scenarioArg.brakeModelMode;
      syncStateFromInputs();
      resetState();
      ui.logEnabled.checked = true;
      syncStateFromInputs();
      resetState();

      let phaseIndex = 0;
      applyPhase(scenarioArg.phases[0]);
      const dt = 0.02;
      const steps = Math.round(scenarioArg.durationSec / dt);
      for (let i = 0; i < steps; i++) {
        const t = i * dt;
        while (phaseIndex + 1 < scenarioArg.phases.length && t >= scenarioArg.phases[phaseIndex + 1].t) {
          phaseIndex += 1;
          applyPhase(scenarioArg.phases[phaseIndex]);
        }
        step(dt);
      }
      updateMetrics();
      return { rows: logRows.slice(), finalTime: state.time, regulatorText: ui.regulatorStatusOut.textContent, controlMode: state.controlMode };
    }, scenario);

    const csvPath = path.join(outDir, `${scenario.name}.csv`);
    fs.writeFileSync(csvPath, toCsv(result.rows), "utf8");
    const summary = analyzeScenario(scenario.name, result.rows);
    summary.regulatorText = result.regulatorText;
    summary.controlMode = result.controlMode;
    summaries.push(summary);
  }

  fs.writeFileSync(path.join(outDir, "scenario_summary.json"), JSON.stringify(summaries, null, 2), "utf8");
  fs.writeFileSync(path.join(outDir, "scenario_analysis.txt"), buildAnalysisText(summaries), "utf8");

  await browser.close();
  server.close();
  console.log(`Wrote ${SCENARIOS.length} scenario logs to ${outDir}`);
})();
