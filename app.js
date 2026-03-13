import { ManagerAgent } from "./agents/managerAgent.js";
import { fallbackBookings, fallbackPhotographers } from "./data/seedData.js";

function toLocalDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

async function loadJson(path, fallbackData) {
  try {
    const response = await fetch(path);

    if (!response.ok) {
      throw new Error(`Failed to load ${path}`);
    }

    const data = await response.json();
    return Array.isArray(data) && data.length > 0 ? data : fallbackData;
  } catch (error) {
    return fallbackData;
  }
}

function formatCurrency(value) {
  if (typeof value !== "number") {
    return "Not quoted";
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function decisionTone(status) {
  return status === "accepted" ? "accepted" : "rejected";
}

function renderSummary(processedBookings) {
  const accepted = processedBookings.filter(
    (booking) => booking.status === "accepted",
  ).length;
  const rejected = processedBookings.length - accepted;
  const revenue = processedBookings.reduce((sum, booking) => {
    return sum + (booking.finalPrice ?? 0);
  }, 0);

  document.querySelector("[data-summary='accepted']").textContent = accepted;
  document.querySelector("[data-summary='rejected']").textContent = rejected;
  document.querySelector("[data-summary='revenue']").textContent =
    formatCurrency(revenue);
}

function renderPhotographers(photographers) {
  const container = document.querySelector("[data-photographers]");
  container.innerHTML = photographers
    .map((photographer) => {
      return `
        <article class="photographer-card">
          <div>
            <p class="eyebrow">${photographer.homeBase.city}</p>
            <h3>${photographer.name}</h3>
          </div>
          <p class="rating">${photographer.rating.toFixed(1)} rating</p>
          <p>${photographer.specialties.join(" | ")}</p>
        </article>
      `;
    })
    .join("");
}

function renderBookings(processedBookings) {
  const container = document.querySelector("[data-bookings]");
  container.innerHTML = processedBookings
    .map((booking) => {
      const breakdown = booking.priceBreakdown
        ? `
          <div class="price-breakdown">
            <span>Base ${formatCurrency(booking.priceBreakdown.basePrice)}</span>
            <span>Travel ${formatCurrency(booking.priceBreakdown.distanceFee)}</span>
            <span>Priority x${booking.priceBreakdown.urgencyMultiplier}</span>
          </div>
        `
        : `<div class="price-breakdown"><span>No quote created</span></div>`;

      const timeline = booking.timeline
        .map(
          (entry) =>
            `<li><strong>${entry.stage}</strong> ${entry.detail}</li>`,
        )
        .join("");

      return `
        <article class="booking-card ${decisionTone(booking.status)}">
          <div class="booking-header">
            <div>
              <p class="eyebrow">${booking.eventType}</p>
              <h3>${booking.clientName}</h3>
            </div>
            <span class="status-pill ${decisionTone(booking.status)}">${booking.status}</span>
          </div>
          <dl class="booking-meta">
            <div><dt>Date</dt><dd>${booking.eventDate}</dd></div>
            <div><dt>City</dt><dd>${booking.location.city}</dd></div>
            <div><dt>Photographer</dt><dd>${booking.assignedPhotographerName ?? "Unassigned"}</dd></div>
            <div><dt>Distance</dt><dd>${booking.distanceMiles ?? "N/A"} ${booking.distanceMiles ? "mi" : ""}</dd></div>
          </dl>
          <p class="decision">${booking.reason}</p>
          <p class="price">${formatCurrency(booking.finalPrice)}</p>
          ${breakdown}
          <ul class="timeline">${timeline}</ul>
        </article>
      `;
    })
    .join("");
}

function wireForm(bookings, photographers, refresh) {
  const form = document.querySelector("[data-booking-form]");
  const eventDateInput = form.querySelector("input[name='eventDate']");

  if (eventDateInput && !eventDateInput.value) {
    const suggestedDate = new Date();
    suggestedDate.setDate(suggestedDate.getDate() + 7);
    eventDateInput.value = toLocalDateInputValue(suggestedDate);
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const formData = new FormData(form);
    bookings.unshift({
      id: `req-${Date.now()}`,
      clientName: formData.get("clientName"),
      eventType: formData.get("eventType"),
      eventDate: formData.get("eventDate"),
      priority: formData.get("priority"),
      requestedHours: Number(formData.get("requestedHours")),
      location: {
        city: formData.get("city"),
        lat: Number(formData.get("lat")),
        lng: Number(formData.get("lng")),
      },
    });

    refresh(bookings, photographers);
    form.reset();
  });
}

function refreshDashboard(bookings, photographers) {
  const managerAgent = new ManagerAgent(photographers);
  const processedBookings = managerAgent.processBookings(bookings);

  renderSummary(processedBookings);
  renderPhotographers(photographers);
  renderBookings(processedBookings);
}

async function main() {
  const photographers = await loadJson(
    "./data/photographers.json",
    fallbackPhotographers,
  );
  const bookings = await loadJson("./data/bookings.json", fallbackBookings);

  refreshDashboard(bookings, photographers);
  wireForm(bookings, photographers, refreshDashboard);
}

main();
