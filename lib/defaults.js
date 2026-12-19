// Default content — everything here can be changed from the admin panel.
const U = (id, w = 600) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

module.exports = {
  theme: {
    gold: '#f5b921',
    goldLight: '#fce38a',
    goldDark: '#c88a04',
    background: '#070707',
    card: '#111111',
    text: '#ffffff',
    muted: '#b3b3b3',
  },
  brand: {
    name: 'Zamzam Photo Studio',
    headline: 'ZAMZAM',
    tagline: 'PHOTO STUDIO • CAPTURE YOUR MOMENTS',
    logo: '', // empty = built-in gold "Zamzam" logo
    chips: ['📸 Premium Albums', '🎬 Cinematic Films'],
    pageTitle: 'Zamzam Photo Studio | Premium Albums, Photography & Films',
    metaDescription: 'Premium photo albums, collage albums, video albums, photography and cinematic films by Zamzam Photo Studio.',
  },
  top: {
    enabled: true,
    background: true, // blurred first photo behind the top section
    photos: [
      U('photo-1519741497674-611481863552', 500),
      U('photo-1583939003579-730e3918a45a', 600),
      U('photo-1511285560929-80b456fea0bc', 500),
    ],
  },
  buttons: [
    { id: 'dm', enabled: true, label: 'DM Now', url: 'https://wa.me/919999999999?text=Hello%20Zamzam%20Photo%20Studio', icon: 'fas fa-paper-plane', style: 'gold' },
    { id: 'join', enabled: true, label: 'Join Now', url: 'https://wa.me/919999999999?text=I%20want%20to%20join', icon: 'fas fa-crown', style: 'glass' },
    { id: 'offers', enabled: true, label: 'Get Offers', url: 'https://wa.me/919999999999?text=Please%20share%20offers', icon: 'fas fa-gift', style: 'glass' },
  ],
  collages: {
    enabled: true,
    badge: '✨ PREMIUM ALBUMS',
    title: 'Trending Collections',
    linkLabel: 'View Demo',
    items: [
      { title: 'Royal Wedding Album', badge: '', text: '', url: 'https://wa.me/919999999999?text=Royal%20Wedding%20Album', images: [U('photo-1606800052052-a08af7148866'), U('photo-1537633552985-df8429e8048b', 500), U('photo-1520854221256-17451cc331bf', 500)] },
      { title: 'Baby & Family Story', badge: '', text: '', url: 'https://wa.me/919999999999?text=Baby%20%26%20Family%20Album', images: [U('photo-1519689680058-324335c77eba'), U('photo-1511895426328-dc8714191300', 500), U('photo-1542038784456-1ea8e935640e', 500)] },
      { title: 'Desi & Viral Designer Albums', badge: '', text: '', url: 'https://wa.me/919999999999?text=Desi%20%26%20Viral%20Albums', images: [U('photo-1583939003579-730e3918a45a'), U('photo-1519741497674-611481863552', 500), U('photo-1511285560929-80b456fea0bc', 500)] },
    ],
  },
  hero: {
    enabled: true,
    badge: '✨ ALL CATEGORIES AVAILABLE',
    title: 'Trending & Viral Albums,',
    highlight: 'Crafted for You',
    text: 'Premium albums, cinematic videography, collage albums, video albums and custom printing — all at Zamzam Photo Studio.',
  },
  services: {
    enabled: true,
    title: 'Our Studio Services',
    subtitle: 'Everything under one roof with professional lighting and expert editing.',
    items: [
      { icon: 'fas fa-camera-retro', title: 'Photography', text: 'Wedding, Pre-Wedding, Portraits, Events & Studio Shoots.' },
      { icon: 'fas fa-video', title: 'Videography', text: '4K Cinematic Reels, Highlight Films & Traditional Coverage.' },
      { icon: 'fas fa-book-open', title: 'Album Designing', text: 'Collage Albums, Video Albums, Photo Albums & Desi Albums.' },
      { icon: 'fas fa-gift', title: 'Printing & Gifts', text: 'Instant Photo Printing, LED Frames, Mugs & Custom Gifts.' },
    ],
  },
  bottomCta: {
    enabled: true,
    title: 'Ready to Preserve Your Best Memories?',
    text: 'Connect with us directly or unlock this season’s studio offers.',
  },
  footer: {
    address: 'Main Market Road, Your City, India',
    phone: '+91 99999 99999',
    privacy: 'Your contact details are used only to respond to your photography and album enquiries. We never sell or share your data with third parties.',
    terms: 'All studio bookings and custom album orders are confirmed upon mutual agreement of package details.',
    supportUrl: 'https://wa.me/919999999999',
    disclaimer: 'This site is not a part of the Meta™ website or Meta Platforms, Inc. Additionally, this site is NOT endorsed by Meta™ in any way.',
  },
};
