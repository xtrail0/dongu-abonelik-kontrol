(function (global) {
  'use strict';

  const Dongu = (global.Dongu = global.Dongu || {});

  const CATEGORIES = [
    'Müzik',
    'Video & Yayın',
    'Yapay Zeka',
    'Oyun',
    'Bulut & Verimlilik',
    'Sosyal & İletişim',
    'Tasarım & Eğitim',
    'Diğer'
  ];

  const CATEGORY_COLORS = {
    'Müzik': '#0F766E',
    'Video & Yayın': '#B91C1C',
    'Yapay Zeka': '#1D4ED8',
    'Oyun': '#15803D',
    'Bulut & Verimlilik': '#475569',
    'Sosyal & İletişim': '#0284C7',
    'Tasarım & Eğitim': '#B45309',
    'Diğer': '#71717A'
  };

  // Researched late-2026 Turkey (TRY) subscription plans
  const SERVICES = [
    {
      id: 'spotify',
      name: 'Spotify',
      category: 'Müzik',
      plans: [
        { name: 'Öğrenci', price: 60, cycle: 'monthly' },
        { name: 'Bireysel', price: 115, cycle: 'monthly' },
        { name: 'Duo', price: 159, cycle: 'monthly' },
        { name: 'Aile', price: 199, cycle: 'monthly' }
      ]
    },
    {
      id: 'youtube',
      name: 'YouTube Premium',
      category: 'Video & Yayın',
      plans: [
        { name: 'Öğrenci', price: 79.99, cycle: 'monthly' },
        { name: 'Premium Lite', price: 79.99, cycle: 'monthly' },
        { name: 'Bireysel', price: 119.99, cycle: 'monthly' },
        { name: 'Aile', price: 239.99, cycle: 'monthly' }
      ]
    },
    {
      id: 'gemini',
      name: 'Google AI (Gemini)',
      category: 'Yapay Zeka',
      plans: [
        { name: 'Google AI Plus', price: 359.99, cycle: 'monthly' },
        { name: 'Google AI Pro', price: 869.99, cycle: 'monthly' },
        { name: 'Google AI Ultra', price: 4749.99, cycle: 'monthly' }
      ]
    },
    {
      id: 'xbox',
      name: 'Xbox Game Pass',
      category: 'Oyun',
      plans: [
        { name: 'Essential', price: 269, cycle: 'monthly' },
        { name: 'Premium', price: 409, cycle: 'monthly' },
        { name: 'PC Game Pass', price: 419, cycle: 'monthly' },
        { name: 'Ultimate', price: 529, cycle: 'monthly' }
      ]
    },
    {
      id: 'discord',
      name: 'Discord Nitro',
      category: 'Sosyal & İletişim',
      plans: [
        { name: 'Nitro Basic', price: 249, cycle: 'monthly' },
        { name: 'Nitro Tam Paket', price: 505, cycle: 'monthly' },
        { name: 'Nitro Yıllık', price: 4899, cycle: 'yearly' }
      ]
    },
    {
      id: 'netflix',
      name: 'Netflix',
      category: 'Video & Yayın',
      plans: [
        { name: 'Temel (720p)', price: 259.99, cycle: 'monthly' },
        { name: 'Standart (1080p)', price: 389.99, cycle: 'monthly' },
        { name: 'Özel (4K HDR)', price: 499.99, cycle: 'monthly' }
      ]
    },
    {
      id: 'amazon-prime',
      name: 'Amazon Prime',
      category: 'Video & Yayın',
      plans: [
        { name: 'Prime Üyeliği', price: 99.9, cycle: 'monthly' },
        { name: 'Prime + Reklamsız Video', price: 159.8, cycle: 'monthly' }
      ]
    },
    {
      id: 'disney-plus',
      name: 'Disney+',
      category: 'Video & Yayın',
      plans: [
        { name: 'Reklamlı Paket', price: 249.9, cycle: 'monthly' },
        { name: 'Reklamsız Paket', price: 449.9, cycle: 'monthly' }
      ]
    },
    {
      id: 'chatgpt',
      name: 'ChatGPT',
      category: 'Yapay Zeka',
      plans: [
        { name: 'ChatGPT Go', price: 249.99, cycle: 'monthly' },
        { name: 'ChatGPT Plus', price: 999.99, cycle: 'monthly' },
        { name: 'ChatGPT Pro', price: 5299, cycle: 'monthly' }
      ]
    },
    {
      id: 'claude',
      name: 'Claude',
      category: 'Yapay Zeka',
      plans: [
        { name: 'Claude Pro Aylık', price: 999.99, cycle: 'monthly' },
        { name: 'Claude Pro Yıllık', price: 11999.99, cycle: 'yearly' }
      ]
    },
    {
      id: 'icloud',
      name: 'Apple iCloud+',
      category: 'Bulut & Verimlilik',
      plans: [
        { name: '50 GB', price: 49.99, cycle: 'monthly' },
        { name: '200 GB', price: 169.99, cycle: 'monthly' },
        { name: '2 TB', price: 549.99, cycle: 'monthly' },
        { name: '6 TB', price: 1699.99, cycle: 'monthly' }
      ]
    },
    {
      id: 'apple-music',
      name: 'Apple Music',
      category: 'Müzik',
      plans: [
        { name: 'Öğrenci', price: 49.99, cycle: 'monthly' },
        { name: 'Bireysel', price: 89.99, cycle: 'monthly' },
        { name: 'Aile', price: 149.99, cycle: 'monthly' }
      ]
    },
    {
      id: 'ps-plus',
      name: 'PlayStation Plus',
      category: 'Oyun',
      plans: [
        { name: 'Essential Yıllık', price: 2890, cycle: 'yearly' },
        { name: 'Extra Yıllık', price: 4810, cycle: 'yearly' },
        { name: 'Deluxe Yıllık', price: 5560, cycle: 'yearly' }
      ]
    },
    {
      id: 'max',
      name: 'Max (BluTV)',
      category: 'Video & Yayın',
      plans: [
        { name: 'Reklamlı Temel', price: 199.9, cycle: 'monthly' },
        { name: 'Standart', price: 259.9, cycle: 'monthly' },
        { name: 'Özel 4K', price: 349.9, cycle: 'monthly' }
      ]
    },
    {
      id: 'exxen',
      name: 'Exxen',
      category: 'Video & Yayın',
      plans: [
        { name: 'Reklamlı Temel', price: 219, cycle: 'monthly' },
        { name: 'Exxenspor Reklamlı', price: 489, cycle: 'monthly' },
        { name: 'Exxenspor Reklamsız', price: 599, cycle: 'monthly' }
      ]
    },
    {
      id: 'gain',
      name: 'GAİN',
      category: 'Video & Yayın',
      plans: [
        { name: 'GAİN Premium', price: 249, cycle: 'monthly' }
      ]
    },
    {
      id: 'mubi',
      name: 'MUBI',
      category: 'Video & Yayın',
      plans: [
        { name: 'Öğrenci', price: 129, cycle: 'monthly' },
        { name: 'Standart', price: 229, cycle: 'monthly' }
      ]
    },
    {
      id: 'tod',
      name: 'TOD (Digiturk)',
      category: 'Video & Yayın',
      plans: [
        { name: 'Eğlence (Yıllık Taksit)', price: 129, cycle: 'monthly' },
        { name: 'Eğlence Aylık', price: 169, cycle: 'monthly' },
        { name: 'Süper Lig', price: 479, cycle: 'monthly' },
        { name: 'Süper Dolu', price: 529, cycle: 'monthly' }
      ]
    },
    {
      id: 'microsoft-365',
      name: 'Microsoft 365',
      category: 'Bulut & Verimlilik',
      plans: [
        { name: 'Bireysel Aylık', price: 329.99, cycle: 'monthly' },
        { name: 'Bireysel Yıllık', price: 3299.99, cycle: 'yearly' }
      ]
    },
    {
      id: 'adobe',
      name: 'Adobe Creative Cloud',
      category: 'Tasarım & Eğitim',
      plans: [
        { name: 'Öğrenci Tüm Uygulamalar', price: 478, cycle: 'monthly' },
        { name: 'Tek Uygulama (Photoshop)', price: 769, cycle: 'monthly' }
      ]
    },
    {
      id: 'canva',
      name: 'Canva Pro',
      category: 'Tasarım & Eğitim',
      plans: [
        { name: 'Bireysel Pro Aylık', price: 240, cycle: 'monthly' },
        { name: 'Bireysel Pro Yıllık', price: 1920, cycle: 'yearly' },
        { name: 'Business', price: 340, cycle: 'monthly' }
      ]
    },
    {
      id: 'geforce-now',
      name: 'GeForce NOW (GAME+)',
      category: 'Oyun',
      plans: [
        { name: 'Performance Aylık', price: 599, cycle: 'monthly' },
        { name: 'Ultimate Aylık', price: 1199, cycle: 'monthly' }
      ]
    },
    {
      id: 'telegram',
      name: 'Telegram Premium',
      category: 'Sosyal & İletişim',
      plans: [
        { name: 'Aylık', price: 189.99, cycle: 'monthly' },
        { name: 'Yıllık', price: 1359.99, cycle: 'yearly' }
      ]
    },
    {
      id: 'duolingo',
      name: 'Duolingo Super',
      category: 'Tasarım & Eğitim',
      plans: [
        { name: 'Bireysel Yıllık', price: 899.99, cycle: 'yearly' },
        { name: 'Aile Yıllık', price: 1199.99, cycle: 'yearly' }
      ]
    },
    {
      id: 'torbox',
      name: 'TorBox',
      category: 'Bulut & Verimlilik',
      plans: [
        { name: 'Essential Aylık', price: 3, currency: 'USD', cycle: 'monthly' },
        { name: 'Essential Yıllık', price: 33, currency: 'USD', cycle: 'yearly' },
        { name: 'Standard Aylık', price: 5, currency: 'USD', cycle: 'monthly' },
        { name: 'Standard Yıllık', price: 55, currency: 'USD', cycle: 'yearly' },
        { name: 'Pro Aylık', price: 10, currency: 'USD', cycle: 'monthly' },
        { name: 'Pro Yıllık', price: 110, currency: 'USD', cycle: 'yearly' }
      ]
    }
  ];

  function getServiceById(id) {
    return SERVICES.find((s) => s.id === id) || null;
  }

  function getCategoryColor(category) {
    return CATEGORY_COLORS[category] || CATEGORY_COLORS['Diğer'];
  }

  Dongu.Catalog = {
    CATEGORIES: CATEGORIES,
    CATEGORY_COLORS: CATEGORY_COLORS,
    SERVICES: SERVICES,
    getServiceById: getServiceById,
    getCategoryColor: getCategoryColor
  };
})(window);
