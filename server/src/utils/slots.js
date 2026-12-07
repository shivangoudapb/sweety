export const SLOTS = [
  { key: 'morning', label: 'Morning (fasting)' },
  { key: 'after_breakfast', label: 'After breakfast' },
  { key: 'after_lunch', label: 'After lunch' },
  { key: 'after_dinner', label: 'After dinner' },
];

const SLOT_BY_KEY = new Map(SLOTS.map((s) => [s.key, s]));

export function isValidSlot(slot) {
  return SLOT_BY_KEY.has(slot);
}

export function getSlotLabel(slot) {
  return SLOT_BY_KEY.get(slot)?.label ?? slot;
}

export function slotOrderIndex(slot) {
  const index = SLOTS.findIndex((s) => s.key === slot);
  return index === -1 ? 999 : index;
}
