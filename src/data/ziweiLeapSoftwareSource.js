// Software implementation identity only; these are not literature citations.
export const ZIWEI_LEAP_SOFTWARE_SOURCE=Object.freeze({
 version:'iztro@2.6.5',
 natalUrl:'https://docs.iztro.com/posts/astrolabe',
 periodUrl:'https://docs.iztro.com/posts/horoscope',
 files:Object.freeze([
  {file:'lib/utils/index.js',method:'fixLunarMonthIndex',role:'本命安星用月',sha256:'f795bc5af9fc073e2916dea246d6123012665505c2f96163f99c113d6f5f46fb'},
  {file:'lib/astro/palace.js',method:'getSoulAndBody',role:'月份索引与命身宫',sha256:'9194880b891e847adac35eaedba371e3ae2cea9c9296381538f87041bac95203'},
  {file:'lib/astro/astro.js',method:'bySolar',role:'换日后的本命日期',sha256:'3868c6e6901d7f62e3f6dc8101194631b202cd6f325bc0d0798478ba9adf969a'},
  {file:'lib/astro/FunctionalAstrolabe.js',method:'_getHoroscopeBySolarDate',role:'流月公式中的出生月加项',sha256:'d2f8e8a31a9ffe92df24e62e699b60f3d461ce34287c33053784d28c0ede15d5'},
  {file:'lib/utils/date.js',method:'normalizeDayBoundary',role:'晚子换日与避免重复进日',sha256:'1bd5a9351a7d69288360d4ea3be035614997453e1d859add3462cdf44e816a9a'}
 ].map(item=>Object.freeze(item)))
});
