export type SocialId = 'github' | 'instagram' | 'x' | 'youtube' | 'linkedin' | 'email';

export interface SocialLink {
  id: SocialId;
  name: string;
  handle: string;
  url: string;
  accent: string;
}

export const SITE = {
  name: 'ASCIIsion',
  author: 'Virxt',
  sourceUrl: 'https://github.com/Virxt-18/ASCIIsion',
  socials: [
    { id: 'github', name: 'GitHub', handle: '@Virxt-18', url: 'https://github.com/Virxt-18', accent: '255, 255, 255' },
    { id: 'instagram', name: 'Instagram', handle: '@vir_x_t', url: 'https://www.instagram.com/vir_x_t/', accent: '244, 114, 182' },
    { id: 'linkedin', name: 'LinkedIn', handle: 'in/virat-m-62a710390', url: 'https://www.linkedin.com/in/virat-m-62a710390/', accent: '96, 165, 250' },
    { id: 'email', name: 'Email', handle: 'demonvirat1980@gmail.com', url: 'mailto:demonvirat1980@gmail.com', accent: '52, 211, 153' },
  ] as SocialLink[],
};
