/* 小店收纳日。经典脚本，语法不超出 ES2017，以兼容 Chrome / WebView 61 */
(function () {
  'use strict';

  /* ---------- 关卡数据 ---------- */
  // 货架写在 index.html 里，这里的 shelf 对应货架的 data-shelf
  const CATS = {
    fruit: { name: '水果', color: '#E23B30', goods: ['苹果','香蕉','西瓜','橙子','葡萄','草莓','桃子','梨子','菠萝','芒果','柠檬','樱桃'] },
    drink: { name: '饮料', color: '#4C97DB', goods: ['牛奶','汽水','凉茶','咖啡','果汁','豆浆','可乐','矿泉水','酸奶','奶茶','椰汁','柠檬水'] },
    snack: { name: '零食', color: '#E9A91C', goods: ['薯片','饼干','棒棒糖','巧克力','蛋糕','糖果','瓜子','花生','果冻','布丁','面包','海苔'] },
    daily: { name: '日用品', color: '#3CBDB5', goods: ['牙刷','卷纸','洗手液','毛巾','牙膏','香皂','梳子','镜子','水杯','雨伞','电池','拖鞋'] },
    veg: { name: '蔬菜', color: '#57B96A', goods: ['番茄','黄瓜','胡萝卜','土豆','白菜','茄子','辣椒','南瓜','玉米','蘑菇','洋葱','生菜'] },
    stationery: { name: '文具', color: '#8E7BD0', goods: ['铅笔','橡皮','尺子','本子','剪刀','胶水','书包','钢笔','蜡笔','订书机','便利贴','圆规'] },
  };
  const ICONS = { '苹果':'apple','香蕉':'banana','西瓜':'melon','牛奶':'milk','汽水':'soda','凉茶':'tea','薯片':'chips','饼干':'biscuit','棒棒糖':'lolly','牙刷':'brush','卷纸':'roll','洗手液':'soap' };
  // 10 关：每关 4 个货架，商品数和时限逐步增加，货架类别轮换
  const LEVELS = [
    { cats: ['fruit','drink','snack','daily'], per: 3, time: 0 },
    { cats: ['veg','fruit','drink','snack'], per: 3, time: 0 },
    { cats: ['stationery','daily','veg','fruit'], per: 3, time: 120 },
    { cats: ['drink','snack','stationery','daily'], per: 4, time: 150 },
    { cats: ['fruit','veg','snack','stationery'], per: 4, time: 140 },
    { cats: ['daily','drink','veg','fruit'], per: 4, time: 130 },
    { cats: ['snack','stationery','drink','veg'], per: 5, time: 160 },
    { cats: ['fruit','daily','stationery','snack'], per: 5, time: 150 },
    { cats: ['veg','drink','fruit','daily'], per: 6, time: 180 },
    { cats: ['stationery','snack','veg','drink'], per: 6, time: 170 },
  ];
  let level = 1, unlocked = 1, timeLeft = 0, timerId = 0;
  try {
    const savedLv = JSON.parse(localStorage.getItem('xiaodian-level') || 'null');
    if (savedLv) { unlocked = Math.min(10, Math.max(1, savedLv.unlocked | 0)); level = Math.min(unlocked, Math.max(1, savedLv.level | 0)); }
  } catch (e) {}
  function saveLevel() { try { localStorage.setItem('xiaodian-level', JSON.stringify({ level, unlocked })); } catch (e) {} }

  const SCORE_FIRST_TRY = 10;   // 一次放对
  const SCORE_RETRY = 5;        // 放错过之后再放对
  const RULE = `把商品拖回货架：一次放对 ${SCORE_FIRST_TRY} 分，放错过的 ${SCORE_RETRY} 分`;

  /* ---------- 页面元素 ---------- */
  const $ = id => document.getElementById(id);
  const game = $('game'), ground = $('ground'), layer = $('items'), statusEl = $('status'), result = $('result');

  /* 商品图标：每件商品都有自己的造型，不用方块占位 */
  const O = 'stroke="#3A2620" stroke-width="3.5" stroke-linejoin="round"';
  function svgIcon(inner) { return '<svg role="img" viewBox="0 0 100 100">' + inner + '</svg>'; }
  function fruitIcon(color, leaf) {
    return svgIcon('<circle cx="50" cy="58" r="34" fill="' + color + '" ' + O + '/>' +
      '<path d="M50 26c0-8 3-13 8-17" fill="none" stroke="#3A2620" stroke-width="4" stroke-linecap="round"/>' +
      (leaf === false ? '' : '<path d="M56 16c6-9 17-10 24-6-3 9-13 13-24 6z" fill="#67B545" ' + O + '/>') +
      '<path d="M32 48c1-8 6-13 12-15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>');
  }
  function bottleIcon(color, label) {
    return svgIcon('<path d="M42 12h16v14c0 8 12 12 12 26v36c0 5-3 7-7 7H37c-4 0-7-2-7-7V52c0-14 12-18 12-26z" fill="' + color + '" ' + O + '/>' +
      '<rect x="39" y="4" width="22" height="10" rx="2" fill="#C9D3D6" ' + O + '/>' +
      '<rect x="30" y="56" width="40" height="24" fill="#fff" ' + O + '/>' +
      '<text x="50" y="73" font-size="15" text-anchor="middle" fill="#3A2620" font-family="sans-serif">' + label + '</text>');
  }
  function canIcon(color, label) {
    return svgIcon('<path d="M30 14h40l4 8v62l-4 8H30l-4-8V22z" fill="' + color + '" ' + O + '/>' +
      '<path d="M26 22h48M26 84h48" stroke="#3A2620" stroke-width="3"/>' +
      '<text x="50" y="62" font-size="19" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="bold">' + label + '</text>');
  }
  function cupIcon(color, label) {
    return svgIcon('<path d="M28 26h44l-5 64H33z" fill="#fff" ' + O + '/>' +
      '<path d="M30 44h40l-3 46H33z" fill="' + color + '"/>' +
      '<path d="M58 26 70 6" stroke="#E23B6D" stroke-width="6" stroke-linecap="round"/>' +
      '<rect x="24" y="18" width="52" height="10" rx="4" fill="#EDEDED" ' + O + '/>' +
      '<text x="50" y="72" font-size="15" text-anchor="middle" fill="#fff" font-family="sans-serif">' + label + '</text>');
  }
  function bagIcon(color, label) {
    return svgIcon('<path d="M20 10h60l-4 10c5 20 5 40 0 60l4 10H20l4-10c-5-20-5-40 0-60z" fill="' + color + '" ' + O + '/>' +
      '<path d="M24 24h52M24 76h52" stroke="#3A2620" stroke-width="3"/>' +
      '<ellipse cx="50" cy="50" rx="21" ry="15" fill="#fff" ' + O + '/>' +
      '<text x="50" y="56" font-size="15" text-anchor="middle" fill="#3A2620" font-family="sans-serif">' + label + '</text>');
  }
  function boxIcon(color, label) {
    return svgIcon('<path d="M22 30 50 16l28 14v48L50 92 22 78z" fill="' + color + '" ' + O + '/>' +
      '<path d="M22 30l28 13 28-13M50 43v49" fill="none" stroke="#3A2620" stroke-width="3"/>' +
      '<text x="50" y="70" font-size="15" text-anchor="middle" fill="#fff" font-family="sans-serif">' + label + '</text>');
  }
  function roundIcon(color, label) {
    return svgIcon('<circle cx="50" cy="52" r="38" fill="' + color + '" ' + O + '/>' +
      '<circle cx="50" cy="52" r="27" fill="none" stroke="#fff" stroke-width="4" opacity=".65"/>' +
      '<text x="50" y="59" font-size="16" text-anchor="middle" fill="#fff" font-family="sans-serif">' + label + '</text>');
  }
  const ICON_DRAW = {
    '橙子': () => fruitIcon('#F28C28'), '桃子': () => fruitIcon('#FFB3A7'), '梨子': () => svgIcon('<path d="M50 22c6 0 9 6 9 12 10 5 16 14 16 26 0 18-11 30-25 30S25 78 25 60c0-12 6-21 16-26 0-6 3-12 9-12z" fill="#CDE08A" ' + O + '/><path d="M50 22c0-7 3-12 8-15" fill="none" stroke="#3A2620" stroke-width="4" stroke-linecap="round"/>'),
    '葡萄': () => svgIcon('<path d="M52 22c4-8 14-11 22-8-2 9-11 14-22 8z" fill="#67B545" ' + O + '/>' + [[38,38],[58,38],[28,56],[48,56],[68,56],[38,74],[58,74],[48,90]].map(c => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="13" fill="#7A4FA3" ' + O + '/>').join('')),
    '草莓': () => svgIcon('<path d="M50 92C32 74 22 58 22 42c0-13 12-20 28-20s28 7 28 20c0 16-10 32-28 50z" fill="#E23B4E" ' + O + '/><path d="M28 24c8 4 14 4 22-2 8 6 14 6 22 2-3 9-11 13-22 13S31 33 28 24z" fill="#57B96A" ' + O + '/><g fill="#FFE3B8"><circle cx="38" cy="48" r="2.6"/><circle cx="54" cy="44" r="2.6"/><circle cx="64" cy="58" r="2.6"/><circle cx="44" cy="64" r="2.6"/><circle cx="52" cy="76" r="2.6"/></g>'),
    '菠萝': () => svgIcon('<path d="M50 30c-2-12-8-18-16-22 8-1 14 3 17 9 1-7 5-12 11-15 0 8-2 14-6 19 5-4 11-5 17-3-6 6-13 9-23 12z" fill="#3E9B4F" ' + O + '/><ellipse cx="50" cy="62" rx="27" ry="32" fill="#F2C230" ' + O + '/><path d="M32 42l36 40M68 42L32 82M28 62h44" stroke="#C98A1B" stroke-width="3" fill="none"/>'),
    '芒果': () => svgIcon('<path d="M68 16c16 10 20 34 8 54C63 91 38 98 24 86 11 75 16 48 34 32c11-10 24-16 34-16z" fill="#F7A83B" ' + O + '/><path d="M62 24c6-8 16-10 23-6-3 8-12 12-23 6z" fill="#67B545" ' + O + '/><path d="M30 52c2-9 8-16 16-20" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>'),
    '柠檬': () => svgIcon('<path d="M14 62C14 40 34 22 58 22c16 0 28 9 28 20S74 66 52 70C30 74 14 78 14 62z" fill="#F7D038" ' + O + '/><circle cx="16" cy="62" r="6" fill="#F7D038" ' + O + '/><path d="M56 24c5-9 16-12 24-8-3 9-13 13-24 8z" fill="#67B545" ' + O + '/>'),
    '樱桃': () => svgIcon('<path d="M62 12C52 26 42 38 32 52M62 12c6 16 8 30 8 44" fill="none" stroke="#3E7D3A" stroke-width="4"/><path d="M62 14c4-9 15-13 24-10-2 10-12 15-24 10z" fill="#67B545" ' + O + '/><circle cx="30" cy="68" r="19" fill="#C81E3A" ' + O + '/><circle cx="70" cy="72" r="19" fill="#E23B4E" ' + O + '/><path d="M22 60c1-5 4-8 8-9M62 64c1-5 4-8 8-9" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".75"/>'),
    '咖啡': () => cupIcon('#8A5A33', '咖啡'), '果汁': () => bottleIcon('#F28C28', '果汁'),
    '豆浆': () => cupIcon('#E8DCC0', '豆浆'), '可乐': () => canIcon('#333333', '可乐'),
    '矿泉水': () => bottleIcon('#BFE3F2', '水'), '酸奶': () => cupIcon('#FFB3C8', '酸奶'),
    '奶茶': () => cupIcon('#D9A066', '奶茶'), '椰汁': () => canIcon('#57B96A', '椰汁'),
    '柠檬水': () => bottleIcon('#F7D038', '柠檬'),
    '巧克力': () => svgIcon('<rect x="24" y="14" width="52" height="72" rx="6" transform="rotate(-8 50 50)" fill="#6B3A26" ' + O + '/><g fill="#8A5236"><rect x="32" y="24" width="16" height="16" rx="3"/><rect x="52" y="24" width="16" height="16" rx="3"/><rect x="32" y="46" width="16" height="16" rx="3"/><rect x="52" y="46" width="16" height="16" rx="3"/><rect x="32" y="68" width="16" height="14" rx="3"/><rect x="52" y="68" width="16" height="14" rx="3"/></g>'),
    '蛋糕': () => svgIcon('<path d="M18 58h64v30H18z" fill="#FFB3C8" ' + O + '/><path d="M18 58c8 8 14-4 22 2s14-6 22 0 12-4 20-2v-8H18z" fill="#fff" ' + O + '/><rect x="46" y="26" width="8" height="24" fill="#F7D038" ' + O + '/><ellipse cx="50" cy="20" rx="6" ry="9" fill="#F28C28"/><circle cx="30" cy="44" r="7" fill="#E23B4E" ' + O + '/><circle cx="70" cy="44" r="7" fill="#E23B4E" ' + O + '/>'),
    '糖果': () => svgIcon('<path d="M28 50 8 32v36zM72 50l20-18v36z" fill="#FFD23F" ' + O + '/><circle cx="50" cy="50" r="24" fill="#FF7FA8" ' + O + '/><path d="M38 38c8 8 16 16 24 24M62 38c-8 8-16 16-24 24" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'),
    '瓜子': () => bagIcon('#8A5A33', '瓜子'), '花生': () => bagIcon('#D9A066', '花生'),
    '果冻': () => cupIcon('#FF7FA8', '果冻'),
    '布丁': () => svgIcon('<path d="M26 44h48l6 40H20z" fill="#F7C948" ' + O + '/><path d="M22 44c4-10 14-16 28-16s24 6 28 16z" fill="#B96A2B" ' + O + '/><circle cx="50" cy="22" r="8" fill="#E23B4E" ' + O + '/>'),
    '面包': () => svgIcon('<path d="M22 38c-8 0-13 8-11 16 1 7 6 11 11 12v22h56V66c5-1 10-5 11-12 2-8-3-16-11-16-4-8-15-13-28-13S26 30 22 38z" fill="#E0A458" ' + O + '/><path d="M34 44c4 4 4 8 0 12M50 42c4 4 4 8 0 12M66 44c4 4 4 8 0 12" fill="none" stroke="#B97A2E" stroke-width="4" stroke-linecap="round"/>'),
    '海苔': () => bagIcon('#2F7D5C', '海苔'),
    '毛巾': () => svgIcon('<path d="M28 12h44v64c0 8-10 12-22 12S28 84 28 76z" fill="#7FC8E8" ' + O + '/><path d="M28 26h44M28 66h44" stroke="#fff" stroke-width="6"/><path d="M36 76v8M46 78v8M56 78v8M66 76v8" stroke="#3A2620" stroke-width="3" stroke-linecap="round"/>'),
    '牙膏': () => svgIcon('<path d="M38 22h24l8 58c0 6-4 9-9 9H39c-5 0-9-3-9-9z" fill="#3CBDB5" ' + O + '/><rect x="40" y="8" width="20" height="14" rx="3" fill="#fff" ' + O + '/><path d="M33 48h34" stroke="#fff" stroke-width="10"/><text x="50" y="72" font-size="14" text-anchor="middle" fill="#fff" font-family="sans-serif">牙膏</text>'),
    '香皂': () => svgIcon('<rect x="14" y="32" width="72" height="40" rx="18" fill="#FFB3C8" ' + O + '/><ellipse cx="50" cy="52" rx="20" ry="11" fill="#FFD3E0"/><g fill="#fff" opacity=".85"><circle cx="30" cy="24" r="7"/><circle cx="48" cy="16" r="9"/><circle cx="68" cy="24" r="6"/></g>'),
    '梳子': () => svgIcon('<path d="M30 10h16v80H30z" fill="#E23B6D" ' + O + '/><path d="M46 16h30M46 30h30M46 44h30M46 58h30M46 72h30" stroke="#E23B6D" stroke-width="8" stroke-linecap="round"/>'),
    '镜子': () => svgIcon('<circle cx="50" cy="40" r="30" fill="#CDEFF5" ' + O + '/><path d="M34 52 58 24" stroke="#fff" stroke-width="7" stroke-linecap="round"/><rect x="43" y="68" width="14" height="24" rx="6" fill="#A9682F" ' + O + '/>'),
    '水杯': () => cupIcon('#4C97DB', '水杯'),
    '雨伞': () => svgIcon('<path d="M8 52C14 26 32 12 50 12s36 14 42 40c-7-6-14-6-21 0-7-6-14-6-21 0-7-6-14-6-21 0-7-6-14-6-21 0z" fill="#E23B4E" ' + O + '/><path d="M50 52v28c0 8 14 8 14-2" fill="none" stroke="#3A2620" stroke-width="5" stroke-linecap="round"/>'),
    '电池': () => svgIcon('<rect x="30" y="18" width="40" height="68" rx="6" fill="#F2C230" ' + O + '/><rect x="42" y="8" width="16" height="10" fill="#999" ' + O + '/><path d="M54 34 40 58h10l-4 18 16-26H52z" fill="#333"/>'),
    '拖鞋': () => svgIcon('<path d="M28 88c-8-22-4-58 8-72 9-10 24-4 26 10 2 20-6 44-14 62z" fill="#FF9B2B" ' + O + '/><path d="M34 44c8-8 16-8 24 0M46 30v22" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'),
    '番茄': () => fruitIcon('#E23B30'), '黄瓜': () => svgIcon('<rect x="22" y="14" width="34" height="74" rx="17" transform="rotate(18 50 50)" fill="#3E9B4F" ' + O + '/><path d="M38 24v54M52 20v58" stroke="#A8D8A8" stroke-width="5" stroke-linecap="round" transform="rotate(18 50 50)"/>'),
    '胡萝卜': () => svgIcon('<path d="M38 34c14-4 26 4 26 14 0 16-20 34-38 44 2-22 6-42 12-58z" fill="#F28C28" ' + O + '/><path d="M44 32C40 20 32 12 22 10c4 10 12 18 22 22zM50 30c2-12 10-20 20-22-2 11-9 19-20 22z" fill="#57B96A" ' + O + '/><path d="M42 52h12M36 68h10" stroke="#C96A1B" stroke-width="4" stroke-linecap="round"/>'),
    '土豆': () => svgIcon('<ellipse cx="50" cy="54" rx="36" ry="30" transform="rotate(-16 50 54)" fill="#D9B078" ' + O + '/><g fill="#B98D54"><circle cx="36" cy="46" r="4"/><circle cx="58" cy="40" r="3.4"/><circle cx="64" cy="62" r="4"/><circle cx="42" cy="68" r="3.4"/></g>'),
    '白菜': () => svgIcon('<path d="M50 92C30 84 20 62 24 38c2-14 12-24 26-24s24 10 26 24c4 24-6 46-26 54z" fill="#DFF2C8" ' + O + '/><path d="M50 14v78M34 24c-4 20-2 42 6 62M66 24c4 20 2 42-6 62" fill="none" stroke="#8FC97A" stroke-width="4"/>'),
    '茄子': () => svgIcon('<path d="M66 30c16 8 20 28 8 46C60 96 32 100 22 88 12 76 26 50 44 38c8-6 16-10 22-8z" fill="#7A4FA3" ' + O + '/><path d="M62 32c-2-12 4-20 14-24-1 11-6 19-14 24z" fill="#57B96A" ' + O + '/><path d="M34 62c4-8 10-14 18-18" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>'),
    '辣椒': () => svgIcon('<path d="M58 26c20 4 28 24 18 44C66 90 42 98 30 90c16-6 26-18 28-36 1-12 0-22 0-28z" fill="#E23B30" ' + O + '/><path d="M58 28c-2-12 4-20 14-24-1 11-6 19-14 24z" fill="#3E9B4F" ' + O + '/>'),
    '南瓜': () => svgIcon('<ellipse cx="50" cy="58" rx="38" ry="30" fill="#F28C28" ' + O + '/><ellipse cx="50" cy="58" rx="20" ry="30" fill="none" stroke="#C96A1B" stroke-width="3.5"/><path d="M50 30c0-9 4-14 10-17" fill="none" stroke="#3E7D3A" stroke-width="7" stroke-linecap="round"/>'),
    '玉米': () => svgIcon('<rect x="34" y="12" width="32" height="66" rx="16" fill="#F7C948" ' + O + '/><path d="M42 16v58M50 14v62M58 16v58M36 30h28M36 46h28M36 62h28" stroke="#D9A41B" stroke-width="3"/><path d="M34 66c-12 2-18 12-18 26 12-2 20-10 24-22zM66 66c12 2 18 12 18 26-12-2-20-10-24-22z" fill="#57B96A" ' + O + '/>'),
    '蘑菇': () => svgIcon('<path d="M14 48C16 26 32 12 50 12s34 14 36 36c-12 5-24 7-36 7S26 53 14 48z" fill="#E23B4E" ' + O + '/><path d="M38 54h24l4 34H34z" fill="#FFF3DC" ' + O + '/><g fill="#fff"><circle cx="34" cy="32" r="6"/><circle cx="58" cy="26" r="7"/><circle cx="70" cy="42" r="5"/></g>'),
    '洋葱': () => svgIcon('<path d="M50 16c4 8 22 16 22 38 0 22-10 36-22 36S28 76 28 54c0-22 18-30 22-38z" fill="#E8D8F2" ' + O + '/><path d="M50 24v60M38 34c-4 16-2 34 4 48M62 34c4 16 2 34-4 48" fill="none" stroke="#B79BD6" stroke-width="3.5"/><path d="M50 16c0-6 3-10 8-12" fill="none" stroke="#57B96A" stroke-width="4" stroke-linecap="round"/>'),
    '生菜': () => svgIcon('<circle cx="50" cy="54" r="34" fill="#A8D86A" ' + O + '/><path d="M28 40c10-8 20 2 30-4 8-5 16 0 18 8M24 62c10-6 18 4 28-2s18 2 24-4" fill="none" stroke="#6FB84F" stroke-width="5" stroke-linecap="round"/>'),
    '铅笔': () => svgIcon('<path d="M64 8l20 20L36 76l-22 8 8-22z" fill="#F2C230" ' + O + '/><path d="M22 62l16 16-24 6z" fill="#F2D8B0" ' + O + '/><path d="M14 84l6-14 8 8z" fill="#333"/><rect x="62" y="6" width="20" height="14" transform="rotate(45 72 13)" fill="#FFB3C8" ' + O + '/>'),
    '橡皮': () => svgIcon('<rect x="16" y="36" width="68" height="34" rx="8" transform="rotate(-14 50 53)" fill="#FFB3C8" ' + O + '/><path d="M52 28l14 34" stroke="#fff" stroke-width="10"/>'),
    '尺子': () => svgIcon('<rect x="10" y="38" width="80" height="26" rx="4" transform="rotate(-18 50 51)" fill="#F7D038" ' + O + '/><path d="M24 34v12M38 30v14M52 26v12M66 22v14M80 18v12" stroke="#3A2620" stroke-width="3"/>'),
    '本子': () => svgIcon('<rect x="26" y="10" width="52" height="80" rx="6" fill="#4C97DB" ' + O + '/><rect x="26" y="10" width="12" height="80" fill="#2B5EA7"/><path d="M46 32h24M46 48h24M46 64h16" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'),
    '剪刀': () => svgIcon('<circle cx="30" cy="76" r="13" fill="none" stroke="#E23B6D" stroke-width="7"/><circle cx="66" cy="80" r="13" fill="none" stroke="#E23B6D" stroke-width="7"/><path d="M38 66 76 14M60 70 24 16" stroke="#B9C4C9" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="46" r="5" fill="#666"/>'),
    '胶水': () => bottleIcon('#F28C28', '胶水'),
    '书包': () => svgIcon('<path d="M28 34c0-14 10-22 22-22s22 8 22 22v48H28z" fill="#E23B6D" ' + O + '/><path d="M40 14c0-8 20-8 20 0" fill="none" stroke="#3A2620" stroke-width="5"/><rect x="38" y="52" width="24" height="24" rx="6" fill="#FFD23F" ' + O + '/><path d="M28 40h44" stroke="#fff" stroke-width="5"/>'),
    '钢笔': () => svgIcon('<path d="M66 6l22 22-44 44-20 6 6-20z" fill="#2B3A67" ' + O + '/><path d="M30 58l14 14-20 6z" fill="#F2C230" ' + O + '/><path d="M58 18l14 14" stroke="#F2C230" stroke-width="5"/>'),
    '蜡笔': () => svgIcon('<path d="M40 22l10-16 10 16v62H40z" fill="#57B96A" ' + O + '/><path d="M40 36h20M40 70h20" stroke="#fff" stroke-width="6"/>'),
    '订书机': () => svgIcon('<path d="M14 62c20-18 48-24 72-18l-4 14H22z" fill="#E23B4E" ' + O + '/><rect x="16" y="72" width="70" height="12" rx="4" fill="#666" ' + O + '/>'),
    '便利贴': () => svgIcon('<path d="M24 18h52v52l-14 14H24z" fill="#F7D038" ' + O + '/><path d="M62 84V70h14" fill="#E0B81B" ' + O + '/><path d="M36 38h28M36 52h20" stroke="#B98D1B" stroke-width="5" stroke-linecap="round"/>'),
    '圆规': () => svgIcon('<circle cx="50" cy="16" r="8" fill="#666" ' + O + '/><path d="M50 24 28 88M50 24l24 60" stroke="#4C97DB" stroke-width="7" stroke-linecap="round"/><path d="M28 88l-4 8M74 84l6 6" stroke="#333" stroke-width="4" stroke-linecap="round"/>'),
  };
  function goodsIcon(name) {
    if (ICONS[name]) return '<svg role="img" aria-label="' + name + '"><use href="#g-' + ICONS[name] + '"/></svg>';
    return ICON_DRAW[name] ? ICON_DRAW[name]() : fruitIcon('#E23B30');
  }

  let shelves = [], items = [];

  function buildLevel() {
    const cfg = LEVELS[level - 1];
    const shelvesEl = document.querySelector('.shelves');
    shelvesEl.innerHTML = '';
    shelves = cfg.cats.map(catId => {
      const cat = CATS[catId];
      const el = document.createElement('section');
      el.className = 'shelf'; el.dataset.shelf = catId;
      let slotsHtml = '';
      for (let i = 0; i < cfg.per; i++) slotsHtml += '<div class="slot"></div>';
      el.innerHTML = '<div class="slots" style="grid-template-columns:repeat(' + cfg.per + ',1fr)">' + slotsHtml +
        '</div><div class="rail"><h2>' + cat.name + '</h2></div>';
      shelvesEl.appendChild(el);
      return { id: catId, name: cat.name, el, slots: Array.from(el.querySelectorAll('.slot')), filled: [] };
    });
    layer.innerHTML = '';
    items = [];
    cfg.cats.forEach(catId => {
      const cat = CATS[catId];
      // 每关从该类 12 件里随机抽 per 件，关卡越高商品越多样
      shuffle(cat.goods).slice(0, cfg.per).forEach(name => {
        const el = document.createElement('div');
        el.className = 'item';
        const icon = goodsIcon(name);
        el.innerHTML = '<div class="lift">' + icon + '<span class="name" aria-hidden="true">' + name + '</span></div>';
        layer.appendChild(el);
        items.push({ id: name, name, shelf: catId, el, fx: .5, fy: .5, jx: 0, jy: 0, cell: 0, z: 0, moved: false, slot: null, missed: false });
      });
    });
    $('level').textContent = level + '/10';
  }

  /* ---------- 状态 ---------- */
  let size = 80, grid = '', score = 0, topZ = 0, edgeLeft = 0;
  let drag = null, frame = 0, finishTimer = 0;

  /* ---------- 布局 ---------- */
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function groundRect() {
    const f = ground.getBoundingClientRect();
    const left = f.left + Math.max(6, edgeLeft), room = f.right - 6 - left;
    const w = Math.min(room, 1320);
    return { x: left + (room - w) / 2, y: f.top + 6, w, h: f.height - 12 };
  }

  // 按地面形状选行列数，让每件商品尽量大且初始不重叠
  function chooseGrid(f) {
    const n = items.length || 12;
    const opts = [];
    for (let c = 2; c <= 8; c++) opts.push([c, Math.ceil(n / c)]);
    return opts
      .map(([c, r]) => ({ c, r, w: f.w / c, h: f.h / r }))
      .sort((a, b) => Math.min(b.w, b.h) - Math.min(a.w, a.h))[0];
  }

  function moveTo(it, x, y, scale) {
    it.el.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px) scale(${scale || 1})`;
  }

  function settle(it, f) {
    if (it.slot) {
      const r = it.slot.getBoundingClientRect();
      const s = Math.min(r.width, r.height) * .92;
      moveTo(it, r.left + r.width / 2, r.bottom - s * .47, s / size);
      it.el.style.zIndex = 5;
    } else {
      f = f || groundRect();
      moveTo(it, f.x + it.fx * f.w, f.y + it.fy * f.h);
      it.el.style.zIndex = it.z;
    }
  }

  function layout(rescatter) {
    // 先按常规布局量地面高度，放不下两排商品时改用紧凑布局
    game.classList.remove('tight');
    game.classList.toggle('tight', ground.offsetHeight < 100);
    const f = groundRect(), g = chooseGrid(f);
    const slotWidth = shelves[0].slots[0].offsetWidth;
    size = Math.round(clamp(Math.min(g.w, g.h) * .84, 32, 132));
    layer.style.setProperty('--size', size + 'px');
    layer.style.setProperty('--near', Math.min(1.14, slotWidth * 1.08 / size));
    ground.classList.toggle('compact', f.h < 280);

    const key = g.c + 'x' + g.r;
    const reset = rescatter || key !== grid;
    grid = key;
    items.forEach(it => {
      // 玩家挪过的商品留在原处；其余按格子重算，地面变矮时也不会互相重叠
      if (reset) it.moved = false;
      if (it.moved) return;
      const cx = (it.cell % g.c + .5) * g.w + it.jx * (g.w - size) / 2;
      const cy = (Math.floor(it.cell / g.c) + .5) * g.h + it.jy * (g.h - size) / 2;
      it.fx = cx / f.w;
      it.fy = cy / f.h;
    });
    items.forEach(it => settle(it, f));
  }

  // 首次摆放和窗口变化时直接就位，不播放移动动画
  function instantly(fn) {
    layer.classList.add('instant');
    fn();
    void layer.offsetWidth;
    layer.classList.remove('instant');
  }

  function relayout() {
    cancelDrag();
    instantly(() => layout(false));
  }

  /* ---------- 开局 ---------- */
  function newGame() {
    clearTimeout(finishTimer);
    clearInterval(timerId);
    buildLevel();
    result.hidden = true;
    game.classList.remove('won');
    score = 0;
    coinGranted = false;
    topZ = 10 + items.length;
    shelves.forEach(s => { s.filled = []; });
    shuffle(items).forEach((it, i) => {
      it.cell = i;
      it.z = 10 + i;
      it.jx = Math.random() * 1.7 - .85;
      it.jy = Math.random() * 1.7 - .85;
      it.slot = null;
      it.missed = false;
      it.el.classList.remove('placed');
      it.el.style.setProperty('--tilt', Math.round(Math.random() * 56 - 28) + 'deg');
    });
    layout(true);
    updateHud();
    const cfg = LEVELS[level - 1];
    timeLeft = cfg.time;
    $('timerWrap').hidden = !cfg.time;
    if (cfg.time) {
      $('timer').textContent = timeLeft + '秒';
      timerId = setInterval(() => {
        timeLeft--;
        $('timer').textContent = Math.max(0, timeLeft) + '秒';
        if (timeLeft <= 0) { clearInterval(timerId); fail(); }
      }, 1000);
    }
    say('第' + level + '关：' + RULE + (cfg.time ? '，限时' + cfg.time + '秒' : ''));
  }

  function placedCount() { return items.filter(it => it.slot).length; }

  function updateHud() {
    $('count').textContent = `${placedCount()}/${items.length}`;
    $('score').textContent = score;
  }

  function say(text, bad) {
    if (statusEl.textContent !== text) statusEl.textContent = text;
    statusEl.classList.toggle('bad', !!bad);
  }

  /* ---------- 拖拽（鼠标、触屏、触控笔共用） ---------- */
  function shelfAt(rects, x, y) {
    const pad = 6;
    return shelves.find((s, i) => {
      const r = rects[i];
      return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
    });
  }

  // 先看商品中心，再看手指位置
  function dropTarget(d) { return shelfAt(d.rects, d.x, d.y + d.lift) || shelfAt(d.rects, d.px, d.py); }

  function highlight(shelf) { shelves.forEach(s => s.el.classList.toggle('over', s === shelf)); }

  // 商品叠在一起时：按在最上层那件的图案上就拿它，按在它边缘的空白处则拿中心最近的那件
  function pickItem(px, py) {
    const hits = items.filter(it => !it.slot).map(it => {
      const r = it.el.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      return { it, x, y, dist: Math.hypot(px - x, py - y), inside: Math.max(Math.abs(px - x), Math.abs(py - y)) <= size / 2 };
    }).filter(h => h.inside).sort((a, b) => b.it.z - a.it.z);
    return hits.find(h => h.dist < size * .36) || hits.sort((a, b) => a.dist - b.dist)[0];
  }

  function onDown(e) {
    // 主指针再次按下，说明上一次的抬手事件已经丢失，先收尾，避免一直拿不起商品
    if (drag && e.isPrimary) cancelDrag();
    if (drag || e.button !== 0) return;
    const hit = pickItem(e.clientX, e.clientY);
    if (!hit) return;
    e.preventDefault();
    const it = hit.it, el = it.el;
    it.z = ++topZ;                // 最近碰过的放在最上层
    // 触屏时把商品抬到手指上方，免得被挡住
    const lift = e.pointerType === 'touch' ? -size * .4 : 0;
    drag = {
      it, lift, id: e.pointerId, x: hit.x, y: hit.y, px: e.clientX, py: e.clientY,
      dx: hit.x - e.clientX, dy: hit.y - e.clientY,
      rects: shelves.map(s => s.el.getBoundingClientRect()),   // 拖动中货架不动，只量一次
    };
    el.style.setProperty('--lift', lift + 'px');
    el.classList.add('dragging');
    el.style.zIndex = 9000;
    moveTo(it, hit.x, hit.y);
    el.setPointerCapture(e.pointerId);
  }

  function track(e) {
    drag.px = e.clientX;
    drag.py = e.clientY;
    drag.x = e.clientX + drag.dx;
    drag.y = e.clientY + drag.dy;
  }

  // 每帧最多更新一次画面
  function paintDrag() {
    frame = 0;
    if (!drag) return;
    const over = dropTarget(drag);
    moveTo(drag.it, drag.x, drag.y);
    highlight(over);
    drag.it.el.classList.toggle('near', !!over);
  }

  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    track(e);
    if (!frame) frame = requestAnimationFrame(paintDrag);
  }

  function endDrag() {
    const d = drag;
    drag = null;
    cancelAnimationFrame(frame);
    frame = 0;
    d.it.el.classList.remove('dragging', 'near');
    highlight(null);
    return d;
  }

  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    track(e);
    const d = endDrag(), shelf = dropTarget(d);
    if (shelf) {
      if (shelf.id === d.it.shelf) placeRight(d, shelf);
      else placeWrong(d, shelf);
      return;
    }

    // 放在地面上就留在原处，放到别处则回到原位
    const f = groundRect(), y = d.y + d.lift;
    if (y > f.y - size * .3) {
      const mx = size / 2 / f.w, my = size / 2 / f.h;
      d.it.fx = clamp((d.x - f.x) / f.w, mx, 1 - mx);
      d.it.fy = clamp((y - f.y) / f.h, my, 1 - my);
      d.it.moved = true;
    }
    settle(d.it);
  }

  // 来电、系统手势等打断拖拽时，商品回到原位
  function cancelDrag(e) {
    if (drag && (!e || e.pointerId === drag.id)) settle(endDrag().it);
  }

  /* ---------- 判定与计分 ---------- */
  function placeRight(d, shelf) {
    const it = d.it;
    // 放进离松手位置最近的空格
    const centre = s => { const r = s.getBoundingClientRect(); return r.left + r.width / 2; };
    it.slot = shelf.slots
      .filter(s => !shelf.filled.includes(s))
      .sort((a, b) => Math.abs(centre(a) - d.x) - Math.abs(centre(b) - d.x))[0];
    shelf.filled.push(it.slot);
    it.el.classList.add('placed');
    settle(it);

    const gain = it.missed ? SCORE_RETRY : SCORE_FIRST_TRY;
    score += gain;
    updateHud();
    showPoints(it.slot, gain);

    if (placedCount() === items.length) {
      say('全部归位，收工！');
      finishTimer = setTimeout(finish, 620);
    } else {
      say(`${it.name}归位，+${gain} 分`);
    }
  }

  function placeWrong(d, shelf) {
    const it = d.it;
    it.missed = true;
    settle(it);
    it.el.style.zIndex = 8900;    // 飞回地面途中保持在最上层
    shelf.el.classList.remove('wrong');
    void shelf.el.offsetWidth;    // 连续放错时重新触发抖动
    shelf.el.classList.add('wrong');
    setTimeout(() => {
      shelf.el.classList.remove('wrong');
      if (!drag || drag.it !== it) settle(it);
    }, 440);
    say(`${it.name}不属于${shelf.name}，再想想`, true);
  }

  function showPoints(slot, gain) {
    const r = slot.getBoundingClientRect(), p = document.createElement('span');
    p.className = 'points';
    p.textContent = '+' + gain;
    p.style.left = r.left + r.width / 2 + 'px';
    p.style.top = r.top + r.height * .3 + 'px';
    layer.appendChild(p);
    setTimeout(() => p.remove(), 950);
  }

  function fail() {
    cancelDrag();
    result.querySelector('h2').textContent = '时间到';
    result.querySelector('.total b').textContent = score;
    result.querySelector('.detail').textContent = '还差 ' + (items.length - placedCount()) + ' 件没归位，再试一次吧';
    $('nextBtn').hidden = true;
    result.hidden = false;
  }

  function finish() {
    clearInterval(timerId);
    result.querySelector('h2').textContent = '过关！';
    if (level < 10) unlocked = Math.max(unlocked, level + 1);
    saveLevel();
    $('nextBtn').hidden = level >= 10;
    // 按货架上的顺序依次跳一下
    let i = 0;
    shelves.forEach(s => s.slots.forEach(slot => {
      items.find(it => it.slot === slot).el.style.setProperty('--i', i++);
    }));
    game.classList.add('won');

    const firstTry = items.filter(it => !it.missed).length, full = items.length * SCORE_FIRST_TRY;
    result.querySelector('.total b').textContent = score;
    result.querySelector('.detail').textContent = firstTry === items.length
      ? `${items.length} 件全部一次放对，拿到满分！`
      : `${items.length} 件商品，${firstTry} 件一次放对，满分 ${full} 分`;
    if (!coinGranted) { coinGranted = true; coins += score; saveDecor(); applyDecor(); }
    result.querySelector('.detail').textContent += '，得分换成 ' + score + ' 金币，去装扮小店吧';
    result.hidden = false;
  }


  /* ---------- 装扮系统 ---------- */
  const DECOR = [
    { key: 'wall', title: '墙纸', options: [
      { id: 'mint', name: '薄荷绿', price: 0, color: '#E3EEE2' },
      { id: 'cream', name: '奶油黄', price: 40, color: '#F7EBC8' },
      { id: 'sky', name: '天空蓝', price: 60, color: '#D9EAF5' },
      { id: 'sakura', name: '樱花粉', price: 80, color: '#F9DEE4' } ] },
    { key: 'floor', title: '地板', options: [
      { id: 'stone', name: '水磨石', price: 0, color: '#DADBD3' },
      { id: 'warm', name: '暖木色', price: 40, color: '#E8D9C0' },
      { id: 'cool', name: '清凉灰蓝', price: 60, color: '#C9D8DC' },
      { id: 'pink', name: '粉陶砖', price: 80, color: '#EFD3D8' } ] },
    { key: 'sign', title: '招牌', options: [
      { id: 'red', name: '经典红', price: 0, color: '#C5281F' },
      { id: 'green', name: '邮筒绿', price: 40, color: '#2F7D5C' },
      { id: 'blue', name: '海军蓝', price: 60, color: '#2B5EA7' },
      { id: 'purple', name: '葡萄紫', price: 80, color: '#7A4FA3' } ] },
    { key: 'plant', title: '绿植', options: [
      { id: 'none', name: '暂不放', price: 0, color: '#EFEFEF' },
      { id: 'one', name: '一盆绿植', price: 50, color: '#57B96A' },
      { id: 'two', name: '两盆绿植', price: 90, color: '#2F7D5C' } ] },
  ];
  let coins = 50, owned = {}, equipped = {}, coinGranted = false;
  DECOR.forEach(c => { equipped[c.key] = c.options[0].id; owned[c.key + ':' + c.options[0].id] = true; });
  try {
    const saved = JSON.parse(localStorage.getItem('xiaodian-decor') || 'null');
    if (saved) { coins = saved.coins | 0; owned = saved.owned || owned; equipped = Object.assign(equipped, saved.equipped || {}); }
  } catch (e) { /* 存不了就只在本次打开期间有效 */ }
  function saveDecor() {
    try { localStorage.setItem('xiaodian-decor', JSON.stringify({ coins, owned, equipped })); } catch (e) {}
  }
  function applyDecor() {
    const pick = k => DECOR.find(c => c.key === k).options.find(o => o.id === equipped[k]) || DECOR.find(c => c.key === k).options[0];
    document.documentElement.style.setProperty('--wall', pick('wall').color);
    const fl = $('floor');
    fl.className = equipped.floor === 'stone' ? '' : 'tint-' + equipped.floor;
    fl.id = 'floor';
    document.querySelector('h1').style.background = pick('sign').color;
    $('plantL').hidden = equipped.plant === 'none';
    $('plantR').hidden = equipped.plant !== 'two';
    $('coinCount').textContent = coins;
    $('shopCoins').textContent = coins;
  }
  function renderShop() {
    const body = $('shopBody');
    body.innerHTML = '';
    DECOR.forEach(cat => {
      const h = document.createElement('h3'); h.textContent = cat.title; body.appendChild(h);
      const row = document.createElement('div'); row.className = 'row';
      cat.options.forEach(opt => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'opt' + (equipped[cat.key] === opt.id ? ' on' : '');
        const has = owned[cat.key + ':' + opt.id];
        b.innerHTML = '<span class="sw" style="background:' + opt.color + '"></span>' + opt.name + '<br>' +
          (equipped[cat.key] === opt.id ? '使用中' : has ? '换上' : opt.price + ' 金币');
        b.disabled = !has && coins < opt.price;
        b.addEventListener('click', () => {
          if (!owned[cat.key + ':' + opt.id]) {
            if (coins < opt.price) return;
            coins -= opt.price;
            owned[cat.key + ':' + opt.id] = true;
          }
          equipped[cat.key] = opt.id;
          saveDecor(); applyDecor(); renderShop();
          say('已换上' + opt.name);
        });
        row.appendChild(b);
      });
      body.appendChild(row);
    });
    applyDecor();
  }
  function openShop() { renderShop(); $('shop').hidden = false; }
  $('shopBtn').addEventListener('click', openShop);
  $('resultShopBtn').addEventListener('click', openShop);
  $('shopClose').addEventListener('click', () => { $('shop').hidden = true; });
  $('shop').addEventListener('click', e => { if (e.target === $('shop')) $('shop').hidden = true; });

  /* ---------- 小红书容器：避开顶部胶囊按钮和左边缘侧滑热区 ---------- */
  // 判断方式按小工具在线文档 §3.6、§3.11。普通浏览器里没有 window.xhs，会直接跳过
  const MIN_CLIENT = 9490;        // getWindowInfo 需要客户端 9.49+

  function launchEnv(options) { return (options && options.miniToolEnv) || {}; }

  function clientVersion(env) {
    // buildVersion 末三位是编译序号，例如 9490012 表示 9.49.0
    return /^[1-9]\d{6,}$/.test(String(env.buildVersion)) ? Math.floor(Number(env.buildVersion) / 1000) : 0;
  }

  async function readWindowInfo() {
    const xhs = window.xhs, tool = xhs && xhs.miniTool;
    if (!tool || typeof tool.getWindowInfo !== 'function') return;
    try {
      let version = clientVersion(launchEnv(xhs.launchOptions));
      if (!version && typeof tool.getLaunchOptions === 'function') {
        version = clientVersion(launchEnv(await tool.getLaunchOptions()));
      }
      if (version >= MIN_CLIENT) applyWindowInfo(await tool.getWindowInfo());
    } catch (err) {
      // 读不到时保留 CSS 里的安全区留白，不影响游戏
      console.warn('getWindowInfo:', err && (err.errMsg || err.message));
    }
  }

  function applyWindowInfo(info) {
    if (!info) return;
    const visible = r => !!r && r.width > 0 && r.height > 0;
    const menu = info.menuButtons || {};
    const buttons = visible(menu.capsule) ? [menu.capsule] : [menu.back, menu.me, menu.share].filter(visible);
    const safeTop = (info.safeArea && info.safeArea.top) || 0;
    const top = buttons.reduce((max, r) => Math.max(max, r.bottom), safeTop);
    // 信息不完整时 top 为 0，此时保留 CSS 里的安全区留白
    if (top > 0) document.documentElement.style.setProperty('--content-top', top + 'px');
    edgeLeft = visible(info.gestureArea) ? Math.min(info.gestureArea.right, window.innerWidth * .15) : 0;
    relayout();
  }

  /* ---------- 启动 ---------- */
  layer.addEventListener('pointerdown', onDown);
  layer.addEventListener('pointermove', onMove);
  layer.addEventListener('pointerup', onUp);
  layer.addEventListener('pointercancel', cancelDrag);
  layer.addEventListener('lostpointercapture', cancelDrag);
  layer.addEventListener('contextmenu', e => e.preventDefault());
  // 切到后台时系统不一定补发 pointercancel
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelDrag(); });
  $('againBtn').addEventListener('click', newGame);
  $('nextBtn').addEventListener('click', () => { if (level < 10) { level++; saveLevel(); newGame(); } });
  function renderLevels() {
    const grid = $('levelGrid'); grid.innerHTML = '';
    for (let i = 1; i <= 10; i++) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = i;
      b.className = i === level ? 'on' : '';
      b.disabled = i > unlocked;
      b.addEventListener('click', () => { level = i; saveLevel(); $('levels').hidden = true; newGame(); });
      grid.appendChild(b);
    }
  }
  $('levelBtn').addEventListener('click', () => { renderLevels(); $('levels').hidden = false; });
  $('levelClose').addEventListener('click', () => { $('levels').hidden = true; });

  applyDecor();
  instantly(newGame);

  // 走到这里说明商品已摆好，撤掉 HTML 里的准备提示
  $('boot').remove();
  ground.setAttribute('aria-busy', 'false');

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    relayout();
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(readWindowInfo, 200);
  });
  // 字体载入或容器调整等引起的高度变化；Chrome 61 没有 ResizeObserver，靠 resize 兜底
  if (typeof ResizeObserver === 'function') new ResizeObserver(relayout).observe(ground);

  // 启动快照可能随启动参数一起提供，先用它避免首帧跳动，再读实测值
  applyWindowInfo(launchEnv(window.xhs && window.xhs.launchOptions).windowInfo);
  readWindowInfo();
}());
