"""Builds morning-briefing.n8n.json, an importable n8n workflow.

The JavaScript for each Code node lives in ./code so it can be read and
tested on its own. Run:  python3 build_workflow.py
"""
import json
import uuid
from pathlib import Path

HERE = Path(__file__).parent
CODE = HERE / "code"


def node(name, type_, version, position, parameters, **extra):
    return {
        "id": str(uuid.uuid5(uuid.NAMESPACE_URL, "pub-ops/" + name)),
        "name": name,
        "type": type_,
        "typeVersion": version,
        "position": position,
        "parameters": parameters,
        **extra,
    }


def code_node(name, file, position, mode="runOnceForAllItems"):
    return node(
        name,
        "n8n-nodes-base.code",
        2,
        position,
        {"mode": mode, "jsCode": (CODE / file).read_text()},
    )


nodes = [
    node(
        "Sun, Mon, Thu at 08:00",
        "n8n-nodes-base.scheduleTrigger",
        1.2,
        [0, 0],
        {"rule": {"interval": [{"field": "weeks", "triggerAtDay": [0, 1, 4], "triggerAtHour": 8}]}},
    ),
    node("Run now (test)", "n8n-nodes-base.manualTrigger", 1, [0, 200], {}),
    code_node("Sample inbox", "sample_inbox.js", [240, 100]),
    node(
        "Gmail: new emails (swap in later)",
        "n8n-nodes-base.gmail",
        2.1,
        [240, 320],
        {
            "operation": "getAll",
            "limit": 50,
            "filters": {"q": "newer_than:3d -category:promotions"},
        },
        disabled=True,
        notes="Connect your own Gmail, enable this node, and wire it in place of 'Sample inbox'.",
    ),
    code_node("Normalise emails", "normalise.js", [480, 100]),
    code_node("Rule checks", "rule_checks.js", [720, 100]),
    node(
        "AI summary (Claude)",
        "n8n-nodes-base.httpRequest",
        4.2,
        [960, 100],
        {
            "method": "POST",
            "url": "https://api.anthropic.com/v1/messages",
            "authentication": "genericCredentialType",
            "genericAuthType": "httpHeaderAuth",
            "sendHeaders": True,
            "headerParameters": {
                "parameters": [
                    {"name": "anthropic-version", "value": "2023-06-01"},
                    {"name": "content-type", "value": "application/json"},
                ]
            },
            "sendBody": True,
            "specifyBody": "json",
            "jsonBody": "={{ $json.aiRequest }}",
            "options": {"timeout": 60000},
        },
        onError="continueRegularOutput",
        notes="Needs a Header Auth credential: name x-api-key, value = your Anthropic API key. If it fails, the briefing still sends using the rule checks alone.",
    ),
    code_node("Build briefing", "build_briefing.js", [1200, 100]),
    node(
        "Gmail: send briefing to me",
        "n8n-nodes-base.gmail",
        2.1,
        [1440, 100],
        {
            "sendTo": "you@example.com",
            "subject": "={{ $json.subject }}",
            "message": "={{ $json.html }}",
            "options": {"appendAttribution": False},
        },
        disabled=True,
        notes="Connect your own Gmail, change sendTo to your address, then enable.",
    ),
]

connections = {
    "Sun, Mon, Thu at 08:00": {"main": [[{"node": "Sample inbox", "type": "main", "index": 0}]]},
    "Run now (test)": {"main": [[{"node": "Sample inbox", "type": "main", "index": 0}]]},
    "Sample inbox": {"main": [[{"node": "Normalise emails", "type": "main", "index": 0}]]},
    "Normalise emails": {"main": [[{"node": "Rule checks", "type": "main", "index": 0}]]},
    "Rule checks": {"main": [[{"node": "AI summary (Claude)", "type": "main", "index": 0}]]},
    "AI summary (Claude)": {"main": [[{"node": "Build briefing", "type": "main", "index": 0}]]},
    "Build briefing": {"main": [[{"node": "Gmail: send briefing to me", "type": "main", "index": 0}]]},
}

workflow = {
    "name": "Pub Ops: morning inbox briefing",
    "nodes": nodes,
    "connections": connections,
    "settings": {"executionOrder": "v1", "timezone": "Europe/London"},
    "pinData": {},
}

out = HERE / "morning-briefing.n8n.json"
out.write_text(json.dumps(workflow, indent=2))
print("wrote", out)
