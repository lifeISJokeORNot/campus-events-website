"use strict";

const categories = {
  entertainment: {name: "Entertainment", color: "#ffbec8"},
  sports: {name: "Sports & Wellness", color: "#dcf773"},
  technology: {name: "Technology & Innovation", color: "#c8c4ff"},
  arts: {name: "Arts & Culture", color: "#ffd29d"},
  career: {name: "Academic & Career", color: "#b9eef0"},
  learning: {name: "Learning & Reading", color: "#f6e69d"},
  social: {name: "Community & Social", color: "#e3cdf8"}
};
const events = campusEvents.map(item => ({...item, dateLabel: dateLabel(item.date)})).sort((a, b) => a.date.localeCompare(b.date));
const eventById = new Map(events.map(event => [event.id, event]));
const eventsByDate = new Map();
for (const event of events) {
  if (!eventsByDate.has(event.date)) eventsByDate.set(event.date, []);
  eventsByDate.get(event.date).push(event);
}
const savedKey = "campus-week-saved-v1";
const goingKey = "campus-events-going-v1";
const reminders = {"none": "No reminder", "15": "15 minutes before", "60": "1 hour before", "1440": "1 day before"};
const $ = id => document.getElementById(id);

function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    $("storageWarning").hidden = false;
    return false;
  }
}

function objectRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

const profileKey = "campus-events-profile-v1";
let activeProfile = objectRecord(readStorage(profileKey, {}));
let saved = objectRecord(readStorage(savedKey, {}));
let going = objectRecord(readStorage(goingKey, {}));

function reportProblem(error) {
  const notice = $("storageWarning");
  notice.textContent = error.message;
  notice.hidden = false;
}

function changePlan(item, action, value) {
  if (action === "save" && value) saved[item.id] = saved[item.id] ?? "none";
  if (action === "save" && !value) {
    delete saved[item.id];
    delete going[item.id];
  }
  if (action === "going" && value) {
    saved[item.id] = saved[item.id] ?? "none";
    going[item.id] = true;
  }
  if (action === "going" && !value) delete going[item.id];
  if (action === "reminder") saved[item.id] = value;
  writeStorage(savedKey, saved);
  writeStorage(goingKey, going);
  document.dispatchEvent(new Event("campus-plans-updated"));
}

