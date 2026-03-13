const BASE_PRICING = {
  wedding: 2200,
  portrait: 450,
  brand: 900,
  event: 1200,
};

export class PricingAgent {
  calculatePrice(request, assignment) {
    const basePrice = BASE_PRICING[request.eventType] ?? 600;
    const distanceFee = assignment.distanceMiles <= 30
      ? 0
      : (assignment.distanceMiles - 30) * 1.75;
    const urgencyMultiplier = request.priority === "rush" ? 1.25 : 1;
    const finalPrice = Math.round((basePrice + distanceFee) * urgencyMultiplier);

    return {
      finalPrice,
      breakdown: {
        basePrice,
        distanceFee: Math.round(distanceFee),
        urgencyMultiplier,
      },
    };
  }
}
