(function (global) {
  'use strict';

  const Dongu = (global.Dongu = global.Dongu || {});

  const BRAND_ICONS = {
    spotify: {
      bg: '#1DB954',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5.5 9.2c4.4-1.3 9.4-1 13.2.9" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round"/><path d="M6.8 13c3.5-1 7.6-.8 10.6.8" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round"/><path d="M8.1 16.6c2.7-.7 5.7-.5 8 .7" stroke="#FFFFFF" stroke-width="1.75" stroke-linecap="round"/></svg>'
    },
    youtube: {
      bg: '#FF0000',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="4" stroke="#FFFFFF" stroke-width="1.8"/><path d="M10.2 9.4l5.2 2.6-5.2 2.6V9.4z" fill="#FFFFFF"/></svg>'
    },
    gemini: {
      bg: '#1A73E8',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2.5C12.3 8 16 11.7 21.5 12C16 12.3 12.3 16 12 21.5C11.7 16 8 12.3 2.5 12C8 11.7 11.7 8 12 2.5Z" fill="#FFFFFF"/></svg>'
    },
    xbox: {
      bg: '#107C10',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" stroke="#FFFFFF" stroke-width="1.9"/><path d="M6.3 6.8C9 8.2 12 11.5 12 11.5C12 11.5 15 8.2 17.7 6.8" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/><path d="M6.8 18.2C7.8 14.5 10 12.2 12 11.5C14 12.2 16.2 14.5 17.2 18.2" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round"/></svg>'
    },
    discord: {
      bg: '#5865F2',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M19.2 6.4A14.2 14.2 0 0 0 15.7 5.3l-.4.9a12.5 12.5 0 0 0-6.6 0l-.4-.9a14.2 14.2 0 0 0-3.5 1.1C2.6 9.8 2 13.1 2.3 16.3a14.4 14.4 0 0 0 4.3 2.2l.9-1.5c-.5-.2-1-.4-1.4-.7l.3-.3c2.7 1.3 5.7 1.3 8.4 0l.3.3c-.4.3-.9.5-1.4.7l.9 1.5a14.4 14.4 0 0 0 4.3-2.2c.4-3.7-.6-7-2.7-9.9ZM9.1 14.3c-.8 0-1.5-.8-1.5-1.7s.7-1.7 1.5-1.7 1.5.8 1.5 1.7-.6 1.7-1.5 1.7Zm5.8 0c-.8 0-1.5-.8-1.5-1.7s.7-1.7 1.5-1.7 1.5.8 1.5 1.7-.7 1.7-1.5 1.7Z" fill="#FFFFFF"/></svg>'
    },
    netflix: {
      bg: '#141414',
      fg: '#E50914',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6.5 3.5h3.2v17H6.5v-17Z" fill="#B20710"/><path d="M14.3 3.5h3.2v17h-3.2v-17Z" fill="#B20710"/><path d="M6.5 3.5h3.2l7.8 17h-3.2L6.5 3.5Z" fill="#E50914"/></svg>'
    },
    'amazon-prime': {
      bg: '#00A8E1',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><text x="12" y="11.5" text-anchor="middle" fill="#FFFFFF" font-family="system-ui,sans-serif" font-size="7.2" font-weight="800" letter-spacing="-0.3">prime</text><path d="M5 15.2c4 2.8 9.8 2.8 13.7.3" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round"/><path d="M17.2 14.2l2.1 1-1 2.1" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    },
    'disney-plus': {
      bg: '#113CCF',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4.2 14.8C5.6 9.5 10.6 6.2 16 7.1" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/><text x="9.5" y="17.8" text-anchor="middle" fill="#FFFFFF" font-family="Georgia,serif" font-size="11.5" font-weight="700">D</text><path d="M17.5 11.2v5.6M14.7 14h5.6" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/></svg>'
    },
    chatgpt: {
      bg: '#10A37F',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3.5l4.2 2.4v4.8L12 13.1 7.8 10.7V5.9L12 3.5Z" stroke="#FFFFFF" stroke-width="1.5" stroke-linejoin="round"/><path d="M16.2 10.7l3.6 2.1v4.2l-3.6 2.1-4.2-2.4v-4.8" stroke="#FFFFFF" stroke-width="1.5" stroke-linejoin="round"/><path d="M7.8 10.7l-3.6 2.1v4.2l3.6 2.1 4.2-2.4" stroke="#FFFFFF" stroke-width="1.5" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.2" fill="#FFFFFF"/></svg>'
    },
    claude: {
      bg: '#D97757',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round"/><path d="M12 12L8.4 3.8M12 12l7.9-3.6M12 12l3.6 8.2M12 12l-7.9 3.6" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round"/></svg>'
    },
    icloud: {
      bg: '#007AFF',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7.3 17.5h9.8a3.6 3.6 0 0 0 .5-7.16A5.2 5.2 0 0 0 7.6 9.3a3.9 3.9 0 0 0-.3 8.2Z" fill="#FFFFFF"/></svg>'
    },
    'apple-music': {
      bg: '#FA243C',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M16.8 5.2l-7.4 1.6v8.7" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M16.8 5.2v9" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round"/><path d="M9.4 9.5l7.4-1.6" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round"/><circle cx="7.4" cy="15.8" r="2.2" fill="#FFFFFF"/><circle cx="14.8" cy="14.4" r="2.2" fill="#FFFFFF"/></svg>'
    },
    'ps-plus': {
      bg: '#003791',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M10.2 5.5v13M10.2 5.5h2.6a3 3 0 0 1 0 6h-2.6" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.2 15.8c2-.9 4.2-.8 5.9-.3M13.8 14.5c2.2-.8 4.4-.8 6.2.1" stroke="#FFFFFF" stroke-width="1.7" stroke-linecap="round"/><path d="M17.8 5.5v4.6M15.5 7.8h4.6" stroke="#FBBF24" stroke-width="2" stroke-linecap="round"/></svg>'
    },
    max: {
      bg: '#002BE7',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><text x="12" y="15.2" text-anchor="middle" fill="#FFFFFF" font-family="system-ui,sans-serif" font-size="9.5" font-weight="800" letter-spacing="-0.4">max</text></svg>'
    },
    exxen: {
      bg: '#FFCC00',
      fg: '#111111',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="#111111" stroke-width="3.2" stroke-linecap="round"/></svg>'
    },
    gain: {
      bg: '#D9232E',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M17.8 9.2A6.5 6.5 0 1 0 18.5 12h-6.2" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    },
    mubi: {
      bg: '#001489',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="7" cy="8" r="2" fill="#FFFFFF"/><circle cx="12" cy="8" r="2" fill="#FFFFFF"/><circle cx="7" cy="13" r="2" fill="#FFFFFF"/><circle cx="12" cy="13" r="2" fill="#FFFFFF"/><circle cx="17" cy="13" r="2" fill="#FFFFFF"/><circle cx="7" cy="18" r="2" fill="#FFFFFF"/><circle cx="12" cy="18" r="2" fill="#FFFFFF"/></svg>'
    },
    tod: {
      bg: '#18181B',
      fg: '#22C55E',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><text x="12" y="15.2" text-anchor="middle" fill="#FFFFFF" font-family="system-ui,sans-serif" font-size="8.6" font-weight="900" letter-spacing="0.3">T<tspan fill="#22C55E">O</tspan>D</text></svg>'
    },
    'microsoft-365': {
      bg: '#0078D4',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4.5" y="4.5" width="6.8" height="6.8" rx="1" fill="#FFFFFF"/><rect x="12.7" y="4.5" width="6.8" height="6.8" rx="1" fill="#FFFFFF" opacity="0.88"/><rect x="4.5" y="12.7" width="6.8" height="6.8" rx="1" fill="#FFFFFF" opacity="0.88"/><rect x="12.7" y="12.7" width="6.8" height="6.8" rx="1" fill="#FFFFFF" opacity="0.72"/></svg>'
    },
    adobe: {
      bg: '#FF0000',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M14.2 4.5H19.5v15L14.2 4.5ZM9.8 4.5H4.5v15L9.8 4.5ZM12 10.2l3.4 9.3h-2.3l-1-3H9.7l2.3-6.3Z" fill="#FFFFFF"/></svg>'
    },
    canva: {
      bg: '#00C4CC',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M16.8 8.3c-1.2-1.2-2.7-1.8-4.5-1.8-3.8 0-6.5 2.9-6.5 6.3 0 2.9 2.1 5 5.2 5 2.3 0 4.3-1 5.8-2.6" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/></svg>'
    },
    'geforce-now': {
      bg: '#76B900',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4.2 12c2.2-3.4 5.3-5.2 8.8-5.2 2.9 0 5.4 1.3 6.8 3.6-1.4 2.4-3.9 3.7-6.8 3.7-2 0-3.7-.9-4.5-2.3.9-1.1 2.2-1.7 3.6-1.7 1.3 0 2.5.6 3.1 1.6-.6 1-1.7 1.6-2.9 1.6" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.5 17.2c2.1 1 4.6 1.2 7.1.5" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/></svg>'
    },
    telegram: {
      bg: '#229ED9',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20.2 5.4L3.8 11.7c-1 .4-.9 1.8.1 2l4 1.2 1.5 4.4c.3.9 1.5 1 2 .2l2.1-3 4.1 3c.7.5 1.8.1 2-.8l2.1-11.9c.2-1-.7-1.8-1.5-1.4ZM9.1 14.3l7.7-5.1-6.1 6.4-.3 2.5-1.3-3.8Z" fill="#FFFFFF"/></svg>'
    },
    duolingo: {
      bg: '#58CC02',
      fg: '#FFFFFF',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="8.6" cy="10.8" r="3.4" fill="#FFFFFF"/><circle cx="15.4" cy="10.8" r="3.4" fill="#FFFFFF"/><circle cx="9.1" cy="10.8" r="1.4" fill="#161513"/><circle cx="14.9" cy="10.8" r="1.4" fill="#161513"/><path d="M10.2 15.2h3.6L12 17.8l-1.8-2.6Z" fill="#FFCE00"/></svg>'
    },
    torbox: {
      bg: '#0D1117',
      fg: '#04BF8A',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3.2L19.6 7.6v8.8L12 20.8 4.4 16.4V7.6L12 3.2Z" stroke="#04BF8A" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 12l7.6-4.4M12 12L4.4 7.6M12 12v8.8" stroke="#04BF8A" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 3.2L19.6 7.6 12 12 4.4 7.6 12 3.2Z" fill="#04BF8A" fill-opacity="0.24"/></svg>'
    }
  };

  const CUSTOM_SWATCHES = [
    '#0F766E',
    '#161513',
    '#1D4ED8',
    '#B45309',
    '#B91C1C',
    '#059669',
    '#52525B',
    '#C2410C'
  ];

  function escapeAttr(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getMonogram(name) {
    const clean = String(name || 'A').trim();
    if (!clean) return 'A';
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toLocaleUpperCase('tr-TR');
    }
    return clean.slice(0, 2).toLocaleUpperCase('tr-TR');
  }

  function getBrandColor(brandId, fallbackColor) {
    if (brandId && BRAND_ICONS[brandId]) {
      return BRAND_ICONS[brandId].bg;
    }
    return fallbackColor || '#0F766E';
  }

  function renderBrandIcon(brandId, options) {
    const opts = options || {};
    const size = opts.size || 'md'; // xs | sm | md | lg
    const name = opts.name || brandId || '';
    const customColor = opts.customColor || '#0F766E';
    const paused = opts.paused ? ' brand-icon-paused' : '';
    const extraClass = opts.extraClass ? ' ' + opts.extraClass : '';
    const titleAttr = opts.title ? ' title="' + escapeAttr(opts.title) + '"' : '';

    const def = brandId && BRAND_ICONS[brandId];
    if (def) {
      return (
        '<span class="brand-icon brand-icon-' + size + paused + extraClass + '"' +
        titleAttr +
        ' style="background:' + def.bg + ';color:' + def.fg + ';">' +
        def.svg +
        '</span>'
      );
    }

    const monogram = escapeAttr(getMonogram(name));
    const fontSize = size === 'xs' ? '8px' : size === 'sm' ? '10px' : size === 'lg' ? '15px' : '13px';
    return (
      '<span class="brand-icon brand-icon-' + size + paused + extraClass + '"' +
      titleAttr +
      ' style="background:' + escapeAttr(customColor) + ';color:#FFFFFF;font-size:' + fontSize + ';font-weight:700;letter-spacing:-0.03em;">' +
      monogram +
      '</span>'
    );
  }

  Dongu.Brands = {
    BRAND_ICONS: BRAND_ICONS,
    CUSTOM_SWATCHES: CUSTOM_SWATCHES,
    getBrandColor: getBrandColor,
    renderBrandIcon: renderBrandIcon,
    getMonogram: getMonogram
  };
})(window);