function escapeHtml(value) {
  const entities = {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"};
  return String(value ?? "").replace(/[&<>"']/g, char => entities[char]);
}

function dateLabel(date, options = {day: "numeric", month: "long", year: "numeric"}) {
  return new Intl.DateTimeFormat("en-GB", {...options, timeZone: "UTC"}).format(new Date(date + "T12:00:00Z"));
}

function eventPhase(item, now = Date.now()) {
  const [start, end] = item.time.split(/[–-]/).map(value => value.trim());
  if (now >= eventInstant(item.date, end).getTime()) return "past";
  if (now >= eventInstant(item.date, start).getTime()) return "live";
  return "upcoming";
}

function upcomingEvents() {
  const now = Date.now();
  return events.filter(item => eventPhase(item, now) !== "past");
}

function campusToday() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Nicosia", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date());
  const date = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return [date.year, date.month, date.day].join("-");
}

function stateLabel(item) {
  const phase = eventPhase(item);
  if (phase === "upcoming") return "";
  return '<span class="event-state"> · ' + (phase === "live" ? "Happening now" : "Past event") + '</span>';
}

function encodeParams(params) {
  const encoded = new URLSearchParams(params).toString();
  return encoded ? "?" + encoded : "";
}

function viewDetails(event, from = "events", filters = "") {
  const params = {event: event.id, from};
  if (filters) params.filters = filters;
  return "event-details.html" + encodeParams(params);
}

function calendarLink(event) {
  return "index.html" + encodeParams({date: event.date, event: event.id, from: "saved"}) + "#calendar";
}

function categoryOptions() {
  return Object.entries(categories).map(([id, category]) => '<option value="' + id + '">' + escapeHtml(category.name) + '</option>').join("");
}

function categoryPill(id) {
  const category = categories[id];
  return '<span class="category-pill" style="--category-color:' + category.color + '">' + escapeHtml(category.name) + '</span>';
}

function eventPicture(event, lazy = true) {
  return '<img src="images/' + event.image + '" alt="" width="1100" height="650"' + (lazy ? ' loading="lazy"' : '') + '>';
}

function saveButton(event) {
  const isSaved = Object.hasOwn(saved, event.id);
  return '<button type="button" class="action ' + (isSaved ? 'lime' : 'ghost') + '" data-save="' + event.id + '" aria-pressed="' +
    isSaved + '" aria-label="Save ' + escapeHtml(event.name) + '">' + (isSaved ? '✓ Saved' : 'Save') + '</button>';
}

function goingButton(item) {
  if (eventPhase(item) === "past") return "";
  const isGoing = going[item.id] === true;
  return '<button type="button" class="action ' + (isGoing ? 'lime' : 'ghost') + '" data-going="' + item.id +
    '" aria-pressed="' + isGoing + '">' + (isGoing ? '✓ In my plans' : 'Plan to attend') + '</button>';
}

function eventCard(event, from, filters = "") {
  return '<article class="event-card" tabindex="-1" id="' + event.id + '">' + eventPicture(event) +
    '<div class="card-content">' + categoryPill(event.category) +
    '<h2>' + escapeHtml(event.name) + '</h2><p class="card-date"><time datetime="' + event.date + '">' + escapeHtml(event.dateLabel) +
    '</time> · ' + escapeHtml(event.time) + stateLabel(event) + '</p><p class="card-venue">' + escapeHtml(event.location) + '</p>' +
    (from === "saved" ? (eventPhase(event) !== "past" ? reminderControls(event) : '') : '<p class="card-description">' + escapeHtml(event.summary) + '</p>') +
    '<div class="action-row"><a class="action filled" href="' + escapeHtml(viewDetails(event, from, filters)) +
    '" aria-label="View details for ' + escapeHtml(event.name) + '">View details ↗</a>' +
    (from === "saved" ?
      goingButton(event) + '<a class="action calendar-action" href="' + escapeHtml(calendarLink(event)) +
        '" aria-label="View ' + escapeHtml(event.name) + ' on calendar">View on calendar ↗</a>' +
      '<button type="button" class="action ghost" data-remove="' + event.id + '" aria-label="Remove ' + escapeHtml(event.name) + '">Remove</button>' :
      saveButton(event)) + '</div></div></article>';
}

function savedSummaryText() {
  const items = events.filter(item => Object.hasOwn(saved, item.id));
  return items.length ? items.length + (items.length === 1 ? " saved event" : " saved events") + " · " +
    items.filter(item => going[item.id] === true && eventPhase(item) !== "past").length + " in your attendance plans" : "";
}

function drawAttendanceAgenda() {
  const section = $("myPlans");
  if (!section) return;
  const items = events.filter(item => Object.hasOwn(saved, item.id) && going[item.id] === true && eventPhase(item) !== "past")
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  section.hidden = !events.some(item => Object.hasOwn(saved, item.id));
  $("attendanceCount").textContent = items.length + (items.length === 1 ? " event" : " events");
  $("emptyPlans").hidden = items.length !== 0;
  $("attendanceList").innerHTML = items.map(item => {
    const day = Number(item.date.slice(-2));
    return '<li class="attendance-item" id="plan-' + item.id + '" tabindex="-1" style="--category-color:' +
      categories[item.category].color + '"><time class="attendance-date" datetime="' + item.date + '"><strong>' +
      day + '</strong><span>' + dateLabel(item.date, {month:"short"}) + '</span><span>' +
      dateLabel(item.date, {year:"numeric"}) + '</span></time><div class="attendance-info">' +
      categoryPill(item.category) + '<h3>' + escapeHtml(item.name) + '</h3><p>' + escapeHtml(item.time) +
      ' · ' + escapeHtml(item.location) + '</p></div><a class="action calendar-action" href="' +
      escapeHtml(calendarLink(item)) + '" aria-label="View ' + escapeHtml(item.name) +
      ' on calendar">View on calendar ↗</a></li>';
  }).join("");
}

function refreshPlanButtons(item) {
  for (const button of document.querySelectorAll('[data-save="' + item.id + '"]')) {
    const state = Object.hasOwn(saved, item.id);
    button.setAttribute("aria-pressed", state);
    button.classList.toggle("lime", state);
    button.classList.toggle("ghost", !state);
    button.textContent = state ? "✓ Saved" : (button.dataset.saveLabel || "Save");
  }
  for (const button of document.querySelectorAll('[data-going="' + item.id + '"]')) {
    const state = going[item.id] === true;
    button.setAttribute("aria-pressed", state);
    button.classList.toggle("lime", state);
    button.classList.toggle("ghost", !state);
    button.textContent = state ? "✓ In my plans" : "Plan to attend";
  }
}

document.addEventListener("click", async event => {
  const button = event.target.closest("[data-save], [data-going]");
  if (!button) return;
  const item = eventById.get(button.dataset.save || button.dataset.going);
  if (!item) return;
  const action = button.hasAttribute("data-save") ? "save" : "going";
  const selected = action === "save" ? Object.hasOwn(saved, item.id) : going[item.id] === true;
  button.disabled = true;
  try {
    await changePlan(item, action, !selected);
    refreshPlanButtons(item);
    if ($("savedStatus")) {
      $("savedStatus").textContent = savedSummaryText();
      drawAttendanceAgenda();
      if (action === "going" && !selected) {
        const entry = $("plan-" + item.id);
        if (entry) {
          entry.scrollIntoView({block: "center", behavior: "auto"});
          entry.focus({preventScroll: true});
        }
      }
    }
    $("announcement").textContent = item.name + (action === "save" ?
      (selected ? " removed." : " saved.") : (selected ? " removed from your attendance plans." : " added to your attendance plans."));
  } catch (error) { reportProblem(error); }
  finally { button.disabled = false; }
});

function setProfileNav() {
  const link = $("profileNav");
  link.textContent = activeProfile.name ? "My profile" : "Log in";
  const signupLink = $("signupNav");
  if (signupLink) signupLink.hidden = Boolean(activeProfile.name);
}

function renderHome() {
  const upcoming = upcomingEvents();
  const highlighted = upcoming.filter(item => item.featured);
  const featured = (highlighted.length ? highlighted : upcoming).slice(0, 3);
  if (!featured.length) {
    $("featurePost").innerHTML = '<div class="empty-panel"><h3>More events are on the way.</h3><p>Explore the archive while new dates are being added.</p><a class="action filled" href="events.html?status=past">Browse past events ↗</a></div>';
    $("featureCount").textContent = "";
    $("prevFeature").hidden = $("nextFeature").hidden = true;
  }
  let selectedFeature = 0;
  $("featureDots").innerHTML = featured.map((item, index) => (
    '<button type="button" class="feature-dot" data-feature="' + index + '" aria-label="Feature: ' + escapeHtml(item.name) +
    '" aria-pressed="false">' + (index + 1) + '</button>'
  )).join("");

  function showFeature(index) {
    selectedFeature = (index + featured.length) % featured.length;
    const item = featured[selectedFeature];
    const date = new Date(item.date + "T12:00:00Z");
    $("featureCount").textContent = "0" + (selectedFeature + 1) + " / 0" + featured.length;
    $("featurePost").innerHTML = '<a class="poster" href="' + escapeHtml(viewDetails(item, "home")) + '">' +
      eventPicture(item, false) + '<time class="poster-date" datetime="' + item.date + '"><strong>' + date.getUTCDate() +
      '</strong><span>' + dateLabel(item.date, {month: "short"}) + '</span></time><div class="poster-copy">' +
      categoryPill(item.category) + '<h3>' + escapeHtml(item.name) + '</h3><p>' + escapeHtml(item.location) +
      '</p><span class="poster-link">View event ↗</span></div></a>';
    for (const dot of $("featureDots").querySelectorAll("button")) {
      dot.setAttribute("aria-pressed", Number(dot.dataset.feature) === selectedFeature);
    }
  }

  $("prevFeature").addEventListener("click", () => showFeature(selectedFeature - 1));
  $("nextFeature").addEventListener("click", () => showFeature(selectedFeature + 1));
  $("featureDots").addEventListener("click", event => {
    if (event.target.matches("button")) showFeature(Number(event.target.dataset.feature));
  });
  if (featured.length) showFeature(0);

  $("categoryGrid").innerHTML = Object.entries(categories).map(([id, category]) => {
    const count = upcoming.filter(event => event.category === id).length;
    return '<a class="category-tile" style="--category-color:' + category.color + '" href="events.html' +
      encodeParams({category: id}) + '"><div>' + escapeHtml(category.name) + ' <span aria-hidden="true">↗</span></div><small>' +
      count + ' events</small></a>';
  }).join("");
  setupSurprisePicker();
  renderCalendar();
}

function setupSurprisePicker() {
  const trigger = $("surpriseEvent");
  const dialog = $("surpriseModal");
  const wheel = $("surpriseWheel");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let lastPick;
  let currentPick;
  let drawTimer;

  function pickEvent() {
    const upcoming = upcomingEvents();
    const fresh = upcoming.filter(item => item.id !== lastPick?.id);
    const available = fresh.length ? fresh : upcoming;
    return available[Math.floor(Math.random() * available.length)];
  }

  function updateSavedFeedback() {
    if (!currentPick || $("surpriseResult").hidden) return;
    const isSaved = Object.hasOwn(saved, currentPick.id);
    const button = $("surpriseSave");
    button.setAttribute("aria-pressed", isSaved);
    button.classList.toggle("lime", isSaved);
    button.classList.toggle("ghost", !isSaved);
    button.textContent = isSaved ? "✓ Saved" : "Save Event";
    $("surpriseFeedback").hidden = !isSaved;
    $("surpriseFeedback").textContent = isSaved ? "You’ll find this event in Saved Events." : "";
  }

  function reveal(item) {
    currentPick = item;
    wheel.classList.remove("spinning");
    $("surpriseDraw").hidden = true;
    $("surprisePhoto").innerHTML = eventPicture(item, false);
    $("surpriseCategory").innerHTML = categoryPill(item.category);
    $("surpriseName").textContent = item.name;
    $("surpriseWhen").textContent = item.dateLabel + " · " + item.time;
    $("surpriseVenue").textContent = item.location;
    $("surpriseDescription").textContent = item.summary;
    $("surpriseDetails").href = viewDetails(item, "home");
    $("surpriseSave").dataset.save = item.id;
    $("surpriseSave").setAttribute("aria-label", "Save " + item.name);
    $("surpriseResult").hidden = false;
    $("surpriseActions").hidden = false;
    $("surpriseAgain").disabled = upcomingEvents().length < 2;
    updateSavedFeedback();
    $("surpriseName").focus({preventScroll: true});
  }

  function prepareDraw() {
    clearTimeout(drawTimer);
    currentPick = undefined;
    $("surpriseDraw").hidden = false;
    $("surpriseStatus").textContent = "Finding your next campus event…";
    $("surpriseResult").hidden = true;
    $("surpriseActions").hidden = true;
    $("surpriseEmpty").hidden = true;
    $("surpriseFeedback").hidden = true;
    wheel.classList.remove("spinning");
  }

  function roll() {
    prepareDraw();
    const item = pickEvent();
    if (!item) {
      $("surpriseDraw").hidden = true;
      $("surpriseEmpty").hidden = false;
      $("surpriseEmpty").querySelector("a").focus();
      return;
    }

    lastPick = item;
    $("surpriseTitle").focus({preventScroll: true});
    if (reducedMotion.matches) {
      reveal(item);
      return;
    }

    const segment = Object.keys(categories).indexOf(item.category);
    const angle = 1080 - (segment + .5) * (360 / Object.keys(categories).length);
    wheel.style.setProperty("--wheel-turn", angle + "deg");
    wheel.classList.add("spinning");
    drawTimer = setTimeout(() => reveal(item), 1250);
  }

  trigger.addEventListener("click", () => {
    if (!window.bootstrap?.Modal) {
      const item = pickEvent();
      location.href = item ? viewDetails(item, "home") : "events.html?status=all";
      return;
    }
    prepareDraw();
    window.bootstrap.Modal.getOrCreateInstance(dialog).show(trigger);
  });
  dialog.addEventListener("shown.bs.modal", roll);
  dialog.addEventListener("hide.bs.modal", () => {
    clearTimeout(drawTimer);
    wheel.classList.remove("spinning");
  });
  dialog.addEventListener("hidden.bs.modal", () => trigger.focus({preventScroll: true}));
  $("surpriseAgain").addEventListener("click", roll);
  document.addEventListener("campus-plans-updated", updateSavedFeedback);
}

function isoDate(year, month, day) {
  return [year, String(month + 1).padStart(2, "0"), String(day).padStart(2, "0")].join("-");
}

function renderCalendar() {
  const params = new URLSearchParams(location.search);
  const requested = params.get("date");
  let highlightedEvent = eventById.get(params.get("event"));
  const fromSaved = params.get("from") === "saved";
  let selectedDate = highlightedEvent?.date || (/^\d{4}-\d{2}-\d{2}$/.test(requested ?? "") && Number.isFinite(Date.parse(requested)) ? requested : (upcomingEvents()[0]?.date || campusToday()));
  let [year, month] = selectedDate.split("-").map(Number);
  month -= 1;

  function selectDay(date) {
    selectedDate = date;
    for (const button of $("calendarDays").querySelectorAll("button")) {
      button.setAttribute("aria-pressed", button.dataset.date === date);
    }
    const dayEvents = eventsByDate.get(date) || [];
    $("calendarAgenda").innerHTML = '<h3>' + dateLabel(date, {weekday: "long", day: "numeric", month: "long"}) + '</h3>' +
      (dayEvents.length ? '<ul class="agenda-list">' + dayEvents.map(item => {
        const selected = highlightedEvent?.id === item.id;
        const isSaved = Object.hasOwn(saved, item.id);
        return '<li id="calendar-event-' + item.id + '"' + (selected ? ' class="calendar-event-highlight" tabindex="-1"' : '') + '>' +
          (isSaved ? '<span class="calendar-selected-label">Saved by you</span>' :
            selected ? '<span class="calendar-selected-label">Selected event</span>' : '') +
          '<time datetime="' + date + '">' + escapeHtml(item.time) + '</time><a href="' +
          escapeHtml(viewDetails(item, "calendar", date)) + '"' + (selected ? ' aria-current="true"' : '') + '>' + escapeHtml(item.name) + '</a>' +
          '<span class="card-venue">' + escapeHtml(item.location) + '</span></li>';
      }).join("") + '</ul><a class="action ghost" href="events.html' + encodeParams({date, status: date < campusToday() ? 'past' : 'all'}) + '">See this day ↗</a>' :
        '<p>No events are listed for this day.</p><a class="action ghost" href="events.html">Browse all events ↗</a>') +
      (fromSaved ? '<a class="calendar-return" href="saved-events.html' +
        (highlightedEvent ? '#' + (going[highlightedEvent.id] === true && eventPhase(highlightedEvent) !== "past" ? 'plan-' : '') + highlightedEvent.id : '') +
        '">← Back to saved events</a>' : '');
  }

  function drawMonth() {
    $("calendarMonth").textContent = dateLabel(isoDate(year, month, 1), {month: "long", year: "numeric"});
    const offset = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
    const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const cells = [];
    for (let slot = 0; slot < Math.ceil((offset + days) / 7) * 7; slot++) {
      const day = slot - offset + 1;
      if (day < 1 || day > days) {
        cells.push("<td></td>");
      } else {
        const date = isoDate(year, month, day);
        const dayEvents = eventsByDate.get(date) || [];
        const eventCount = dayEvents.length;
        const savedCount = dayEvents.filter(item => Object.hasOwn(saved, item.id)).length;
        cells.push('<td><button type="button" class="calendar-date' + (eventCount ? ' has-event' : '') +
          (savedCount ? ' has-saved' : '') +
          '" data-date="' + date + '" aria-label="' + dateLabel(date, {weekday: "long", day: "numeric", month: "long", year: "numeric"}) +
          (eventCount ? ', ' + eventCount + (eventCount === 1 ? ' event' : ' events') : '') +
          (savedCount ? ', ' + savedCount + ' saved by you' : '') + '">' + day + '</button></td>');
      }
    }
    let rows = "";
    for (let start = 0; start < cells.length; start += 7) rows += "<tr>" + cells.slice(start, start + 7).join("") + "</tr>";
    $("calendarDays").innerHTML = rows;
    selectDay(selectedDate);
  }

  function moveMonth(delta) {
    const cursor = new Date(Date.UTC(year, month + delta, 1));
    year = cursor.getUTCFullYear();
    month = cursor.getUTCMonth();
    const prefix = isoDate(year, month, 1).slice(0, 7);
    highlightedEvent = undefined;
    selectedDate = events.find(item => item.date.startsWith(prefix))?.date || prefix + "-01";
    drawMonth();
  }

  $("prevMonth").addEventListener("click", () => moveMonth(-1));
  $("nextMonth").addEventListener("click", () => moveMonth(1));
  $("calendarDays").addEventListener("click", event => {
    if (event.target.matches("button[data-date]")) {
      if (event.target.dataset.date !== highlightedEvent?.date) highlightedEvent = undefined;
      selectDay(event.target.dataset.date);
    }
  });
  function refreshSavedDates() {
    saved = objectRecord(readStorage(savedKey, {}));
    going = objectRecord(readStorage(goingKey, {}));
    drawMonth();
  }

  document.addEventListener("campus-plans-updated", drawMonth);
  window.addEventListener("pageshow", event => {
    if (event.persisted) refreshSavedDates();
  });
  window.addEventListener("storage", event => {
    if (event.key === savedKey || event.key === goingKey) refreshSavedDates();
  });
  drawMonth();
  if (highlightedEvent) {
    requestAnimationFrame(() => {
      const entry = $("calendar-event-" + highlightedEvent?.id);
      if (entry) {
        $("calendar").scrollIntoView({block: "start"});
        entry.scrollIntoView({block: "nearest"});
        entry.focus({preventScroll: true});
      }
    });
  }
}

function currentFilters(params) {
  let sort = params.get("sort");
  if (!["soon","late","az"].includes(sort)) sort = "soon";
  const category = params.get("category");
  const date = params.get("date");
  const status = ["upcoming", "past", "all"].includes(params.get("status")) ? params.get("status") : "upcoming";
  return {
    status,
    q: (params.get("q") || "").slice(0, 150),
    category: Object.hasOwn(categories, category) ? category : "",
    date: /^\d{4}-\d{2}-\d{2}$/.test(date ?? "") && Number.isFinite(Date.parse(date)) ? date : "",
    sort
  };
}

function filterQuery(state) {
  const compact = Object.entries(state).filter(([key, value]) => value && !(key === "sort" && value === "soon") && !(key === "status" && value === "upcoming"));
  return new URLSearchParams(compact).toString();
}

function renderEvents() {
  $("categoryFilter").insertAdjacentHTML("beforeend", categoryOptions());
  const state = currentFilters(new URLSearchParams(location.search));
  $("query").value = state.q;
  $("statusFilter").value = state.status;
  $("categoryFilter").value = state.category;
  $("dateFilter").value = state.date;
  $("sortFilter").value = state.sort;

  function showResults(updateUrl) {
    const input = currentFilters(new URLSearchParams(new FormData($("eventFilters"))));
    const words = input.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const filtered = events.filter(item => {
      const searchable = [item.name, item.summary, item.location, item.format, categories[item.category].name].join(" ").toLowerCase();
      const phase = eventPhase(item);
      const matchesStatus = input.status === "all" || (input.status === "past" ? phase === "past" : phase !== "past");
      return matchesStatus && words.every(word => searchable.includes(word)) &&
        (!input.category || item.category === input.category) && (!input.date || item.date === input.date);
    });
    if (input.sort === "late") filtered.sort((a,b) => b.date.localeCompare(a.date));
    if (input.sort === "az") filtered.sort((a,b) => a.name.localeCompare(b.name));
    const query = filterQuery(input);
    $("eventGrid").innerHTML = filtered.map(item => eventCard(item, "events", query)).join("");
    const label = input.status === "past" ? "past " : input.status === "upcoming" ? "upcoming " : "";
    $("resultCount").textContent = filtered.length + " " + label + (filtered.length === 1 ? "event" : "events");
    $("noResults").hidden = filtered.length !== 0;
    if (updateUrl) {
      const url = new URL(location.href);
      url.search = query;
      url.hash = "";
      try { history.replaceState(null, "", url); } catch { /* The selected controls still work. */ }
    }
  }

  $("eventFilters").addEventListener("input", () => showResults(true));
  $("eventFilters").addEventListener("submit", event => { event.preventDefault(); showResults(true); });
  $("eventFilters").addEventListener("reset", () => setTimeout(() => showResults(true), 0));
  $("clearEmpty").addEventListener("click", () => { $("eventFilters").reset(); $("query").focus(); });
  $("showAllEvents").addEventListener("click", () => { $("eventFilters").reset(); $("statusFilter").value = "all"; showResults(true); });
  showResults(false);
  const card = $(location.hash.slice(1));
  if (card?.matches(".event-card")) {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      card.scrollIntoView({block: "start"});
      card.focus({preventScroll: true});
    }));
  }
}

