export const ZIWEI_TIME_VERSION='GY-ZW-TIME-0.1.0';
export const ZIWEI_TZ_VERSION='2026f';
export const ZIWEI_TIME_SOURCE={
  id:'IANA-2026f-ASIA-SHANGHAI',version:ZIWEI_TZ_VERSION,
  url:'https://data.iana.org/time-zones/tzdb-2026f/asia',
  scope:'Asia/Shanghai，自1950年起的北京时间记录；仅采用已登记的PRC规则。未来规则改变需要更新版本。',
  ruleLines:['Rule PRC 1986 only - May 4 2:00 1:00 D','Rule PRC 1986 1991 - Sep Sun>=11 2:00 0 S','Rule PRC 1987 1991 - Apr Sun>=11 2:00 1:00 D'],
  zone:'Asia/Shanghai: 8:00 PRC C%sT，自1949年5月28日起。',
};
// Dates expanded from PRC rules in tzdb 2026f. AT=2:00 is wall time:
// spring 02:00 UTC+08 -> 03:00 UTC+09; autumn 02:00 UTC+09 -> 01:00 UTC+08.
export const ZIWEI_PRC_DST=Object.freeze([
  {year:1986,start:'1986-05-04',end:'1986-09-14'},
  {year:1987,start:'1987-04-12',end:'1987-09-13'},
  {year:1988,start:'1988-04-17',end:'1988-09-11'},
  {year:1989,start:'1989-04-16',end:'1989-09-17'},
  {year:1990,start:'1990-04-15',end:'1990-09-16'},
  {year:1991,start:'1991-04-14',end:'1991-09-15'},
].map(Object.freeze));
export const ZIWEI_CALENDAR_SOURCES=[
  {id:'HKO-2023',url:'https://www.hko.gov.hk/en/gts/time/calendar/pdf/files/2023e.pdf',label:'香港天文台2023年公历与农历对照表'},
  {id:'HKO-2024',url:'https://www.hko.gov.hk/en/gts/time/calendar/pdf/files/2024e.pdf',label:'香港天文台2024年公历与农历对照表'},
];
