var URL1 = "https://kolr33291-ops.github.io/FantasyAI/status.json";
var URL2 = "https://cdn.jsdelivr.net/gh/kolr33291-ops/FantasyAI@main/status.json";
var imgs = { i1: null, i2: null, i3: null }, shareStr = "", locked = false, curPls = [];

function g(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }
function s(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
function del(k) { try { localStorage.removeItem(k); } catch (e) {} }
function esc(t) { return String(t || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

function bindImg(id, pid, bid, k) {
  document.getElementById(id).addEventListener("change", function (ev) {
    var f = ev.target.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function (e) {
      var u = e.target.result;
      imgs[k] = { mime: f.type || "image/jpeg", data: u.split(",")[1] };
      document.getElementById(pid).src = u;
      document.getElementById(bid).style.display = "block";
    };
    r.readAsDataURL(f);
  });
}
bindImg("i1", "p1", "b1", "i1");
bindImg("i2", "p2", "b2", "i2");
bindImg("i3", "p3", "b3", "i3");

function clrAll() {
  imgs = { i1: null, i2: null, i3: null };
  ["i1", "i2", "i3", "mName", "notes"].forEach(function (id) { document.getElementById(id).value = ""; });
  ["b1", "b2", "b3"].forEach(function (id) { document.getElementById(id).style.display = "none"; });
  document.getElementById("resWrap").style.display = "none";
  document.getElementById("err").style.display = "none";
}

function loadSet() {
  var k = g("ff_gemini_api_key", "");
  document.getElementById("apiKey").value = k;
  document.getElementById("modSel").value = g("ff_gemini_model", "gemini-3.5-flash-lite");
  document.getElementById("langSel").value = g("ff_lang_pref", "Hinglish");
  document.getElementById("keySum").textContent = k ? "🔑 API Key Saved ✅ (Tap to edit)" : "🔑 API Key Daalein (Tap Karein)";
  if (!k) document.getElementById("keyBox").open = true;
}

function saveSet(closeIt) {
  var k = document.getElementById("apiKey").value.trim();
  if (k) s("ff_gemini_api_key", k); else del("ff_gemini_api_key");
  s("ff_gemini_model", document.getElementById("modSel").value);
  s("ff_lang_pref", document.getElementById("langSel").value);
  document.getElementById("keySum").textContent = k ? "🔑 API Key Saved ✅ (Tap to edit)" : "🔑 API Key Daalein (Tap Karein)";
  if (closeIt) document.getElementById("keyBox").open = false;
}

function goTab(t) {
  var a = t === "a";
  document.getElementById("tA").className = "tab" + (a ? " on" : "");
  document.getElementById("tH").className = "tab" + (!a ? " on" : "");
  document.getElementById("tabA").className = a ? "" : "hide";
  document.getElementById("tabH").className = a ? "hide" : "";
  if (!a) showHist();
}

function getHist() { try { return JSON.parse(g("ff_saved_history", "[]")); } catch (e) { return []; } }
function updHC() { document.getElementById("hc").textContent = getHist().length; }
function addHist(d) {
  var l = getHist(); l.unshift({ t: new Date().toLocaleString(), d: d });
  if (l.length > 8) l.pop(); s("ff_saved_history", JSON.stringify(l)); updHC();
}

function showHist() {
  var l = getHist(), box = document.getElementById("hList");
  if (!l.length) { box.innerHTML = "<p style='text-align:center;color:#94a3b8'>Abhi koi saved team nahi hai.</p>"; return; }
  var h = "";
  for (var i = 0; i < l.length; i++) {
    h += "<div class='hitem' onclick='loadH(" + i + ")'><h4>" + esc(l[i].d.matchTitle) + "</h4><small>" + esc(l[i].d.teamSplit || "") + " • " + esc(l[i].d.expectedScore) + " • " + esc(l[i].t) + "</small></div>";
  }
  box.innerHTML = h;
}

function loadH(i) { var l = getHist(); if (l[i]) { goTab("a"); showRes(l[i].d, false); } }
function clrHist() { del("ff_saved_history"); updHC(); showHist(); }

function showP(idx) {
  var p = curPls[idx]; if (!p) return;
  document.getElementById("pmTitle").textContent = p.name + " (" + p.team + " • " + p.pos + ")";
  document.getElementById("pmBody").textContent = p.why || "Strong Small League pick.";
  document.getElementById("pMod").style.display = "flex";
}
function closeP() { document.getElementById("pMod").style.display = "none"; }

async function fetchFast(url) {
  var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 3000);
  try { return await fetch(url, { signal: c.signal }); } finally { clearTimeout(t); }
}

async function checkLock() {
  var list = [URL1 + "?t=" + Date.now(), URL2 + "?t=" + Date.now()];
  for (var i = 0; i < list.length; i++) {
    try {
      var r = await fetchFast(list[i]);
      if (r.ok) {
        var txt = await r.text();
        var d = JSON.parse(txt.split("\u201C").join('"').split("\u201D").join('"'));
        if (d.app_on === false) {
          locked = true;
          document.getElementById("mainApp").style.display = "none";
          document.getElementById("lockScreen").style.display = "block";
          document.getElementById("lockMsg").textContent = d.message || "App band hai.";
          return false;
        }
        locked = false;
        document.getElementById("lockScreen").style.display = "none";
        document.getElementById("mainApp").style.display = "block";
        return true;
      }
    } catch (e) {}
  }
  return true;
}

function drawPitch(pls) {
  curPls = pls;
  var grp = { FWD: [], MID: [], DEF: [], GK: [] }, tms = [];
  for (var i = 0; i < pls.length; i++) {
    var p = pls[i]; p._idx = i;
    var pos = (p.pos || "MID").toUpperCase();
    if (grp[pos]) grp[pos].push(p); else grp.MID.push(p);
    if (p.team && tms.indexOf(p.team) === -1) tms.push(p.team);
  }
  var ord = ["FWD", "MID", "DEF", "GK"], html = "";
  for (var k = 0; k < ord.length; k++) {
    var arr = grp[ord[k]]; if (!arr.length) continue;
    html += "<div class='prow'>";
    for (var j = 0; j < arr.length; j++) {
      var x = arr[j], tc = x.team === tms[0] ? "t1" : "t2", rl = (x.role || "").toUpperCase();
      var b = rl === "C" ? "<span class='bdg c'>C</span>" : (rl === "VC" ? "<span class='bdg vc'>VC</span>" : "");
      html += "<div class='pn' onclick='showP(" + x._idx + ")'><div class='jer " + tc + "'>" + esc(x.pos) + b + "</div><div class='pnm'>" + esc(x.name) + "</div><div class='pmt'>" + esc(x.team) + " • " + esc(x.rating) + "</div></div>";
    }
    html += "</div>";
  }
  document.getElementById("pitch").innerHTML = html;
}

function showRes(d, save) {
  document.getElementById("mTitle").textContent = d.matchTitle || "Match";
  document.getElementById("sBadge").textContent = (d.teamSplit || "6:5 / 7:4") + " • Khiladi par tap karein";
  document.getElementById("pWin").textContent = d.winner || "-";
  document.getElementById("pCS").textContent = d.cleanSheet || "-";
  document.getElementById("pSc").textContent = d.expectedScore || "-";
  drawPitch(d.players || []);
  document.getElementById("cvc").innerHTML = "<h4>👑 Captain & Vice-Captain</h4><b>C:</b> " + esc(d.captainReason) + "<br><b>VC:</b> " + esc(d.viceCaptainReason);
  document.getElementById("ana").innerHTML = "<h4>📊 Analysis</h4>" + esc(d.analysis);
  var ls = (d.players || []).map(function (p) { return p.pos + ": " + p.name + " (" + p.team + ")" + (p.role ? " [" + p.role + "]" : ""); });
  shareStr = d.matchTitle + " (" + (d.teamSplit || "") + ")\nFavorite: " + d.winner + " | Score: " + d.expectedScore + "\n\n" + ls.join("\n") + "\n\nC: " + d.captainReason + "\nVC: " + d.viceCaptainReason;
  var rw = document.getElementById("resWrap");
  rw.style.display = "block";
  rw.scrollIntoView({ behavior: "smooth" });
  if (save) addHist(d);
}

function copyTxt() {
  if (!shareStr) return;
  var ta = document.createElement("textarea"); ta.value = shareStr; document.body.appendChild(ta); ta.select();
  document.execCommand("copy"); document.body.removeChild(ta);
  var b = document.getElementById("cbtn"); b.textContent = "Copied! ✅";
  setTimeout(function () { b.textContent = "📋 Copy Team"; }, 1800);
}
function shareTxt() { if (navigator.share) navigator.share({ title: "PitchMind AI", text: shareStr }).catch(copyTxt); else copyTxt(); }

function checkRules(d) {
  var pls = d.players || []; if (pls.length !== 11) return "Need 11 players";
  var posC = { GK: 0, DEF: 0, MID: 0, FWD: 0 }, tmC = {};
  for (var i = 0; i < pls.length; i++) {
    var ps = (pls[i].pos || "").toUpperCase(); if (posC[ps] !== undefined) posC[ps]++;
    var tm = (pls[i].team || "T" + i).toUpperCase().trim(); tmC[tm] = (tmC[tm] || 0) + 1;
  }
  var keys = Object.keys(tmC);
  if (keys.length !== 2) return "Use ONLY 2 team codes";
  if (tmC[keys[0]] > 7 || tmC[keys[1]] > 7 || tmC[keys[0]] < 4 || tmC[keys[1]] < 4) return "Split MUST be 6:5 or 7:4";
  if (posC.GK !== 1 || posC.DEF < 3 || posC.DEF > 5 || posC.MID < 3 || posC.MID > 5 || posC.FWD < 1 || posC.FWD > 3) return "Invalid positions";
  return "";
}

function parseGem(res) {
  var raw = (res.candidates && res.candidates[0] && res.candidates[0].content && res.candidates[0].content.parts)
    ? res.candidates[0].content.parts.map(function (p) { return p.text || ""; }).join("") : "";
  var a = raw.indexOf("{"), b = raw.lastIndexOf("}");
  if (a === -1 || b === -1) throw new Error("Format error, dubara try karein.");
  return JSON.parse(raw.slice(a, b + 1));
}

async function callGem(mod, key, body) {
  var r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + mod + ":generateContent", {
    method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(body)
  });
  var j = await r.json();
  if (!r.ok) { var e = new Error(j.error && j.error.message ? j.error.message : "API failed"); e.status = r.status; throw e; }
  return j;
}

async function runAI() {
  if (locked) return;
  var key = g("ff_gemini_api_key", "").trim(), mod = g("ff_gemini_model", "gemini-3.5-flash-lite"), lng = g("ff_lang_pref", "Hinglish");
  var mn = document.getElementById("mName").value.trim(), nts = document.getElementById("notes").value.trim();
  var err = document.getElementById("err"), btn = document.getElementById("abtn");
  err.style.display = "none";

  if (!key) { document.getElementById("keyBox").open = true; err.textContent = "Upar API Key box mein apni Gemini Key daalein."; err.style.display = "block"; return; }
  if (!imgs.i1) { err.textContent = "Lineups Screenshot (1) upload karein."; err.style.display = "block"; return; }

  btn.disabled = true; btn.textContent = "Analyzing Sofascore...";
  var prm = [
    "Football Small League Analyst. Read ONLY attached Sofascore screenshots.",
    "Match: " + (mn || "From SS") + ". Notes: " + (nts || "None") + ". Write text in " + lng + ".",
    "Return ONLY JSON with keys: matchTitle, teamSplit (e.g. AAA 6 : 5 BBB), winner, cleanSheet, expectedScore, captainReason, viceCaptainReason, analysis, players (array of 11 objects with keys: name, team, pos, rating, role, why).",
    "RULES: (1) Only players visible in SS 1. (2) Only 2 exact 3-letter team codes across all 11 players.",
    "(3) STRICT 6:5 or 7:4 split ONLY (min 4, max 7 per team). (4) 11 players: 1 GK, 3-5 DEF, 3-5 MID, 1-3 FWD.",
    "(5) role is C for 1 player, VC for 1 player, empty string for others."
  ].join(" ");

  var parts = [{ text: prm }];
  ["i1", "i2", "i3"].forEach(function (k) { if (imgs[k]) parts.push({ inline_data: { mime_type: imgs[k].mime, data: imgs[k].data } }); });
  var payload = { generationConfig: { temperature: 0.15, seed: 42, responseMimeType: "application/json" }, contents: [{ parts: parts }] };

  try {
    var usedMod = mod, res;
    try { res = await callGem(usedMod, key, payload); }
    catch (fe) {
      if (fe.status === 429 || fe.status === 503 || /quota|high demand|overloaded/i.test(fe.message)) {
        usedMod = mod === "gemini-3.8-flash" ? "gemini-3.5-flash-lite" : "gemini-3.8-flash";
        btn.textContent = "Switching model...";
        await new Promise(function (ok) { setTimeout(ok, 1500); });
        res = await callGem(usedMod, key, payload);
      } else { throw fe; }
    }
    var parsed = parseGem(res);
    var re = checkRules(parsed);
    if (re) {
      try {
        btn.textContent = "Fixing 6:5 / 7:4...";
        var fp = parts.slice();
        fp[0] = { text: prm + " FIX ERROR: " + re + ". Prev: " + JSON.stringify(parsed) };
        parsed = parseGem(await callGem(usedMod, key, { generationConfig: { temperature: 0.1, seed: 42, responseMimeType: "application/json" }, contents: [{ parts: fp }] }));
      } catch (fixErr) {}
    }
    showRes(parsed, true);
  } catch (ex) {
    err.textContent = "Error: " + ex.message;
    err.style.display = "block";
    err.scrollIntoView({ behavior: "smooth" });
  } finally {
    btn.disabled = false; btn.textContent = "Build 6:5 / 7:4 Team";
  }
}

document.getElementById("jsOk").textContent = "6:5 / 7:4 • Ready ✅";
loadSet(); updHC(); setTimeout(checkLock, 200);