function attendanceLink(item) {
  if (typeof item.registrationUrl === "string" && /^https:\/\//i.test(item.registrationUrl)) {
    return '<a class="action filled" href="' + escapeHtml(item.registrationUrl) + '">Registration ↗</a>';
  }
  return '<a class="action ghost" href="contact.html' + escapeHtml(encodeParams({event: item.name})) + '">Ask about attending ↗</a>';
}

function renderDetails() {
  const params = new URLSearchParams(location.search);
  const item = eventById.get(params.get("event") || location.hash.slice(1));
  const target = $("eventDetails");
  if (!item) {
    target.innerHTML = '<div class="empty-panel"><h1>Find an event</h1><p>Choose an event to see the full details.</p><a class="action filled" href="events.html">Back to events</a></div>';
    return;
  }

  const from = params.get("from");
  const query = filterQuery(currentFilters(new URLSearchParams(params.get("filters") || "")));
  let back = "events.html" + (query ? "?" + query : "") + "#" + item.id;
  let backLabel = "Back to events";
  if (from === "saved") { back = "saved-events.html#" + item.id; backLabel = "Back to saved events"; }
  if (from === "home") { back = "index.html"; backLabel = "Back to home"; }
  if (from === "calendar") { back = "index.html" + encodeParams({date: item.date}) + "#calendar"; backLabel = "Back to calendar"; }

  document.title = item.name + " | Campus Events";
  target.innerHTML = '<a class="action ghost back-link" href="' + escapeHtml(back) + '">← ' + backLabel + '</a>' +
    '<div class="detail-hero"><div class="detail-lead">' + categoryPill(item.category) + '<h1>' + escapeHtml(item.name) +
    '</h1><p class="lede">' + escapeHtml(item.summary) + '</p>' +
    '<div class="action-row">' + saveButton(item) + goingButton(item) +
    (eventPhase(item) !== "past" ? attendanceLink(item) : '') +
    '</div></div>' +
    eventPicture(item, false) + '</div><div class="detail-sections"><section class="paper-panel"><h2>About this event</h2><p>' +
    escapeHtml(item.description) + '</p><h3 class="h5 mt-4">Plan your visit</h3><p>' + escapeHtml(item.preparation) +
    '</p><a href="contact.html' + escapeHtml(encodeParams({event: item.name})) +
    '">Ask about this event ↗</a></section><section class="paper-panel"><h2>Event information</h2>' +
    '<dl class="event-facts"><dt>Date</dt><dd><time datetime="' + item.date + '">' + escapeHtml(item.dateLabel) +
    '</time></dd><dt>Campus time</dt><dd>' + escapeHtml(item.time) + '</dd><dt>Venue</dt><dd>' + escapeHtml(item.location) +
    '</dd><dt>Format</dt><dd>' + escapeHtml(item.format) + '</dd><dt>Organizer</dt><dd>' +
    escapeHtml(item.organizer || "Enquire with the events team") + '</dd><dt>Admission</dt><dd>' + escapeHtml(item.admission || "Check with the organizer") +
    '</dd><dt>Status</dt><dd>' + ({past:"Past event",live:"Happening now",upcoming:"Upcoming"})[eventPhase(item)] + '</dd></dl>' +
    '<p class="info-note mb-0">Adding an event to your plans helps you keep track of it. Confirm attendance and any entry requirements with the organizer.</p></section></div>';
}

