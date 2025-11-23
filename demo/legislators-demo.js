import { loadLegislators, searchByName, filterByState, filterByChamber } from "../src/legislators.js";

const searchInput = document.getElementById("search-input");
const stateSelect = document.getElementById("state-select");
const chamberSelect = document.getElementById("chamber-select");
const resultsContainer = document.getElementById("results");
const statusEl = document.getElementById("status");

let allLegislators = [];

async function init() {
  setStatus("Loading...");
  try {
    allLegislators = await loadLegislators();
    populateStates(allLegislators);
    render(applyFilters());
    setStatus(`Loaded ${allLegislators.length} legislators.`);
  } catch (err) {
    console.error(err);
    setStatus(`Error: ${err.message || err}`, true);
  }
}

function populateStates(legislators) {
  const states = Array.from(new Set(legislators.map((l) => l.state))).filter(Boolean).sort();
  states.forEach((state) => {
    const option = document.createElement("option");
    option.value = state;
    option.textContent = state;
    stateSelect.appendChild(option);
  });
}

function applyFilters() {
  let list = [...allLegislators];
  list = searchByName(list, searchInput.value);
  list = filterByState(list, stateSelect.value);
  list = filterByChamber(list, chamberSelect.value);
  return list;
}

function render(list) {
  if (!list.length) {
    resultsContainer.innerHTML = "<p>No matches.</p>";
    return;
  }

  const rows = list
    .map(
      (l) =>
        `<tr><td>${l.fullName}</td><td>${l.state}</td><td>${l.chamber}</td><td>${l.party}</td><td>${l.district || ""}</td></tr>`
    )
    .join("");

  resultsContainer.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>State</th>
          <th>Chamber</th>
          <th>Party</th>
          <th>District</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>
  `;
}

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.style.color = isError ? "red" : "#555";
}

searchInput.addEventListener("input", () => render(applyFilters()));
stateSelect.addEventListener("change", () => render(applyFilters()));
chamberSelect.addEventListener("change", () => render(applyFilters()));

init();
