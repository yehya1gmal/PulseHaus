// PulseHaus discovery interactions: categories, search, countdown, navigation, and selected event state.
const events = {
  neon: { name: "Neon Fields: Summer Opening", shortName: "Neon Fields", meta: "Harbor Room · Friday, 14 June · 20:00", time: "Fri, 14 Jun · 20:00", date: "14\nJUN", category: "CONCERT · HARBOR ROOM", color: "#d6ff49" },
  future: { name: "Future Form: Creative Systems", shortName: "Future Form", meta: "Foundry Hall · Saturday, 21 June · 09:30", time: "Sat, 21 Jun · 09:30", date: "21\nJUN", category: "CONFERENCE · FOUNDRY HALL", color: "#a58cff" },
  form: { name: "Make Space: Clay & Conversation", shortName: "Make Space", meta: "Studio 04 · Thursday, 26 June · 18:30", time: "Thu, 26 Jun · 18:30", date: "26\nJUN", category: "WORKSHOP · STUDIO 04", color: "#55e4ea" },
  sunday: { name: "Sunday Common: Food, Music & Makers", shortName: "Sunday Common", meta: "Riverside Park · Sunday, 06 July · 13:00", time: "Sun, 06 Jul · 13:00", date: "06\nJUL", category: "FESTIVAL · RIVERSIDE PARK", color: "#ff6388" },
};

const state = { selectedEvent: "neon", activeFilter: "all", search: "" };
const searchInput = document.querySelector("#event-search");
const eventCards = [...document.querySelectorAll(".event-card")];
const emptyEvents = document.querySelector("#empty-events");

function updateEventCards() {
  let visible = 0;
  eventCards.forEach((card) => {
    const event = events[card.dataset.event];
    const text = `${event.name} ${event.meta} ${card.dataset.category}`.toLowerCase();
    const categoryMatch = state.activeFilter === "all" || card.dataset.category === state.activeFilter;
    const searchMatch = text.includes(state.search.toLowerCase().trim());
    const show = categoryMatch && searchMatch;
    card.hidden = !show;
    if (show) visible += 1;
  });
  emptyEvents.hidden = visible !== 0;
}

document.querySelectorAll(".filter-pill").forEach((button) => button.addEventListener("click", () => {
  state.activeFilter = button.dataset.filter;
  document.querySelectorAll(".filter-pill").forEach((item) => item.classList.toggle("active", item === button));
  updateEventCards();
}));

searchInput.addEventListener("input", (event) => { state.search = event.target.value; updateEventCards(); });

function chooseEvent(eventId) {
  const event = events[eventId];
  state.selectedEvent = eventId;
  document.querySelector("#event-select").value = eventId;
  document.querySelector("#selected-event-name").textContent = event.name;
  document.querySelector("#selected-event-meta").textContent = event.meta;
  document.querySelector(".event-color").style.background = event.color;
  document.querySelector("#order-event-name").textContent = event.shortName;
  document.querySelector("#order-event-time").textContent = event.time;
  document.querySelector("#order-event-category").textContent = event.category;
  document.querySelector("#order-date").innerHTML = event.date.replace("\n", "<br>");
}

document.querySelectorAll("[data-select-event]").forEach((button) => button.addEventListener("click", () => {
  chooseEvent(button.dataset.selectEvent);
  document.querySelector("#book").scrollIntoView({ behavior: "smooth", block: "start" });
}));
document.querySelector("#event-select").addEventListener("change", (event) => chooseEvent(event.target.value));
document.querySelectorAll("[data-scroll]").forEach((button) => button.addEventListener("click", () => document.querySelector(button.dataset.scroll)?.scrollIntoView({ behavior: "smooth" })));

const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector(".main-nav");
menuToggle.addEventListener("click", () => {
  const open = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
});
mainNav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => { mainNav.classList.remove("open"); menuToggle.setAttribute("aria-expanded", "false"); }));