function eventInstant(date, time) {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Nicosia", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
  });
  const desired = Date.parse(date + "T" + time + ":00Z");
  function offset(at) {
    const parts = Object.fromEntries(formatter.formatToParts(at).map(part => [part.type, part.value]));
    return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - at;
  }
  const estimate = desired - offset(desired);
  return new Date(desired - offset(estimate));
}

function reminderState(item, setting, now = Date.now()) {
  if (setting === "none") return "Choose a reminder for this event.";
  const [start] = item.time.split(/[–-]/);
  const startTime = eventInstant(item.date, start.trim()).getTime();
  if (now >= startTime) return "This event has started or passed.";
  if (now >= startTime - Number(setting) * 60000) return "Reminder: " + item.dateLabel + " at " + start + " campus time.";
  return "Reminder selected: " + reminders[setting].toLowerCase() + ".";
}

function reminderControls(item) {
  const stored = saved[item.id];
  const setting = Object.hasOwn(reminders, stored) ? stored : "none";
  const options = Object.entries(reminders).sort(([a],[b]) => a === "none" ? -1 : b === "none" ? 1 : Number(a) - Number(b));
  return '<div class="reminder-form"><label class="form-label" for="reminder-' + item.id + '">Remind me</label><select id="reminder-' +
    item.id + '" data-reminder="' + item.id + '" class="form-select form-select-sm">' +
    options.map(([value, text]) => '<option value="' + value + '"' + (value === setting ? ' selected' : '') + '>' + text + '</option>').join("") +
    '</select><p id="notice-' + item.id + '" class="reminder-note">' + reminderState(item, setting) +
    '</p><button type="button" class="reminder-download" id="export-' + item.id + '" data-export="' + item.id +
    '" aria-label="Download the reminder for ' + escapeHtml(item.name) + '"' +
    (setting === "none" ? " hidden" : "") + '>Download reminder</button></div>';
}

