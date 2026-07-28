import { IncidentLog } from '../types';

/**
 * Generate a plain-text report from a list of incident logs.
 * Suitable for sharing via clipboard or file export.
 */
export function generateLogReport(logs: IncidentLog[]): string {
  if (logs.length === 0) {
    return 'কোনো ঘটনার রেকর্ড নেই।';
  }

  const header = `═══════════════════════════════
   অধিকার — ঘটনা রিপোর্ট
   রপ্তানির তারিখ: ${new Date().toLocaleDateString('bn-BD')}
   মোট ঘটনা: ${logs.length}টি
═══════════════════════════════\n\n`;

  const entries = logs
    .map((log, i) => {
      const date = new Date(log.timestamp);
      const dateStr = date.toLocaleDateString('bn-BD', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
      const timeStr = date.toLocaleTimeString('bn-BD', {
        hour: '2-digit',
        minute: '2-digit',
      });

      let entry = `[ঘটনা #${i + 1}]\n`;
      entry += `📅 তারিখ: ${dateStr}, ${timeStr}\n`;
      entry += `📝 বিবরণ: ${log.note}\n`;

      if (log.badge_number) {
        entry += `🪪 ব্যাজ নম্বর: ${log.badge_number}\n`;
      }
      if (log.officer_name) {
        entry += `👤 কর্মকর্তা: ${log.officer_name}\n`;
      }
      if (log.location_lat && log.location_lng) {
        entry += `📍 স্থান: ${log.location_lat.toFixed(4)}, ${log.location_lng.toFixed(4)}\n`;
        entry += `🗺️ ম্যাপ: https://maps.google.com/?q=${log.location_lat},${log.location_lng}\n`;
      }
      if (log.location_name) {
        entry += `📌 এলাকা: ${log.location_name}\n`;
      }

      entry += `───────────────────────────────`;
      return entry;
    })
    .join('\n\n');

  const footer = `\n\n═══════════════════════════════
   রিপোর্টটি অধিকার অ্যাপ থেকে তৈরি
   ⚖️ নাগরিক সুরক্ষা ও আইনি সচেতনতা
═══════════════════════════════`;

  return header + entries + footer;
}
