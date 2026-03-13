const STANDARD_MIN_LEAD_DAYS = 2;
const RUSH_MIN_LEAD_DAYS = 0;

function parseLocalDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);

  if (!year || !month || !day) {
    return null;
  }

  return new Date(year, month - 1, day);
}

function getLeadDays(eventDate) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = parseLocalDate(eventDate);

  if (!target) {
    return Number.NaN;
  }

  const diffMs = target.getTime() - today.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export class BookingAgent {
  reviewRequest(request, photographers) {
    const timeline = [];
    const minLeadDays = request.priority === "rush"
      ? RUSH_MIN_LEAD_DAYS
      : STANDARD_MIN_LEAD_DAYS;

    if (!request.clientName || !request.eventType || !request.eventDate) {
      return {
        accepted: false,
        reason: "Missing required booking details.",
        timeline: [
          {
            stage: "booking",
            detail: "Required booking fields were incomplete.",
          },
        ],
      };
    }

    const leadDays = getLeadDays(request.eventDate);

    if (Number.isNaN(leadDays)) {
      return {
        accepted: false,
        reason: "The event date is invalid.",
        timeline: [
          {
            stage: "booking",
            detail: "The event date could not be parsed.",
          },
        ],
      };
    }

    timeline.push({
      stage: "booking",
      detail: `${leadDays} days of lead time detected for the request.`,
    });

    if (leadDays < 0) {
      return {
        accepted: false,
        reason: "Bookings cannot be scheduled in the past.",
        timeline,
      };
    }

    if (leadDays < minLeadDays) {
      return {
        accepted: false,
        reason: `This ${request.priority ?? "standard"} booking requires at least ${minLeadDays} days notice.`,
        timeline,
      };
    }

    const availablePhotographers = photographers.filter((photographer) => {
      const isAvailable = !photographer.unavailableDates.includes(
        request.eventDate,
      );
      const supportsEvent = photographer.specialties.includes(request.eventType);

      return isAvailable && supportsEvent;
    });

    timeline.push({
      stage: "booking",
      detail: `${availablePhotographers.length} photographers match the date and event type.`,
    });

    if (availablePhotographers.length === 0) {
      return {
        accepted: false,
        reason: "No photographers are available for this event type and date.",
        timeline,
      };
    }

    return {
      accepted: true,
      availablePhotographers,
      timeline,
    };
  }
}