function updateCountdown() {
  const target = new Date();
  target.setDate(target.getDate() + 2);
  target.setHours(target.getHours() + 13, 44, 0, 0);
  const remaining = Math.max(target - new Date(), 0);
  const days = Math.floor(remaining / 86400000);
  const hours = Math.floor((remaining % 86400000) / 3600000);
  const minutes = Math.floor((remaining % 3600000) / 60000);
  document.querySelector("#mini-days").textContent = String(days).padStart(2, "0");
  document.querySelector("#mini-hours").textContent = String(hours).padStart(2, "0");
  document.querySelector("#mini-minutes").textContent = String(minutes).padStart(2, "0");
}
updateCountdown();
setInterval(updateCountdown, 60000);

// Booking desk interactions: seat inventory, ticket tier, promo calculation, form validation, and digital ticket.
const booking = {
  ticket: "standard",
  ticketPrice: 35,
  seats: [],
  promoApplied: false,
};
const seatMap = document.querySelector("#seat-map");
const occupiedSeats = new Set(["A2", "A7", "B3", "C5", "D1", "E8"]);
const seatRows = ["A", "B", "C", "D", "E"];

function buildSeatMap() {
  seatMap.innerHTML = "";
  seatRows.forEach((row) => {
    for (let number = 1; number <= 8; number += 1) {
      const seatId = `${row}${number}`;
      const button = document.createElement("button");
      button.type = "button";
      button.className = `seat${occupiedSeats.has(seatId) ? " occupied" : " available"}`;
      button.dataset.seat = seatId;
      button.textContent = seatId;
      button.disabled = occupiedSeats.has(seatId);
      button.setAttribute("aria-label", `Seat ${seatId}${occupiedSeats.has(seatId) ? ", unavailable" : ""}`);
      button.addEventListener("click", () => toggleSeat(seatId, button));
      seatMap.appendChild(button);
    }
  });
}

function toggleSeat(seatId, element) {
  const selectionIndex = booking.seats.indexOf(seatId);
  if (selectionIndex >= 0) {
    booking.seats.splice(selectionIndex, 1);
    element.classList.remove("selected");
    element.classList.add("available");
    element.setAttribute("aria-label", `Seat ${seatId}`);
  } else {
    if (booking.seats.length >= 6) {
      document.querySelector("#selected-seat-text").textContent = "Maximum 6 seats";
      return;
    }
    booking.seats.push(seatId);
    element.classList.remove("available");
    element.classList.add("selected");
    element.setAttribute("aria-label", `Seat ${seatId}, selected`);
  }
  updateOrder();
}

function formatMoney(value) { return `$${value.toFixed(2)}`; }

function updateOrder() {
  const quantity = booking.seats.length;
  const subtotal = booking.ticketPrice * quantity;
  const discount = booking.promoApplied ? subtotal * 0.1 : 0;
  const ticketName = booking.ticket.charAt(0).toUpperCase() + booking.ticket.slice(1);
  document.querySelector("#selected-seat-text").textContent = quantity ? booking.seats.join(", ") : "None";
  document.querySelector("#summary-ticket").textContent = `${ticketName} × ${quantity}`;
  document.querySelector("#summary-seats").textContent = quantity ? booking.seats.join(", ") : "Choose seats";
  document.querySelector("#summary-quantity").textContent = `${quantity} ${quantity === 1 ? "ticket" : "tickets"}`;
  document.querySelector("#summary-subtotal").textContent = formatMoney(subtotal);
  document.querySelector("#summary-discount").textContent = `−${formatMoney(discount)}`;
  document.querySelector("#summary-total").textContent = formatMoney(subtotal - discount);
  document.querySelector("#available-seats").textContent = String(42 - quantity);
}

document.querySelectorAll(".ticket-type").forEach((button) => button.addEventListener("click", () => {
  booking.ticket = button.dataset.ticket;
  booking.ticketPrice = Number(button.dataset.price);
  document.querySelectorAll(".ticket-type").forEach((item) => item.classList.toggle("active", item === button));
  updateOrder();
}));

