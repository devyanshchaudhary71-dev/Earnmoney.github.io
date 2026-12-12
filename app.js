const ALLOWED_BADGES = [
  "Owner", "Admin", "Modretion", "Vip", "Premium",
  "Aura", "Eren kisses", "Havels", "Member"
];

let state = {
  prefix: "!",
  owner_id: 1532029795800715284,
  recruit_role_id: 1578438845244907621,
  prefix_tag: "V乂尺",
  team_name: "乛 Team Vxr",
  recruit_log_channel_id: 1578748457341030504,
  access_role_ids: [],
  access_user_ids: [],
  welcome: {
    enabled: false,
    channel_id: 0,
    message: "Welcome {user.mention} to **{guild.name}**!",
    embed_title: "Welcome to {guild.name}",
    embed_description: "Hey {user.mention}, welcome aboard!"
  },
  goodbye: {
    enabled: false,
    channel_id: 0,
    message: "Goodbye **{user.display_name}**!",
    embed_title: "Member Left",
    embed_description: "**{user.name}** left **{guild.name}**."
  },
  user_badges: {},
  custom_commands: []
};

const $ = (id) => document.getElementById(id);

function normalizeCmdName(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/^[!/]+/, "")
    .replace(/[^a-z0-9_-]/g, "");
}

function addOrUpdateCustomCommand(cmdObj) {
  const name = normalizeCmdName(cmdObj?.name);
  if (!name) return;
  state.custom_commands = Array.isArray(state.custom_commands) ? state.custom_commands : [];
  const nextCmd = {
    name,
    action: String(cmdObj?.action || name).toLowerCase(),
    enabled: cmdObj?.enabled !== false,
    description: String(cmdObj?.description || `Custom ${name} command`)
  };
  const idx = state.custom_commands.findIndex((c) => c.name === name);
  if (idx >= 0) {
    state.custom_commands[idx] = { ...state.custom_commands[idx], ...nextCmd };
  } else {
    state.custom_commands.push(nextCmd);
  }
}

function applyAiPatch(patch) {
  if (!patch || typeof patch !== "object") return;
  if (typeof patch.prefix === "string" && patch.prefix.trim()) {
    state.prefix = patch.prefix.trim();
  }
  if (typeof patch.team_name === "string" && patch.team_name.trim()) {
    state.team_name = patch.team_name.trim();
  }
  if (typeof patch.prefix_tag === "string" && patch.prefix_tag.trim()) {
    state.prefix_tag = patch.prefix_tag.trim();
  }
  for (const k of ["owner_id", "recruit_role_id", "recruit_log_channel_id"]) {
    const n = Number(patch[k]);
    if (Number.isInteger(n) && n > 0) state[k] = n;
  }
  if (patch.welcome && typeof patch.welcome === "object") {
    state.welcome = { ...state.welcome, ...patch.welcome };
  }
  if (patch.goodbye && typeof patch.goodbye === "object") {
    state.goodbye = { ...state.goodbye, ...patch.goodbye };
  }
  if (patch.add_badge && patch.add_badge.user_id && patch.add_badge.badge) {
    const uid = String(patch.add_badge.user_id).trim();
    const match = ALLOWED_BADGES.find(
      (b) => b.toLowerCase() === String(patch.add_badge.badge).trim().toLowerCase()
    );
    if (/^\d+$/.test(uid) && match) {
      state.user_badges = state.user_badges || {};
      const cur = state.user_badges[uid] || [];
      if (!cur.includes(match)) cur.push(match);
      state.user_badges[uid] = cur;
    }
  }
  if (patch.add_command && typeof patch.add_command === "object") {
    addOrUpdateCustomCommand(patch.add_command);
  }
  if (Array.isArray(patch.custom_commands)) {
    patch.custom_commands.forEach(addOrUpdateCustomCommand);
  }
}

function localRuleFallback(prompt) {
  const patch = {};
  const addCmdMatch = prompt.match(/(?:add|create|make)\s+(?:a\s+)?([a-zA-Z0-9_-]+)\s+command/i);
  if (addCmdMatch) {
    const cmdName = normalizeCmdName(addCmdMatch[1]);
    if (cmdName) {
      patch.add_command = {
        name: cmdName,
        action: cmdName,
        enabled: true,
        description: `Added via AI prompt: ${cmdName} command`
      };
    }
  }

  const prefixMatch = prompt.match(/prefix\s+(?:to\s+|=\s*)?(\S+)/i);
  if (prefixMatch) patch.prefix = prefixMatch[1];

  const teamMatch = prompt.match(/team\s*name\s+(?:to\s+|=\s*)?(.+?)(?:\s+and\s+|$)/i);
  if (teamMatch) patch.team_name = teamMatch[1].trim();

  const tagMatch = prompt.match(/(?:prefix\s*tag|tag)\s+(?:to\s+|=\s*)?(\S+)/i);
  if (tagMatch) patch.prefix_tag = tagMatch[1];

  const badgeMatch = prompt.match(/(?:give|add)\s+([a-zA-Z\s]+?)\s+badge\s+(?:to\s+)?(\d{5,})/i);
  if (badgeMatch) {
    patch.add_badge = { badge: badgeMatch[1].trim(), user_id: badgeMatch[2].trim() };
  }
  return patch;
}

