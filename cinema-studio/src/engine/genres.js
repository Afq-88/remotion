// Treatments: a complete, art-directed film language — world, palette, grade, stock, type, camera grammar and score.
// Pick one and every choice already agrees with every other; then change anything.
const shot = (kind, dur, cam, tr, fx) => ({ kind, dur, cam, tr, fx });

export const GENRES = {
  epic: {
    name: 'ليلة ملكية', en: 'Royal Night', world: 'epic', scrim: 0.25, copyY: 0.57,
    logline: 'قصر تحت قمر هائل، أقواس مضاءة بالذهب، وغبار ذهبي يصعد ببطء.',
    why: 'افتتاح برافعة يكشف السماء ثم يدفع نحو الأسماء — لغة الأفلام الملحمية. تدرّج ذهبي ليلي مع خط رقعة ذهبي: فخامة بلا ازدحام.',
    palette: { sky1: '#070b1f', sky2: '#1b1747', sky3: '#2d1f4f', accent: '#d9b25f', light: '#f6dfa8', deep: '#120d2a', ink: '#f5ead2', ink2: '#cdbb92', shadow: '#05040d' },
    look: { grade: 'goldnoir', stock: 'fine', typeset: 'classic', letterbox: 'thin', flare: 0.7, leaks: 0.4, intensity: 1 },
    score: { mood: 'regal', bpm: 64, key: 2 },
    scenes: [shot('open', 5, 'crane', 'dissolve', 'rise'), shot('verse', 6, 'still', 'dip', 'glow'), shot('names', 6.5, 'push', 'flash', 'shine'), shot('date', 5.5, 'panL', 'dissolve', 'rise'), shot('venue', 4.5, 'panR', 'dissolve', 'rise'), shot('end', 5.5, 'pull', 'dissolve', 'rise')],
  },
  riviera: {
    name: 'ريفييرا', en: 'Riviera', world: 'riviera', scrim: 0.42, copyY: 0.42,
    logline: 'ساحل متوسطي بضربات فرشاة كثيفة: بحر كوبالت، بيوت تيراكوتا، وجهنمية وردية.',
    why: 'ألوان مكمّلة (أزرق/برتقالي) بكثافة الألوان الزيتية مع تحريك أفقي يكشف البيوت — صيف إيطالي مشمس. خط إيطالي مائل مع الرقعة.',
    palette: { sky1: '#2f6fb3', sky2: '#8fb8de', sky3: '#f3d9b0', accent: '#c8643b', gold: '#fff0cf', light: '#fff1c9', deep: '#1f4f8f', ink: '#fffaf0', ink2: '#fbe9cf', shadow: '#13233f' },
    look: { grade: 'portra', stock: 'classic', typeset: 'romance', letterbox: 'off', flare: 0.4, leaks: 0.6, intensity: 1 },
    score: { mood: 'romance', bpm: 84, key: 7 },
    scenes: [shot('open', 5, 'panL', 'dissolve', 'rise'), shot('names', 6.5, 'push', 'flash', 'mask'), shot('verse', 6, 'drift', 'dissolve', 'rise'), shot('date', 5.5, 'panR', 'wipe', 'rise'), shot('venue', 4.5, 'crane', 'dissolve', 'rise'), shot('end', 5, 'pull', 'dissolve', 'rise')],
  },
  desert: {
    name: 'ليالي الصحراء', en: 'Desert Nights', world: 'desert', scrim: 0.3, copyY: 0.4,
    logline: 'كثبان متتالية في الساعة الزرقاء، شمس منخفضة، وقافلة بعيدة ورمل يتطاير.',
    why: 'تباين التيل والبرتقالي كأفلام الصحراء الملحمية، وطبقات الكثبان تمنح عمقاً هائلاً مع التحريك. كوفي تراثي بحروف لاتينية رومانية.',
    palette: { sky1: '#0c2a3a', sky2: '#1f5560', sky3: '#e99a5a', accent: '#e0a458', light: '#ffd29a', deep: '#3a1f1a', ink: '#fff3e0', ink2: '#f2c99a', shadow: '#120a08' },
    look: { grade: 'dune', stock: 'classic', typeset: 'heritage', letterbox: 'cinema', flare: 0.8, leaks: 0.3, intensity: 1 },
    score: { mood: 'oud', bpm: 70, key: 4 },
    scenes: [shot('open', 5, 'panR', 'dissolve', 'rise'), shot('verse', 6, 'still', 'dip', 'glow'), shot('names', 6.5, 'push', 'flash', 'shine'), shot('date', 5.5, 'crane', 'dissolve', 'rise'), shot('venue', 4.5, 'panL', 'dissolve', 'rise'), shot('end', 5.5, 'pull', 'dip', 'rise')],
  },
  garden: {
    name: 'حديقة الحلم', en: 'Dream Garden', world: 'garden', scrim: 0,
    logline: 'زهور بألوان مائية تؤطر سماء حليبية، بتلات تتساقط وضوء ناعم.',
    why: 'تباين منخفض وباستيل (وردي، بودرة، مريمي) — رقة الدعوات المائية الراقية. طفو بطيء وتوهّج للنصوص بدل الحركات الحادة.',
    palette: { sky1: '#fbf3ee', sky2: '#f6e6e4', sky3: '#eadfd6', accent: '#d58a98', light: '#fff6ea', deep: '#7c9a7e', ink: '#5b4048', ink2: '#8c6f73', shadow: '#ffffff' },
    look: { grade: 'bloom', stock: 'fine', typeset: 'romance', letterbox: 'off', flare: 0, leaks: 0.5, intensity: 1, vignette: 0.35 },
    score: { mood: 'dream', bpm: 58, key: 5 },
    scenes: [shot('open', 5, 'drift', 'dissolve', 'glow'), shot('verse', 6, 'still', 'dissolve', 'glow'), shot('names', 6.5, 'push', 'flash', 'mask'), shot('date', 5.5, 'drift', 'dissolve', 'rise'), shot('venue', 4.5, 'panL', 'dissolve', 'rise'), shot('end', 5, 'pull', 'dissolve', 'glow')],
  },
  noir: {
    name: 'أسود وذهب', en: 'Noir & Gold', world: 'noir', scrim: 0.2,
    logline: 'مسرح آرت ديكو: خطوط شمسية ذهبية، أقواس متداخلة، وأضواء كاشفة.',
    why: 'أحادي اللون مع ذهب كلون وحيد — أقصى درجات الأناقة. قطع وإيقاع أسرع وتباعد سينمائي للحروف كمقدمات أفلام الثلاثينات.',
    palette: { sky1: '#050505', sky2: '#111014', sky3: '#1b1a1f', accent: '#d4af6a', light: '#fff2d6', deep: '#0a0a0c', ink: '#f4efe6', ink2: '#bfb5a2', shadow: '#000000' },
    look: { grade: 'silver', stock: 'classic', typeset: 'modern', letterbox: 'cinema', flare: 0.5, leaks: 0, intensity: 1 },
    score: { mood: 'cinematic', bpm: 76, key: 9 },
    scenes: [shot('open', 5, 'crane', 'dip', 'track'), shot('names', 6, 'push', 'flash', 'shine'), shot('date', 5.5, 'still', 'cut', 'track'), shot('venue', 4.5, 'panL', 'cut', 'track'), shot('end', 5, 'pull', 'dip', 'rise')],
  },
  heritage: {
    name: 'تراث الخليج', en: 'Gulf Heritage', world: 'heritage', scrim: 0.42, copyY: 0.4,
    logline: 'محامل على بحر الخليج وقت الغروب، تُرى من نافذة طين، مع شريط سدو.',
    why: 'ألوان الكهرمان والطين والسدو الأحمر — هوية خليجية أصيلة بلا مبالغة. إطار النافذة يجعل كل لقطة "منظوراً" سينمائياً.',
    palette: { sky1: '#3b2a4a', sky2: '#c4605a', sky3: '#f2a65a', accent: '#d9a441', gold: '#ffe3a3', light: '#ffd9a0', deep: '#2b2a3f', ink: '#fff6e6', ink2: '#f4d6a8', shadow: '#1a0f08' },
    look: { grade: 'amber', stock: 'classic', typeset: 'heritage', letterbox: 'off', flare: 0.6, leaks: 0.35, intensity: 1 },
    score: { mood: 'oud', bpm: 66, key: 2 },
    scenes: [shot('open', 5, 'push', 'dissolve', 'rise'), shot('verse', 6, 'still', 'dip', 'glow'), shot('names', 6.5, 'push', 'flash', 'mask'), shot('date', 5.5, 'panL', 'dissolve', 'rise'), shot('venue', 4.5, 'drift', 'dissolve', 'rise'), shot('end', 5.5, 'pull', 'dissolve', 'rise')],
  },
};
export const GENRE_IDS = Object.keys(GENRES);