function calendarText(item, setting) {
  const format = date => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const text = value => value.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/[,;]/g, "\\$&");
  const [startTime, endTime] = item.time.split(/[–-]/).map(value => value.trim());
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Campus Events//Events//EN", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT", "UID:" + item.id + "-" + item.date + "@campus-week.local", "DTSTAMP:" + format(new Date()),
    "DTSTART:" + format(eventInstant(item.date, startTime)), "DTEND:" + format(eventInstant(item.date, endTime)),
    "SUMMARY:" + text(item.name), "LOCATION:" + text(item.location), "DESCRIPTION:" + text(item.summary)
  ];
  if (setting !== "none" && Object.hasOwn(reminders, setting)) {
    lines.push("BEGIN:VALARM", "TRIGGER:-PT" + setting + "M", "ACTION:DISPLAY", "DESCRIPTION:" + text(item.name), "END:VALARM");
  }
  lines.push("END:VEVENT", "END:VCALENDAR");
  const utf8 = new TextEncoder();
  const fold = line => {
    let output = "";
    let length = 0;
    for (const char of line) {
      const bytes = utf8.encode(char).length;
      if (length + bytes > 75) { output += "\r\n "; length = 1; }
      output += char;
      length += bytes;
    }
    return output;
  };
  return lines.map(fold).join("\r\n") + "\r\n";
}

