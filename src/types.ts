export interface LogEntry {
  id: string;
  time: string;
  text: string;
  type: 'info' | 'ok' | 'warn' | 'err';
}

export interface Scene {
  text: string;
  visualPrompt: string;
  img: HTMLImageElement | null;
  imgLoaded: boolean;
  wordsCount: number;
  error: boolean;
  kenBurnsMode: number; // 0: Zoom In, 1: Zoom Out, 2: Pan Left, 3: Pan Right
  transitionType: string; // 'fade' | 'slide' | 'wipe' | 'zoom'
  imageUrl?: string;
}

export interface ThemeConfig {
  icon: string;
  name: string;
  keyword: string;
  sfx: string;
}

export interface StyleConfig {
  name: string;
  prompt: string;
}

export type FormatType = '16:9' | '9:16';

export const THEMES: Record<string, ThemeConfig> = {
  forest: { icon: '🌲', name: 'Floresta Amazônica', keyword: 'amazon rainforest, lush jungle, misty exotic foliage', sfx: 'birds' },
  space: { icon: '🚀', name: 'Espaço Sideral', keyword: 'deep space, cosmic stars, nebula, colorful galaxies', sfx: 'wind' },
  ocean: { icon: '🌊', name: 'Oceano Profundo', keyword: 'underwater coral reef, sun rays penetrating ocean depths', sfx: 'water' },
  sunset: { icon: '🌅', name: 'Pôr do Sol Dourado', keyword: 'golden hour sunset, warm ambient light, silhouette horizon', sfx: 'wind' },
  neon: { icon: '💜', name: 'Cidade Neon Cyberpunk', keyword: 'cyberpunk metropolis, neon glows, wet streets reflection', sfx: 'rain' },
  fire: { icon: '🔥', name: 'Vulcão e Fogo', keyword: 'fiery volcano, hot molten lava, volcanic ash, dramatic glowing embers', sfx: 'fire' },
  medieval: { icon: '⚔️', name: 'Castelo Medieval', keyword: 'ancient medieval stone castle, scenic mountain landscape, fantasy sky', sfx: 'wind' },
  desert: { icon: '🏜️', name: 'Dunas do Deserto', keyword: 'vast desert sand dunes, blazing sun, mystic sand storm haze', sfx: 'wind' }
};

export const INSTALLED_STYLES: Record<string, StyleConfig> = {
  cinematic: { name: '🎬 Cinemático Realista', prompt: 'cinematic photography, ultra realistic detail, award-winning lighting, 4k resolution, bokeh' },
  cartoon: { name: '🎨 Cartoon Disney', prompt: 'cute cartoon animation style, colorful and soft Disney Pixar illustration, bold highlights' },
  anime: { name: '🌸 Anime Studio Ghibli', prompt: 'anime aesthetic, hand-drawn digital painting, detailed Studio Ghibli background, beautiful fantasy sky' },
  oil: { name: '🎨 Pintura a Óleo', prompt: 'heavy textured oil painting, classical renaissance art style, visible brushstrokes' },
  watercolor: { name: '💧 Aquarela Poética', prompt: 'soft watercolor splash medium, artistic paper texture, pastel elegant tones' },
  pixel: { name: '👾 Pixel Art Retro', prompt: 'isometric 16-bit retro game art, detailed pixel assets, nostalgic arcades' },
  comic: { name: '💥 HQ Comics', prompt: 'vintage comic book illustration, pop art halftone dot patterns, hand-drawn ink lines' },
  '3d': { name: '🧊 3D Pixar Render', prompt: '3D animated model, highly polished clay texture, adorable character design, volumetric lighting' },
  cyberpunk: { name: '🌌 Cyberpunk Sci-Fi', prompt: 'cyberpunk anime aesthetic, high-tech neon implants, massive skyscrapers, holograms' },
  vaporwave: { name: '🌸 Vaporwave Retró', prompt: '80s vaporwave aesthetic, pink pastel sunset, low-poly grids, marble statues, nostalgic synthwave' },
  noir: { name: '🖤 Film Noir', prompt: '1940s detective film style, black and white high-contrast shadow photography, smoky vintage atmosphere' },
  fantasy: { name: '🧙 Fantasia Épica', prompt: 'epic detailed fantasy illustration, spell particles, dragon on horizons, mysterious mist' }
};
