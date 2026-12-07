export const DIVISION_COORDS = {
  Barishal: { lat: 22.701, lng: 90.37 },
  Chattogram: { lat: 22.3569, lng: 91.7832 },
  Dhaka: { lat: 23.8103, lng: 90.4125 },
  Khulna: { lat: 22.8456, lng: 89.5403 },
  Mymensingh: { lat: 24.7471, lng: 90.4203 },
  Rajshahi: { lat: 24.3636, lng: 88.6241 },
  Rangpur: { lat: 25.7439, lng: 89.2752 },
  Sylhet: { lat: 24.8949, lng: 91.8687 },
};

export function branchPoint(branch) {
  const lat = branch?.location?.lat;
  const lng = branch?.location?.lng;

  if (lat != null && lng != null) {
    return { lat, lng, approximate: false };
  }

  const fallback = DIVISION_COORDS[branch?.division];

  if (!fallback) {
    return null;
  }

  return { ...fallback, approximate: true };
}