async function runAgentPrompt() {
  const prompt = $("aiPromptInput").value.trim();
  if (!prompt) return;

  $("aiStatusBox").textContent = "Processing prompt...";
  let patch = null;

  try {
    const res = await fetch("/api/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, current_config: state })
    });
    if (res.ok) {
      const data = await res.json();
      patch = data.patch || data;
    }
  } catch {
    // Static GitHub Pages fallback
  }

  const fallbackPatch = localRuleFallback(prompt);
  patch = patch && Object.keys(patch).length ? { ...fallbackPatch, ...patch } : fallbackPatch;

  applyAiPatch(patch);
  renderAll();
  $("aiStatusBox").textContent = "Applied patch:\n" + JSON.stringify(patch, null, 2);
}

function renderAll() {
  $("statPrefix").textContent = state.prefix || "!";
  $("statTeam").textContent = state.team_name || "乛 Team Vxr";
  $("statTag").textContent = state.prefix_tag || "V乂尺";
  $("statRolesCount").textContent = String((state.access_role_ids || []).length);

  const rolesList = $("accessRolesList");
  rolesList.innerHTML = "";
  (state.access_role_ids || []).forEach((rid) => {
    const li = document.createElement("li");
    li.textContent = `Role ID: ${rid}`;
    rolesList.appendChild(li);
  });

  const usersList = $("accessUsersList");
  usersList.innerHTML = "";
  (state.access_user_ids || []).forEach((uid) => {
    const li = document.createElement("li");
    li.textContent = `User ID: ${uid}`;
    usersList.appendChild(li);
  });

  $("welcomeChannelInput").value = state.welcome?.channel_id ?? 0;
  $("welcomeMsgInput").value = state.welcome?.message ?? "";
  $("goodbyeChannelInput").value = state.goodbye?.channel_id ?? 0;
  $("goodbyeMsgInput").value = state.goodbye?.message ?? "";

  const badgesContainer = $("badgesContainer");
  badgesContainer.innerHTML = "";
  const entries = Object.entries(state.user_badges || {});
  if (!entries.length) {
    badgesContainer.innerHTML = `<div class="badge-card">No user badges saved yet.</div>`;
  } else {
    entries.forEach(([uid, badges]) => {
      const div = document.createElement("div");
      div.className = "badge-card";
      div.innerHTML = `<strong>User:</strong> ${uid}<br/><span>${(badges || []).join(", ") || "None"}</span>`;
      badgesContainer.appendChild(div);
    });
  }

  const cmds = Array.isArray(state.custom_commands) ? state.custom_commands : [];
  if (cmds.length) {
    const summary = cmds.map((c) => `${state.prefix || "!"}${c.name} (${c.action})`).join(", ");
    $("aiStatusBox").setAttribute("data-commands", summary);
  }
}

$("runAiBtn").addEventListener("click", runAgentPrompt);
$("aiPromptInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") runAgentPrompt();
});

$("configFileInput").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    state = { ...state, ...JSON.parse(await file.text()) };
    renderAll();
  } catch {
    alert("Invalid JSON file.");
  }
});

$("addRoleBtn").addEventListener("click", () => {
  const num = Number($("roleIdInput").value.trim());
  if (!Number.isInteger(num) || num <= 0) return;
  const list = state.access_role_ids || [];
  state.access_role_ids = list.includes(num) ? list.filter((x) => x !== num) : [...list, num];
  $("roleIdInput").value = "";
  renderAll();
});

$("addUserBtn").addEventListener("click", () => {
  const num = Number($("userIdInput").value.trim());
  if (!Number.isInteger(num) || num <= 0) return;
  const list = state.access_user_ids || [];
  state.access_user_ids = list.includes(num) ? list.filter((x) => x !== num) : [...list, num];
  $("userIdInput").value = "";
  renderAll();
});

$("saveNoticesBtn").addEventListener("click", () => {
  const wCh = Number($("welcomeChannelInput").value.trim()) || 0;
  const gCh = Number($("goodbyeChannelInput").value.trim()) || 0;
  state.welcome = { ...state.welcome, channel_id: wCh, enabled: wCh > 0, message: $("welcomeMsgInput").value };
  state.goodbye = { ...state.goodbye, channel_id: gCh, enabled: gCh > 0, message: $("goodbyeMsgInput").value };
  renderAll();
  alert("Updated in state. Click Export Config to save bot_config.json.");
});

$("addBadgeBtn").addEventListener("click", () => {
  const uid = $("badgeUserIdInput").value.trim();
  const badge = $("badgeSelect").value;
  if (!/^\d+$/.test(uid)) return;
  state.user_badges = state.user_badges || {};
  const arr = state.user_badges[uid] || [];
  if (!arr.includes(badge)) arr.push(badge);
  state.user_badges[uid] = arr;
  $("badgeUserIdInput").value = "";
  renderAll();
});

$("downloadJsonBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "bot_config.json";
  a.click();
  URL.revokeObjectURL(url);
});

renderAll();
  
