import type { DisputedAreaEntry } from './manifest.js';

/**
 * Default user-editable disputed-area warning list.
 * The app never draws or decides political borders; it warns the creator to verify official sources.
 */
export const DEFAULT_DISPUTED_AREAS: readonly DisputedAreaEntry[] = [
  {
    id: 'south-china-sea',
    name: 'Biển Đông / South China Sea',
    bbox: [105.0, 3.0, 121.0, 23.5],
    note: 'Vùng có tranh chấp chủ quyền; hãy kiểm tra nguồn chính thống và ghi chú rõ bản đồ minh họa.',
  },
  {
    id: 'crimea',
    name: 'Crimea',
    bbox: [32.4, 44.3, 36.7, 46.2],
    note: 'Khu vực tranh chấp hiện đại; ghi rõ mốc thời gian lịch sử khi thể hiện đường biên.',
  },
  {
    id: 'kashmir',
    name: 'Kashmir',
    bbox: [72.5, 32.0, 79.8, 37.1],
    note: 'Khu vực tranh chấp; kiểm tra nguồn và mốc năm lịch sử trước khi xuất.',
  },
];
