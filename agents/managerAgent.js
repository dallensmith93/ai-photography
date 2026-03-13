import { BookingAgent } from "./bookingAgent.js";
import { TravelAgent } from "./travelAgent.js";
import { PricingAgent } from "./pricingAgent.js";

export class ManagerAgent {
  constructor(photographers) {
    this.photographers = photographers;
    this.bookingAgent = new BookingAgent();
    this.travelAgent = new TravelAgent();
    this.pricingAgent = new PricingAgent();
  }

  evaluateBooking(request) {
    const bookingReview = this.bookingAgent.reviewRequest(
      request,
      this.photographers,
    );

    if (!bookingReview.accepted) {
      return {
        ...request,
        status: "rejected",
        reason: bookingReview.reason,
        assignedPhotographerId: null,
        assignedPhotographerName: null,
        distanceMiles: null,
        finalPrice: null,
        timeline: bookingReview.timeline,
      };
    }

    const assignment = this.travelAgent.assignPhotographer(
      request,
      bookingReview.availablePhotographers,
    );

    if (!assignment.accepted) {
      return {
        ...request,
        status: "rejected",
        reason: assignment.reason,
        assignedPhotographerId: null,
        assignedPhotographerName: null,
        distanceMiles: null,
        finalPrice: null,
        timeline: [
          ...bookingReview.timeline,
          {
            stage: "travel",
            detail: assignment.reason,
          },
        ],
      };
    }

    const pricing = this.pricingAgent.calculatePrice(request, assignment);

    return {
      ...request,
      status: "accepted",
      reason: "Booking accepted and photographer assigned.",
      assignedPhotographerId: assignment.photographer.id,
      assignedPhotographerName: assignment.photographer.name,
      distanceMiles: assignment.distanceMiles,
      finalPrice: pricing.finalPrice,
      priceBreakdown: pricing.breakdown,
      timeline: [
        ...bookingReview.timeline,
        {
          stage: "travel",
          detail: `${assignment.photographer.name} selected at ${assignment.distanceMiles} miles away.`,
        },
        {
          stage: "pricing",
          detail: `Final price calculated at $${pricing.finalPrice}.`,
        },
      ],
    };
  }

  processBookings(bookings) {
    return bookings.map((booking) => this.evaluateBooking(booking));
  }
}