document.querySelector("#apply-promo").addEventListener("click", () => {
  const code = document.querySelector("#promo-code").value.trim().toUpperCase();
  const message = document.querySelector("#promo-message");
  booking.promoApplied = code === "PULSE10";
  message.className = booking.promoApplied ? "success" : "error";
  message.textContent = booking.promoApplied ? "PULSE10 applied — 10% is off your total." : "That code is not active. Try PULSE10.";
  updateOrder();
});

document.querySelector("#continue-booking").addEventListener("click", () => {
  if (booking.seats.length === 0) {
    document.querySelector("#summary-seats").textContent = "Select at least one seat";
    document.querySelector("#seating-title").scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  document.querySelector("#details").scrollIntoView({ behavior: "smooth", block: "start" });
  document.querySelector("#full-name").focus();
});

function clearFieldErrors() {
  document.querySelectorAll(".field-error").forEach((element) => { element.textContent = ""; });
  document.querySelectorAll(".booking-form input, .booking-form select").forEach((element) => element.classList.remove("invalid"));
}

function setFieldError(field, message) {
  field.classList.add("invalid");
  field.parentElement.querySelector(".field-error").textContent = message;
}

document.querySelector("#booking-form").addEventListener("submit", (event) => {
  event.preventDefault();
  clearFieldErrors();
  let valid = true;
  const name = document.querySelector("#full-name");
  const email = document.querySelector("#email");
  const phone = document.querySelector("#phone");
  const payment = document.querySelector("#payment");
  if (booking.seats.length === 0) {
    document.querySelector("#summary-seats").textContent = "Select at least one seat";
    document.querySelector("#book").scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  if (name.value.trim().length < 2) { setFieldError(name, "Enter your full name."); valid = false; }
  if (!/^\S+@\S+\.\S+$/.test(email.value)) { setFieldError(email, "Enter a valid email address."); valid = false; }
  if (phone.value.replace(/\D/g, "").length < 8) { setFieldError(phone, "Enter a valid phone number."); valid = false; }
  if (!payment.value) { setFieldError(payment, "Choose a payment method."); valid = false; }
  if (!valid) return;

  const eventInfo = events[state.selectedEvent];
  document.querySelector("#confirmation-copy").textContent = `Thanks, ${name.value.trim().split(" ")[0]}. Your digital ticket for ${eventInfo.shortName} is ready.`;
  document.querySelector("#ticket-event-name").textContent = eventInfo.shortName.toUpperCase();
  document.querySelector("#ticket-event-meta").textContent = eventInfo.time.toUpperCase();
  document.querySelector("#ticket-guest").textContent = name.value.trim().toUpperCase();
  document.querySelector("#ticket-seats").textContent = booking.seats.join(", ");
  document.querySelector("#ticket-type").textContent = booking.ticket.toUpperCase();
  document.querySelector("#confirmation").hidden = false;
  document.body.style.overflow = "hidden";
});

function closeConfirmation() {
  document.querySelector("#confirmation").hidden = true;
  document.body.style.overflow = "";
  document.querySelector("#events").scrollIntoView({ behavior: "smooth" });
}
document.querySelector("#close-confirmation").addEventListener("click", closeConfirmation);
document.querySelector("#close-confirmation-button").addEventListener("click", closeConfirmation);

document.querySelector("#reset-order").addEventListener("click", () => {
  booking.seats = [];
  booking.ticket = "standard";
  booking.ticketPrice = 35;
  booking.promoApplied = false;
  document.querySelector("#promo-code").value = "";
  document.querySelector("#promo-message").className = "";
  document.querySelector("#promo-message").innerHTML = "Use <b>PULSE10</b> for 10% off.";
  document.querySelectorAll(".ticket-type").forEach((button) => button.classList.toggle("active", button.dataset.ticket === "standard"));
  buildSeatMap();
  updateOrder();
});

buildSeatMap();
updateOrder();
