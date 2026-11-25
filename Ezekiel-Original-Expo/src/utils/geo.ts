const KNOWN_LOCATIONS: { match: RegExp; area: string; state: string; latitude: number; longitude: number }[] = [
  { match: /\b(alakahia|choba|uniport)\b/i, area: 'Alakahia', state: 'Rivers State', latitude: 4.8967, longitude: 6.9242 },
  { match: /\b(rumuokoro|rumuola|gra|port\s*harcourt|rivers)\b/i, area: 'Port Harcourt', state: 'Rivers State', latitude: 4.8156, longitude: 7.0498 },
  { match: /\b(lekki|ikoyi|victoria\s*island|vi|ajah)\b/i, area: 'Lekki', state: 'Lagos State', latitude: 6.4698, longitude: 3.5852 },
  { match: /\b(yaba|surulere|ikeja|maryland|lagos)\b/i, area: 'Ikeja', state: 'Lagos State', latitude: 6.6018, longitude: 3.3515 },
  { match: /\b(wuse|maitama|garki|asokoro|gwarinpa|abuja|fct)\b/i, area: 'Wuse', state: 'FCT Abuja', latitude: 9.0765, longitude: 7.3986 },
  { match: /\b(ibadan|bodija|oyo)\b/i, area: 'Ibadan', state: 'Oyo State', latitude: 7.3775, longitude: 3.947 },
  { match: /\b(enugu|new\s*haven|independence\s*layout)\b/i, area: 'Enugu', state: 'Enugu State', latitude: 6.4584, longitude: 7.5464 },
  { match: /\b(kano|sabon\s*gari)\b/i, area: 'Kano', state: 'Kano State', latitude: 12.0022, longitude: 8.592 },
];

export function inferNigerianLocation(
  line: string,
  coords?: { latitude?: number; longitude?: number; area?: string; state?: string },
): { area: string; state: string; latitude: number; longitude: number } {
  const known = KNOWN_LOCATIONS.find((loc) => loc.match.test(line));
  const parts = line
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  const guessedArea = coords?.area || known?.area || (parts.length > 1 ? parts[parts.length - 1] : parts[0]) || 'Alakahia';
  const guessedState = coords?.state || known?.state || 'Rivers State';

  return {
    area: guessedArea.slice(0, 100),
    state: guessedState.slice(0, 50),
    latitude: typeof coords?.latitude === 'number' ? coords.latitude : (known?.latitude ?? 4.8967),
    longitude: typeof coords?.longitude === 'number' ? coords.longitude : (known?.longitude ?? 6.9242),
  };
}
