function toRadians(value) {
  return (value * Math.PI) / 180;
}

function haversineMiles(origin, destination) {
  const earthRadiusMiles = 3958.8;
  const dLat = toRadians(destination.lat - origin.lat);
  const dLng = toRadians(destination.lng - origin.lng);
  const lat1 = toRadians(origin.lat);
  const lat2 = toRadians(destination.lat);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLng / 2) *
      Math.sin(dLng / 2) *
      Math.cos(lat1) *
      Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(earthRadiusMiles * c);
}

export class TravelAgent {
  assignPhotographer(request, photographers) {
    if (!request.location || typeof request.location.lat !== "number") {
      return {
        accepted: false,
        reason: "The booking location is invalid.",
      };
    }

    const ranked = photographers
      .map((photographer) => {
        const distanceMiles = haversineMiles(
          photographer.homeBase,
          request.location,
        );

        return {
          photographer,
          distanceMiles,
          score: photographer.rating * 20 - distanceMiles,
        };
      })
      .sort((left, right) => right.score - left.score);

    const best = ranked[0];

    if (!best) {
      return {
        accepted: false,
        reason: "No photographers are eligible for assignment.",
      };
    }

    if (best.distanceMiles > 250) {
      return {
        accepted: false,
        reason: "No photographer can cover this location within the travel limit.",
      };
    }

    return {
      accepted: true,
      photographer: best.photographer,
      distanceMiles: best.distanceMiles,
    };
  }
}
