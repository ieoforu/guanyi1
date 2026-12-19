// Recognise a temporal requirement, not a calendar date or prediction window.
// Shared by question classification and forecast eligibility.
const pattern=/何时|什么时候|多久|几号|哪天|哪一天|哪一月|何日|何月|到账时间|应期|具体时间|具体日期|时间窗口|时间范围|今天|今日|明天|明日|后天|后日|大后天|今晚|明晚|今早|明早|今年|明年|后年|本年|年内|月内|周内|日内|近期|近日|最近|这几天|这两天|这段时间|接下来|本(?:周|月|季度|季)|这(?:周|个月|个季度|季度|一年)|下(?:个)?(?:周|月|季度|季)|(?:周|月|季|年)(?:初|中旬|下旬|底|末)|期限|截止|截至|到期|春节|元旦|国庆|中秋|端午|清明|五一|十一假期|年前|年后|(?:\d+|[一二三四五六七八九十百两半]+)(?:个?月|天|周|星期|年|日|小时|分钟)(?:之|以)?(?:内|前|后)|\d{4}[-./]\d{1,2}[-./]\d{1,2}|\d{4}年|\d{1,2}月\d{1,2}[日号]/;
// Additional explicit calendar/period expressions. This is classification only:
// no relative date is resolved, and a weekday does not choose a forecast unit.
const calendarPattern=/(?:周|星期|礼拜)[一二三四五六日天]|(?:上|下)半年|第[一二三四1234]季度|(?:\d+|[一二三四五六七八九十百两半]+)个(?:星期|礼拜)(?:之|以)?(?:内|前|后)|(?:\d+|[一二三四五六七八九十百两半]+)(?:个)?工作日(?:之|以)?(?:内|前|后)|(?:^|[^\d])(?:\d{4}[-./](?:0?[1-9]|1[0-2]))(?=$|[^\d/.-])|(?:^|[^\d一二三四五六七八九十])(?:0?[1-9]|1[0-2]|[一二三四五六七八九十]|十一|十二)月(?:份|内|前|后|底|末|初|中旬|下旬|上旬|[，,。？?\s]|这|能|会|可|$)/;
const weekSeasonPattern=/(?:这(?:个)?|本|下(?:个)?)(?:星期|礼拜)|(?:今|明|来)[春夏秋冬](?:(?:之|以)?(?:前|后)|期间|内|[，,。？?\s]|这|能|会|可|$)/;
const solarTermPattern=/(?:立春|雨水|惊蛰|春分|清明|谷雨|立夏|小满|芒种|夏至|小暑|大暑|立秋|处暑|白露|秋分|寒露|霜降|立冬|小雪|大雪|冬至|小寒|大寒)(?:(?:之|以)?(?:前|后)|当日|当天|那天|期间|左右|时|[，,。？?\s]|这|能|会|可|$)/;
export function hasTemporalScope(text){return typeof text==='string'&&(pattern.test(text)||calendarPattern.test(text)||weekSeasonPattern.test(text)||solarTermPattern.test(text));}
