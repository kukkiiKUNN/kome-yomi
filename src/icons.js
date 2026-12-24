// 自分で描いた線のアイコン
const line = (inside) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inside}</svg>`;
const solid = (inside) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${inside}</svg>`;

const icons = {
  pause: solid('<rect x="6.2" y="5" width="4" height="14" rx="1.3"/><rect x="13.8" y="5" width="4" height="14" rx="1.3"/>'),
  play: solid('<path d="M7.5 5.9c0-1.1 1.2-1.8 2.2-1.2l9 6.1c.9.6.9 1.8 0 2.4l-9 6.1c-1 .6-2.2-.1-2.2-1.2z"/>'),
  skip: solid('<path d="M4.5 6.6c0-1 1.1-1.6 2-1.1l8 5.4c.8.5.8 1.7 0 2.2l-8 5.4c-.9.5-2-.1-2-1.1z"/><rect x="17" y="5.2" width="2.6" height="13.6" rx="1.2"/>'),
  clear: line('<path d="M4 6.5h16M4 12h9M4 17.5h7M16 15l5 5M21 15l-5 5"/>'),
  sound: line('<path d="M4 9.8v4.4c0 .5.4.9.9.9h2.6l4.2 3.5c.6.5 1.5.1 1.5-.7V6.1c0-.8-.9-1.2-1.5-.7L7.5 8.9H4.9c-.5 0-.9.4-.9.9z"/><path d="M16.6 9.3a4 4 0 0 1 0 5.4M19 6.8a7.5 7.5 0 0 1 0 10.4"/>'),
  settings: line('<path d="M4 7.5h9M18.5 7.5H20M4 16.5h1.5M11 16.5h9"/><circle cx="15.7" cy="7.5" r="2.6"/><circle cx="8.3" cy="16.5" r="2.6"/>'),
  close: line('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'),
  mute: line('<circle cx="10" cy="8" r="3.6"/><path d="M3.5 19.2c.6-3.4 3.200-5.400 6.500-5.400 1.200 0 2.300.3 3.200.7M16 15.500l5 5M21 15.500l-5 5"/>'),
  pin: line('<path d="M9 4h6l-.8 6 3.300 3.500h-11L9.800 10zM12 13.500V20"/>'),
  again: line('<path d="M5 12a7 7 0 1 0 2.300-5.200M5 4.500v4h4"/>'),
  check: line('<path d="M5 12.500l4.500 4.500L19 7.500"/>'),
  plus: line('<path d="M12 5v14M5 12h14"/>'),
  mini: line('<rect x="3.500" y="5" width="17" height="14" rx="3"/><rect x="12" y="12" width="6" height="4.500" rx="1.200" fill="currentColor" stroke="none"/>'),
  gift: line('<path d="M5 11.500v7c0 .8.700 1.500 1.500 1.500h11c.8 0 1.500-.7 1.500-1.500v-7M3.500 8h17v3.500h-17zM12 8v12M12 8c-1.200-3.800-5.500-4.200-5.500-1.800C6.500 7.500 8.500 8 12 8zM12 8c1.200-3.800 5.500-4.200 5.500-1.800C17.500 7.500 15.500 8 12 8z"/>'),
  follow: line('<circle cx="10" cy="8" r="3.600"/><path d="M3.500 19.200c.6-3.400 3.200-5.400 6.500-5.400 1.700 0 3.200.5 4.300 1.400M18.500 14.500v6M15.500 17.500h6"/>'),
  join: line('<path d="M13 4.500h4c1.100 0 2 .9 2 2v11c0 1.100-.9 2-2 2h-4M4 12h10M10.500 8.200l3.800 3.800-3.800 3.800"/>')
};
