<script setup>
import {computed} from 'vue';
import {BASIS_LABELS} from '../ziweiProfessionalChart.js';
import locations from '../data/ziweiLocations.json';
const form=defineModel({type:Object,required:true});
const cities=computed(()=>locations.provinces.find(p=>p.code===Number(form.value.province))?.cities||[]);
const zones=['Asia/Shanghai','Asia/Hong_Kong','Asia/Macau','Asia/Taipei','Asia/Singapore','Asia/Kuala_Lumpur','Asia/Tokyo','Asia/Seoul','Europe/London','Europe/Paris','America/New_York','America/Los_Angeles','Australia/Sydney','Pacific/Auckland','UTC'];
const hasSolarLocation=computed(()=>form.value.longitude!=='');
function chooseProvince(){
 form.value.city='';
 form.value.longitude='';
 const zone={710000:'Asia/Taipei',810000:'Asia/Hong_Kong',820000:'Asia/Macau'}[form.value.province];
 if(form.value.province==='overseas'){form.value.timeZone='';form.value.calculationBasis='local-clock';}
 else form.value.timeZone=zone||'Asia/Shanghai';
}
function chooseCity(){
 const city=cities.value.find(c=>c.code===Number(form.value.city));
 form.value.longitude=city?.longitude??'';
}
</script>
<template>
      <div class="zp-form-head"><h3>出生资料</h3><div class="zp-segment" role="group" aria-label="输入历法"><button type="button" :aria-pressed="form.calendarType==='solar'" @click="form.calendarType='solar'">公历</button><button type="button" :aria-pressed="form.calendarType==='lunar'" @click="form.calendarType='lunar'">农历</button></div></div>
      <div class="zp-fields zp-birth-fields" :class="{'is-lunar':form.calendarType==='lunar'}">
        <label v-if="form.calendarType==='solar'">出生日期
          <span class="zp-picker zp-date">
            <input v-model="form.date" type="date" min="1950-01-01" max="2099-12-31" required>
            <span aria-hidden="true" class="zp-value" :class="{empty:!form.date}">{{form.date || '选择日期'}}</span>
          </span>
        </label>
        <div v-else class="zp-lunar">
          <label>农历年<input v-model.number="form.lunarYear" type="number" inputmode="numeric" min="1950" max="2099" placeholder="年份" required></label>
          <label>月<select v-model.number="form.lunarMonth"><option v-for="m in 12" :key="m" :value="m">{{m}}月</option></select></label>
          <label>日<input v-model.number="form.lunarDay" type="number" inputmode="numeric" min="1" max="30" required></label>
          <label class="zp-check"><input v-model="form.isLeapMonth" type="checkbox">闰月</label>
        </div>
        <label>出生钟表时间
          <span class="zp-picker zp-time">
            <input v-model="form.time" type="time" required>
            <span aria-hidden="true" class="zp-value" :class="{empty:!form.time}">{{form.time || '选择时间'}}</span>
          </span>
        </label>
        <fieldset class="zp-gender"><legend>排盘性别</legend>
          <label v-for="gender in ['男','女']" :key="gender"><input v-model="form.gender" type="radio" name="zp-gender" :value="gender" required><span>{{gender}}</span></label>
        </fieldset>
      </div>
      <fieldset class="zp-location-choice">
        <legend>出生地区</legend>
        <div class="zp-location-selects">
          <label><span class="zp-sr">省／直辖市／地区</span><select v-model="form.province" @change="chooseProvince">
            <option value="">省市／地区</option>
            <option v-for="p in locations.provinces" :key="p.code" :value="p.code">{{p.name}}</option>
            <option value="overseas">海外或其他地区</option>
          </select></label>
          <label v-if="form.province!=='overseas'"><span class="zp-sr">城市／区县</span><select v-model="form.city" :disabled="!form.province" @change="chooseCity">
            <option value="">城市／区县</option><option v-for="c in cities" :key="c.code" :value="c.code">{{c.name}}</option>
          </select></label>
          <label v-else><span class="zp-sr">出生地法定时区</span><input v-model.trim="form.timeZone" list="zp-timezones" placeholder="例如 Asia/Tokyo" required></label>
        </div>
        <p class="zp-note">{{form.province==='overseas'?'按所选时区换算当地钟表时间。':hasSolarLocation?'已选出生地区，太阳时采用该地区的代表坐标。':'选择城市或区县后可按当地真太阳时排盘。'}}</p>
      </fieldset>
      <datalist id="zp-timezones"><option v-for="z in zones" :key="z" :value="z"/></datalist>
      <details class="zp-settings"><summary>更多设置 <span>可选</span></summary><div class="zp-settings-grid">
        <label v-if="form.province!=='overseas'">出生地法定时区<input v-model.trim="form.timeZone" list="zp-timezones" placeholder="Asia/Shanghai" required></label>
        <label>出生秒数（选填）<input type="number" v-model.number="form.birthSecond" min="0" max="59" step="1" placeholder="不确定请留空"></label>
        <label>排盘时间基准<select v-model="form.calculationBasis"><option v-for="(label,value) in BASIS_LABELS" :key="value" :value="value">{{label}}</option></select></label>
        <label>钟表记录口径<select v-model="form.recordBasis"><option value="legal-clock">出生地原始钟表时间</option><option value="standard-beijing">记录已换算为 UTC+8 标准时</option><option value="unknown">尚未确认，先核实</option></select></label>
        <label>安星算法<select v-model="form.algorithm"><option value="zhongzhou">中州安星（iztro）</option><option value="default">通行安星（iztro）</option></select></label>
        <label>子时换日<select v-model="form.dayBoundary"><option value="compare">23点时保留两种候选</option><option value="midnight">0点换日</option><option value="zi-start">23点换日</option></select></label>
        <label>闰月安星<select v-model="form.leapRule"><option value="split">初一至十五作本月，十六起作下月</option><option value="same-month">整月作同名月份</option></select></label>
        <label>星曜亮度表<select v-model="form.brightnessTable"><option value="extended">观易补表（保留原有亮度）</option><option value="iztro">仅用 iztro 原表</option></select></label>
        <label>四化表<select v-model="form.transformationTable"><option value="software">iztro 通行四化表</option><option value="transcription">另一套四化表（王氏）</option></select></label>
        <label>本命年干支分界<select v-model="form.yearDivide"><option value="normal">农历正月初一</option><option value="exact">立春当日换年（按排盘采用的日期）</option></select></label>
        <label>运限年、月干支分界<select v-model="form.horoscopeDivide"><option value="normal">农历年、月</option><option value="exact">立春当日换年／节气月（按查询时辰）</option></select></label>
        <label>虚岁分界<select v-model="form.ageDivide"><option value="normal">农历正月初一加岁</option><option value="birthday">农历生日次日加岁</option></select></label>
        <label v-if="form.calendarType==='solar'">出生时间不确定：最晚到（选填）
          <span class="zp-picker zp-date">
            <input v-model="form.rangeEnd" type="datetime-local" min="1950-01-01T00:00" max="2099-12-31T23:59">
            <span aria-hidden="true" class="zp-value" :class="{empty:!form.rangeEnd}">{{form.rangeEnd?.replace('T',' ') || '选择日期和时间'}}</span>
          </span>
        </label>
      </div><slot/></details>
</template>