function downloadCalendar(item) {
  const file = new Blob([calendarText(item, saved[item.id] ?? "none")], {type: "text/calendar;charset=utf-8"});
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = item.id + ".ics";
  document.body.append(link);
  link.click();
  setTimeout(() => { URL.revokeObjectURL(link.href); link.remove(); }, 1000);
}

async function renderSaved() {
  function draw() {
    const items = events.filter(item => Object.hasOwn(saved, item.id));
    $("savedGrid").innerHTML = items.map(item => eventCard(item, "saved")).join("");
    $("nothingSaved").hidden = items.length !== 0;
    $("savedAccountHint").hidden = Boolean(activeProfile.name);
    $("savedStatus").textContent = savedSummaryText();
    drawAttendanceAgenda();
    refreshReminders();
  }

  function refreshReminders() {
    for (const item of events.filter(event => Object.hasOwn(saved, event.id))) {
      const notice = $("notice-" + item.id);
      if (!notice) continue;
      const state = reminderState(item, Object.hasOwn(reminders, saved[item.id]) ? saved[item.id] : "none");
      if (notice.textContent !== state) {
        if (state.startsWith("Reminder:")) $("announcement").textContent = state + " " + item.name;
        notice.textContent = state;
      }
      notice.classList.toggle("due-note", state.startsWith("Reminder:"));
      $("export-" + item.id).hidden = !Object.hasOwn(reminders, saved[item.id]) || saved[item.id] === "none";
    }
  }

  $("savedGrid").addEventListener("change", async event => {
    if (!event.target.matches("[data-reminder]")) return;
    const control = event.target;
    const item = eventById.get(control.dataset.reminder);
    control.disabled = true;
    try {
      await changePlan(item, "reminder", control.value);
      refreshReminders();
      $("announcement").textContent = "Reminder updated. Download the reminder file to receive it in your calendar.";
    } catch (error) {
      control.value = saved[item.id] ?? "none";
      reportProblem(error);
    } finally { control.disabled = false; }
  });
  $("savedGrid").addEventListener("click", async event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.remove) {
      const id = button.dataset.remove;
      button.disabled = true;
      try {
        await changePlan(eventById.get(id), "save", false);
        draw();
        $("announcement").textContent = eventById.get(id).name + " removed.";
        ($("savedGrid").querySelector("button") || $("nothingSaved").querySelector("a")).focus();
      } catch (error) { reportProblem(error); button.disabled = false; }
    }
    if (button.dataset.export) {
      downloadCalendar(eventById.get(button.dataset.export));
      $("announcement").textContent = "Calendar file downloaded.";
    }
  });
  const request = new URLSearchParams(location.search).get("save");
  if (eventById.has(request) && !Object.hasOwn(saved, request)) {
    try { await changePlan(eventById.get(request), "save", true); }
    catch (error) { reportProblem(error); }
  }
  if (request) {
    const url = new URL(location.href);
    url.searchParams.delete("save");
    try { history.replaceState(null, "", url); } catch { /* The saved list still works. */ }
  }
  draw();
  const card = $(location.hash.slice(1));
  if (card?.matches(".event-card, .attendance-item")) {
    requestAnimationFrame(() => {
      card.scrollIntoView({block: "start"});
      card.focus({preventScroll: true});
    });
  }
  setInterval(refreshReminders, 30000);
}

