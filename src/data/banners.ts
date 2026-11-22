export type BannerSlide = {
  id: string;
  image: string;
  alt: string;
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
};

export const HOME_BANNERS: BannerSlide[] = [
  {
    id: 'banner-program',
    image: '/images/program_youth_mentoring_1791874040738.jpg',
    alt: 'Relawan muda mendampingi peserta dalam kegiatan mentoring pendidikan',
    eyebrow: 'Program Kolaborasi',
    title: 'Temukan program yang sesuai dengan minat dan waktu Anda',
    description: 'Jelajahi program dari mitra terverifikasi PSA dan ikuti alur pendaftaran yang jelas dari awal hingga tindak lanjut.',
    ctaLabel: 'Lihat program',
    ctaHref: '/program',
  },
  {
    id: 'banner-mitra',
    image: '/images/partner_collaboration_handshake_1791874040258.jpg',
    alt: 'Perwakilan organisasi dan tim PSA berdiskusi dalam pertemuan kemitraan',
    eyebrow: 'Kemitraan',
    title: 'Bawa program dampak organisasi Anda ke jaringan PSA',
    description: 'Ajukan kemitraan, lengkapi profil organisasi, dan kelola program kolaborasi setelah proses peninjauan disetujui.',
    ctaLabel: 'Pelajari kemitraan',
    ctaHref: '/menjadi-mitra',
  },
  {
    id: 'banner-lingkungan',
    image: '/images/program_mangrove_restoration_1791874041219.jpg',
    alt: 'Relawan menanam bibit mangrove di kawasan pesisir untuk program lingkungan',
    eyebrow: 'Dampak Nyata',
    title: 'Kontribusi kecil yang terkelola dengan baik berdampak besar',
    description: 'Setiap program memiliki penanggung jawab, status publik, dan proses pendaftaran yang dapat dipantau.',
    ctaLabel: 'Jelajahi peluang',
    ctaHref: '/program',
  },
];
