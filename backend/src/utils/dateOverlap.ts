/**
 * Memeriksa apakah dua interval setengah terbuka [startA, endA) dan [startB, endB) bertabrakan.
 * Aturan: startA < endB AND endA > startB
 * Karena perbandingan ketat (< dan >), interval bersebelahan tepat (endA === startB) TIDAK bentrok.
 */
export function isOverlapping(startA: Date, endA: Date, startB: Date, endB: Date): boolean {
  return startA.getTime() < endB.getTime() && endA.getTime() > startB.getTime();
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}