function renderProfile() {
  $("profileInterest").insertAdjacentHTML("beforeend", categoryOptions());
  const form = $("profileForm");
  const password = $("profilePassword");

  function draw() {
    const signedIn = Boolean(activeProfile.name);
    $("profileHeading").textContent = signedIn ? "My profile" : "Log in";
    $("profileIntroduction").textContent = signedIn ? "Update your details and interests." :
      "Welcome to Campus Events. Open your profile to personalize your campus plans.";
    $("profileName").value = activeProfile.name || "";
    $("profileEmail").value = activeProfile.email || "";
    $("profileInterest").value = activeProfile.interest || "";
    $("passwordRow").hidden = signedIn;
    password.disabled = signedIn;
    password.required = !signedIn;
    password.value = "";
    password.setCustomValidity("");
    $("interestRow").hidden = !signedIn;
    $("profileInterest").disabled = !signedIn;
    $("saveProfile").textContent = signedIn ? "Save changes" : "Log in";
    $("saveProfile").disabled = false;
    $("signOut").hidden = !signedIn;
    $("profileSignup").hidden = signedIn;

    const count = events.filter(item => Object.hasOwn(saved, item.id)).length;
    const attending = events.filter(item => going[item.id] === true && eventPhase(item) !== "past").length;
    const initials = signedIn ? activeProfile.name.split(/\s+/).slice(0,2).map(part => part.charAt(0)).join("").toUpperCase() : "CE";
    $("profileSummary").innerHTML = '<div class="profile-icon" aria-hidden="true">' + escapeHtml(initials) + '</div><h2>' +
      (signedIn ? escapeHtml(activeProfile.name) : "Make it your campus") + '</h2>' +
      (signedIn ? '<p>' + escapeHtml(activeProfile.email) + '</p><p>' + count + ' saved events · ' +
        attending + ' attendance plans</p>' : '<p>Save events you care about and plan your next campus experience.</p>') +
      '<div class="action-row"><a class="action filled" href="saved-events.html">My events ↗</a>' +
      (signedIn && Object.hasOwn(categories, activeProfile.interest) ? '<a class="action ghost" href="events.html' +
        encodeParams({category: activeProfile.interest}) + '">' + escapeHtml(categories[activeProfile.interest].name) + ' ↗</a>' : '') + '</div>';
    setProfileNav();
  }

  $("profileName").addEventListener("input", () => $("profileName").setCustomValidity(""));
  password.addEventListener("input", () => password.setCustomValidity(""));

  form.addEventListener("submit", event => {
    event.preventDefault();
    const name = $("profileName").value.trim();
    if (name.length < 2) {
      $("profileName").setCustomValidity("Enter your full name.");
      $("profileName").reportValidity();
      return;
    }
    const alreadyOpen = Boolean(activeProfile.name);
    if (!alreadyOpen && (password.value.length < 8 || password.value.length > 20)) {
      password.setCustomValidity("Use 8–20 characters.");
      password.reportValidity();
      return;
    }
    activeProfile = {
      name,
      email: $("profileEmail").value.trim(),
      interest: $("profileInterest").value
    };
    password.value = "";
    writeStorage(profileKey, activeProfile);
    draw();
    $("profileStatus").textContent = alreadyOpen ? "Your profile was updated." : "Welcome, " + name + ".";
  });

  $("signOut").addEventListener("click", () => {
    activeProfile = {};
    writeStorage(profileKey, activeProfile);
    form.reset();
    draw();
    $("profileStatus").textContent = "You’re signed out.";
    $("profileName").focus();
  });
  draw();
}

