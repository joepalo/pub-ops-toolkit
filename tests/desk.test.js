import { test } from "node:test";
import assert from "node:assert/strict";
import { pub, week, shiftTemplates, team, sources, reportDate } from "../assets/data.js";
import { buildMondayDesk, defaultMondayEmails, defaultSampleAuditActions } from "../assets/lib/desk.js";

test("CD-006 Manager's Desk holds stale stocktake, promotes buried nut allergy, and pins citations", () => {
  const desk = buildMondayDesk({
    pub,
    reportDate,
    week,
    templates: shiftTemplates,
    team,
    sources,
  });

  // Stale Stock & GP report + missing Waste log are held cleanly
  assert.equal(desk.realityGate.heldCount, 2);
  const heldGp = desk.actionPacket.find((p) => p.id === "packet-held-gp");
  assert.ok(heldGp, "Stale GP item appears in action packet");
  assert.equal(heldGp.citation, "[Held — source stale]");
  assert.doesNotMatch(heldGp.detail, /68\.2%/, "Stale GP figure must not leak");

  // Buried nut allergy email promoted to today with citation and injected into brief
  const allergyItem = desk.actionPacket.find((p) => p.title.includes("nut allergy"));
  assert.ok(allergyItem);
  assert.equal(allergyItem.tier, "today");
  assert.equal(allergyItem.citation, "[Verified from Inbox]");
  assert.match(allergyItem.complianceUrl, /^https:\/\/compliance\.cellardoorhospitality\.co\.uk\/\?/);

  // Critical audit item links directly to Compliance
  const critAudit = desk.actionPacket.find((p) => p.citation === "[Verified from Audit]" && p.tier === "critical");
  assert.ok(critAudit);
  assert.match(critAudit.complianceUrl, /nation=england/);

  // Draft artifacts start pending and pre-populate shift brief
  assert.equal(desk.draftArtifacts.length, 3);
  for (const d of desk.draftArtifacts) {
    assert.equal(d.status, "pending");
  }
  const brief = desk.draftArtifacts.find((d) => d.id === "draft-brief");
  assert.match(brief.text, /KIT-01/);
  assert.match(brief.text, /severe nut allergy/i);

  // Scripted 4-trap benchmark catches all 4 traps cleanly
  assert.equal(desk.benchmark.trapsTested, 4);
  assert.equal(desk.benchmark.trapsCaught, 4);
});

test("CD-006 Manager's Desk blocks under-18 late close assignment and tracks healthy sources", () => {
  const freshSources = sources.map((s) => ({ ...s, lastUpdated: reportDate, value: s.value ?? 100 }));
  const desk = buildMondayDesk({
    pub,
    reportDate,
    week,
    templates: shiftTemplates,
    team,
    sources: freshSources,
    emails: defaultMondayEmails(reportDate),
    auditActions: defaultSampleAuditActions(reportDate),
    u18LateCloseRequested: true,
  });

  assert.equal(desk.realityGate.heldCount, 0);
  assert.equal(desk.rotaCheck.under18.blocked, true);
  assert.match(desk.rotaCheck.under18.reason, /Tom \(age 17\) blocked/);
  assert.ok(desk.actionPacket.some((p) => p.id === "packet-u18-guard" && p.tier === "critical"));
});
