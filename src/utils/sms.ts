import * as Location from 'expo-location';
import { getSOSTemplate } from './storage';

/**
 * Build the SOS distress message body in Bengali.
 * Interpolates {LOCATION_URL} and {TIMESTAMP} tags if present in custom template.
 * If tags are absent, appends location & timestamp at the bottom.
 */
export async function buildSOSMessage(
  location: Location.LocationObject | null,
  overrideMessage?: string
): Promise<string> {
  const lat = location?.coords.latitude;
  const lng = location?.coords.longitude;
  const mapsUrl =
    lat && lng
      ? `https://maps.google.com/?q=${lat},${lng}`
      : 'অজ্ঞাত স্থান (GPS অনুপলব্ধ)';

  const now = new Date();
  const timeStr = now.toLocaleTimeString('bn-BD', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const dateStr = now.toLocaleDateString('bn-BD', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const fullTime = `${dateStr}, ${timeStr}`;

  let template = overrideMessage || (await getSOSTemplate());

  const hasLocationTag = template.includes('{LOCATION_URL}');
  const hasTimestampTag = template.includes('{TIMESTAMP}');

  if (hasLocationTag || hasTimestampTag) {
    // Dynamic tag substitution
    template = template
      .replace(/{LOCATION_URL}/g, mapsUrl)
      .replace(/{TIMESTAMP}/g, fullTime);
    return `[🆘 অধিকার জরুরি এসওএস]\n${template}`;
  } else {
    // Default fallback: append at bottom
    return `[🆘 অধিকার জরুরি এসওএস]\n${template}\n📍 স্থান: ${mapsUrl}\n🕐 সময়: ${fullTime}`;
  }
}

/**
 * Build the "I'm Safe" follow-up message in Bengali.
 */
export function buildSafeMessage(): string {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('bn-BD', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return `[✅ অধিকার নিরাপদ বার্তা]\nআমি এখন নিরাপদ আছি। চিন্তার কোনো কারণ নেই।\n🕐 সময়: ${timeStr}`;
}