function renderSignup() {
  const form = $("signupForm");
  if (activeProfile.name) {
    form.hidden = true;
    $("signupExisting").hidden = false;
    return;
  }

  const nameField = $("signupName");
  const interestField = $("signupInterest");
  interestField.insertAdjacentHTML("beforeend", categoryOptions());
  $("signupSubmit").disabled = false;
  nameField.addEventListener("input", () => nameField.setCustomValidity(""));

  form.addEventListener("submit", event => {
    event.preventDefault();
    const name = nameField.value.trim();
    nameField.setCustomValidity(name.length < 2 ? "Enter your full name." : "");
    if (!form.reportValidity()) return;

    const profile = {name, email: $("signupEmail").value.trim(), interest: interestField.value};
    if (!writeStorage(profileKey, profile)) {
      $("signupStatus").textContent = "Allow browser storage to create your profile.";
      return;
    }
    location.assign("profile.html");
  });
}

function renderContact() {
  const form = $("contactForm");
  const message = $("message");
  const phone = $("phoneNumber");
  const phonePicker = typeof window.intlTelInput === "function" ? window.intlTelInput(phone, {
    initialCountry: "tr",
    countrySearch: true,
    separateDialCode: true,
    countrySelectorMode: "AUTO",
    loadUtils: () => import("https://cdn.jsdelivr.net/npm/intl-tel-input@29.5.13/dist/js/utils.js")
  }) : null;
  let phoneReady = false;
  if (phonePicker) {
    phonePicker.promise.then(() => { phoneReady = true; }).catch(() => {});
  } else {
    $("phoneHelp").textContent = "Include your country code, for example +90.";
  }
  const suggested = new URLSearchParams(location.search).get("event");
  $("fullName").value = activeProfile.name || "";
  $("email").value = activeProfile.email || "";

  function clearDraft() {
    $("characterCount").textContent = message.value.length;
    $("contactStatus").textContent = "";
    $("sendText").hidden = true;
  }
  phone.addEventListener("countrychange", () => {
    phone.setCustomValidity("");
    clearDraft();
  });
  form.addEventListener("input", () => {
    $("fullName").setCustomValidity("");
    message.setCustomValidity("");
    phone.setCustomValidity("");
    clearDraft();
  });
  form.addEventListener("reset", () => {
    $("fullName").setCustomValidity("");
    message.setCustomValidity("");
    phone.setCustomValidity("");
    setTimeout(() => {
      phonePicker?.setSelectedCountry("tr");
      clearDraft();
    }, 0);
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    $("fullName").setCustomValidity($("fullName").value.trim().length < 2 ? "Enter your name." : "");
    message.setCustomValidity(message.value.trim().length < 10 ? "Enter at least 10 characters." : "");
    const enteredNumber = phone.value.trim();
    const dialCode = phonePicker?.getSelectedCountry()?.dialCode;
    const internationalNumber = (enteredNumber.startsWith("+") || !dialCode
      ? enteredNumber : "+" + dialCode + enteredNumber).replace(/[\s().-]/g, "");
    const validPhone = phoneReady ? phonePicker.isValidNumber() : /^\+[1-9]\d{6,14}$/.test(internationalNumber);
    phone.setCustomValidity(validPhone ? "" : "Please enter a valid phone number with the correct country code.");
    if (!form.reportValidity()) return;
    const callbackNumber = phoneReady ? phonePicker.getNumber() : internationalNumber;
    const number = $("contactPhone").getAttribute("href").slice(4);
    const subject = $("subject").value + (suggested ? " — " + suggested.slice(0, 120) : "");
    const body = [subject, message.value.trim(), $("fullName").value.trim() + "\n" + $("email").value.trim() + "\n" + callbackNumber].join("\n\n");
    $("sendText").href = "sms:" + number + "?body=" + encodeURIComponent(body);
    $("sendText").hidden = false;
    $("contactStatus").textContent = "Your message is ready to review and send.";
    $("sendText").focus();
  });
}

function setupBackToTop() {
  const button = $("backToTop");
  function update() {
    button.hidden = window.scrollY < 320;
  }
  window.addEventListener("scroll", update, {passive:true});
  window.addEventListener("pageshow", update);
  button.addEventListener("click", () => {
    document.querySelector(".site-nav .brand").focus({preventScroll:true});
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    window.scrollTo({top:0, behavior});
  });
  update();
}

setupBackToTop();
setProfileNav();
const screens = {
  index: renderHome, events: renderEvents, "event-details": renderDetails,
  "saved-events": renderSaved, profile: renderProfile, signup: renderSignup, contact: renderContact
};
screens[document.body.dataset.page]?.();
