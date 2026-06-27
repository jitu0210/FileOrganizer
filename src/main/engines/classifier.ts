export type Category =
  | 'Documents'
  | 'Images'
  | 'Videos'
  | 'Music'
  | 'Archives'
  | 'Programming'
  | 'Executables'
  | 'Others'

export interface ClassificationResult {
  category: Category
  confidence: number
}

const EXT_MAP: Record<string, Category> = {
  // Documents
  pdf: 'Documents', doc: 'Documents', docx: 'Documents', ppt: 'Documents',
  pptx: 'Documents', xls: 'Documents', xlsx: 'Documents', txt: 'Documents',
  odt: 'Documents', rtf: 'Documents', csv: 'Documents', pages: 'Documents',
  numbers: 'Documents', keynote: 'Documents',
  // Images
  jpg: 'Images', jpeg: 'Images', png: 'Images', gif: 'Images', bmp: 'Images',
  raw: 'Images', heic: 'Images', svg: 'Images', webp: 'Images', tiff: 'Images',
  tif: 'Images', ico: 'Images', psd: 'Images', ai: 'Images',
  // Videos
  mp4: 'Videos', mkv: 'Videos', avi: 'Videos', mov: 'Videos', wmv: 'Videos',
  flv: 'Videos', webm: 'Videos', m4v: 'Videos', mpg: 'Videos', mpeg: 'Videos',
  // Music
  mp3: 'Music', wav: 'Music', flac: 'Music', aac: 'Music', ogg: 'Music',
  m4a: 'Music', wma: 'Music', opus: 'Music',
  // Archives
  zip: 'Archives', rar: 'Archives', '7z': 'Archives', tar: 'Archives',
  gz: 'Archives', bz2: 'Archives', xz: 'Archives', iso: 'Archives',
  // Programming
  js: 'Programming', ts: 'Programming', jsx: 'Programming', tsx: 'Programming',
  java: 'Programming', py: 'Programming', cpp: 'Programming', c: 'Programming',
  h: 'Programming', cs: 'Programming', go: 'Programming', rs: 'Programming',
  html: 'Programming', css: 'Programming', json: 'Programming', xml: 'Programming',
  yaml: 'Programming', yml: 'Programming', md: 'Programming', sh: 'Programming',
  bat: 'Programming', rb: 'Programming', php: 'Programming', swift: 'Programming',
  kt: 'Programming', sql: 'Programming', toml: 'Programming', ini: 'Programming',
  // Executables
  exe: 'Executables', msi: 'Executables', apk: 'Executables', dmg: 'Executables',
  deb: 'Executables', rpm: 'Executables', appimage: 'Executables'
}

const KEYWORD_HINTS: { keywords: string[]; category: Category }[] = [
  { keywords: ['invoice', 'receipt', 'bill', 'payment', 'finance'], category: 'Documents' },
  { keywords: ['resume', 'cv', 'portfolio'], category: 'Documents' },
  { keywords: ['screenshot', 'screen', 'capture', 'wallpaper'], category: 'Images' },
  { keywords: ['vacation', 'holiday', 'trip', 'travel', 'photo'], category: 'Images' },
  { keywords: ['movie', 'film', 'episode', 'series', 'clip'], category: 'Videos' },
  { keywords: ['song', 'album', 'track', 'music', 'audio'], category: 'Music' },
  { keywords: ['backup', 'archive', 'compressed'], category: 'Archives' },
  { keywords: ['setup', 'installer', 'install'], category: 'Executables' }
]

export function classify(filename: string, ext: string): ClassificationResult {
  const extLower = ext.toLowerCase().replace(/^\./, '')
  if (EXT_MAP[extLower]) {
    return { category: EXT_MAP[extLower], confidence: 0.95 }
  }

  const nameLower = filename.toLowerCase()
  for (const hint of KEYWORD_HINTS) {
    if (hint.keywords.some((kw) => nameLower.includes(kw))) {
      return { category: hint.category, confidence: 0.7 }
    }
  }

  return { category: 'Others', confidence: 0.5 }
}
