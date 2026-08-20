export type WristColor = 'red' | 'blue' | 'green' | 'yellow' | 'orange' | 'purple';

export type Duration = 30 | 60;

export type Gender = 'male' | 'female' | 'other';

export type BookingType = 'individual' | 'group';

export type SocksOption = 'with_socks' | 'without_socks';

export type SockSize = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
export type SockSizes = Record<SockSize, number>;

export const SOCK_SIZE_OPTIONS: SockSize[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export const createEmptySockSizes = (): SockSizes => ({
  XS: 0,
  S: 0,
  M: 0,
  L: 0,
  XL: 0,
  XXL: 0,
});

export const getTotalSockCount = (sizes: SockSizes): number => {
  return Object.values(sizes).reduce((sum, count) => sum + count, 0);
};

export type AccompaniedByType = 'parent' | 'guardian' | 'individual_group';

export type CardType = 'new_card' | 'old_card';

export interface Participant {
  id: string;
  name: string;
  age: number;
  gender: Gender;
  weight: number;
  dressColor: string;
  duration: Duration;
  wristColor: WristColor;
  addedAt?: string;
}

export interface WaiverForm {
  id: string;
  date: string;
  wristColor: WristColor;
  duration: Duration;
  bookingType: BookingType;
  accompaniedByType: AccompaniedByType;
  guardianName: string;
  mobileNumber: string;
  participants: Participant[];
  groupSize?: number;
  signature: string;
  termsAccepted: boolean;
  submittedAt: string;
  status: 'pending' | 'checked-in' | 'completed';
  entryTime?: string;
  exitTime?: string;
  socks?: SocksOption;
  socksCount?: number;
  sockSizes?: SockSizes;
  cardType?: CardType;
  cardNumber?: string;
}

export const WRIST_COLORS: { value: WristColor; label: string; hex: string }[] = [
  { value: 'red', label: 'Red', hex: '#ef4444' },
  { value: 'blue', label: 'Blue', hex: '#3b82f6' },
  { value: 'green', label: 'Green', hex: '#22c55e' },
  { value: 'yellow', label: 'Yellow', hex: '#eab308' },
  { value: 'orange', label: 'Orange', hex: '#f97316' },
  { value: 'purple', label: 'Purple', hex: '#a855f7' },
];
