import { selectValue, derived, classes, toNumber } from "../state";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import { BASIS_LABELS } from "../ziweiProfessionalChart.js";
import locations from "../data/ziweiLocations.json";
export default function ZiweiBirthFields(incoming: any = {}) {
  const props = incoming;
  const form = props.model;
  const cities = derived(
    () =>
      locations.provinces.find((p) => p.code === Number(form.value.province))
        ?.cities || [],
  );
  const zones = [
    "Asia/Shanghai",
    "Asia/Hong_Kong",
    "Asia/Macau",
    "Asia/Taipei",
    "Asia/Singapore",
    "Asia/Kuala_Lumpur",
    "Asia/Tokyo",
    "Asia/Seoul",
    "Europe/London",
    "Europe/Paris",
    "America/New_York",
    "America/Los_Angeles",
    "Australia/Sydney",
    "Pacific/Auckland",
    "UTC",
  ];
  const hasSolarLocation = derived(() => form.value.longitude !== "");
  function chooseProvince() {
    form.value.city = "";
    form.value.longitude = "";
    const zone = {
      710000: "Asia/Taipei",
      810000: "Asia/Hong_Kong",
      820000: "Asia/Macau",
    }[form.value.province];
    if (form.value.province === "overseas") {
      form.value.timeZone = "";
      form.value.calculationBasis = "local-clock";
    } else form.value.timeZone = zone || "Asia/Shanghai";
  }
  function chooseCity() {
    const city = cities.value.find((c) => c.code === Number(form.value.city));
    form.value.longitude = city?.longitude ?? "";
  }

  return (
    <>
      <div class="zp-form-head">
        <h3>{"出生资料"}</h3>
        <div role="group" aria-label="输入历法" class="zp-segment">
          <button
            type="button"
            aria-pressed={
              form.value.calendarType === "solar" ? "true" : "false"
            }
            onClick={() => {
              form.value.calendarType = "solar";
            }}
          >
            {"公历"}
          </button>
          <button
            type="button"
            aria-pressed={
              form.value.calendarType === "lunar" ? "true" : "false"
            }
            onClick={() => {
              form.value.calendarType = "lunar";
            }}
          >
            {"农历"}
          </button>
        </div>
      </div>
      <div
        class={classes("zp-fields zp-birth-fields", {
          "is-lunar": form.value.calendarType === "lunar",
        })}
      >
        <Show
          when={form.value.calendarType === "solar"}
          fallback={
            <div class="zp-lunar">
              <label>
                {"农历年"}
                <input
                  value={form.value.lunarYear}
                  type="number"
                  inputmode="numeric"
                  min="1950"
                  max="2099"
                  placeholder="年份"
                  required={true}
                  onInput={($event) => {
                    form.value.lunarYear = toNumber($event.currentTarget.value);
                  }}
                />
              </label>
              <label>
                {"月"}
                <select
                  ref={selectValue(() => form.value.lunarMonth)}
                  onChange={($event) => {
                    form.value.lunarMonth = toNumber(
                      $event.currentTarget.value,
                    );
                  }}
                >
                  <For each={Array.from({ length: 12 }, (_, i) => i + 1)}>
                    {(m) => (
                      <option value={m}>
                        {m}
                        {"月"}
                      </option>
                    )}
                  </For>
                </select>
              </label>
              <label>
                {"日"}
                <input
                  value={form.value.lunarDay}
                  type="number"
                  inputmode="numeric"
                  min="1"
                  max="30"
                  required={true}
                  onInput={($event) => {
                    form.value.lunarDay = toNumber($event.currentTarget.value);
                  }}
                />
              </label>
              <label class="zp-check">
                <input
                  checked={form.value.isLeapMonth}
                  type="checkbox"
                  onChange={($event) => {
                    form.value.isLeapMonth = $event.currentTarget.checked;
                  }}
                />
                {"闰月"}
              </label>
            </div>
          }
        >
          <label>
            {"出生日期 "}
            <span class="zp-picker zp-date">
              <input
                value={form.value.date}
                type="date"
                min="1950-01-01"
                max="2099-12-31"
                required={true}
                onInput={($event) => {
                  form.value.date = $event.currentTarget.value;
                }}
              />
              <span
                aria-hidden="true"
                class={classes("zp-value", {
                  empty: !form.value.date,
                })}
              >
                {form.value.date || "选择日期"}
              </span>
            </span>
          </label>
        </Show>
        <label>
          {"出生钟表时间 "}
          <span class="zp-picker zp-time">
            <input
              value={form.value.time}
              type="time"
              required={true}
              onInput={($event) => {
                form.value.time = $event.currentTarget.value;
              }}
            />
            <span
              aria-hidden="true"
              class={classes("zp-value", {
                empty: !form.value.time,
              })}
            >
              {form.value.time || "选择时间"}
            </span>
          </span>
        </label>
        <fieldset class="zp-gender">
          <legend>{"排盘性别"}</legend>
          <For each={["男", "女"]}>
            {(gender) => (
              <label>
                <input
                  checked={form.value.gender === gender}
                  type="radio"
                  name="zp-gender"
                  value={gender}
                  required={true}
                  onChange={() => {
                    form.value.gender = gender;
                  }}
                />
                <span>{gender}</span>
              </label>
            )}
          </For>
        </fieldset>
      </div>
      <fieldset class="zp-location-choice">
        <legend>{"出生地区"}</legend>
        <div class="zp-location-selects">
          <label>
            <span class="zp-sr">{"省／直辖市／地区"}</span>
            <select
              ref={selectValue(() => form.value.province)}
              onChange={($event) => {
                form.value.province = toNumber($event.currentTarget.value);
                chooseProvince();
              }}
            >
              <option value="">{"省市／地区"}</option>
              <For each={locations.provinces}>
                {(p) => <option value={p.code}>{p.name}</option>}
              </For>
              <option value="overseas">{"海外或其他地区"}</option>
            </select>
          </label>
          <Show
            when={form.value.province !== "overseas"}
            fallback={
              <label>
                <span class="zp-sr">{"出生地法定时区"}</span>
                <input
                  value={form.value.timeZone}
                  list="zp-timezones"
                  placeholder="例如 Asia/Tokyo"
                  required={true}
                  onInput={($event) => {
                    form.value.timeZone = $event.currentTarget.value.trim();
                  }}
                />
              </label>
            }
          >
            <label>
              <span class="zp-sr">{"城市／区县"}</span>
              <select
                ref={selectValue(() => form.value.city)}
                disabled={!form.value.province}
                onChange={($event) => {
                  form.value.city = toNumber($event.currentTarget.value);
                  chooseCity();
                }}
              >
                <option value="">{"城市／区县"}</option>
                <For each={cities.value}>
                  {(c) => <option value={c.code}>{c.name}</option>}
                </For>
              </select>
            </label>
          </Show>
        </div>
        <p class="zp-note">
          {form.value.province === "overseas"
            ? "按所选时区换算当地钟表时间。"
            : hasSolarLocation.value
              ? "已选出生地区，太阳时采用该地区的代表坐标。"
              : "选择城市或区县后可按当地真太阳时排盘。"}
        </p>
      </fieldset>
      <datalist id="zp-timezones">
        <For each={zones}>{(z) => <option value={z} />}</For>
      </datalist>
      <details class="zp-settings">
        <summary>
          {"更多设置 "}
          <span>{"可选"}</span>
        </summary>
        <div class="zp-settings-grid">
          <Show when={form.value.province !== "overseas"}>
            <label>
              {"出生地法定时区"}
              <input
                value={form.value.timeZone}
                list="zp-timezones"
                placeholder="Asia/Shanghai"
                required={true}
                onInput={($event) => {
                  form.value.timeZone = $event.currentTarget.value.trim();
                }}
              />
            </label>
          </Show>
          <label>
            {"出生秒数（选填）"}
            <input
              type="number"
              value={form.value.birthSecond}
              min="0"
              max="59"
              step="1"
              placeholder="不确定请留空"
              onInput={($event) => {
                form.value.birthSecond = toNumber($event.currentTarget.value);
              }}
            />
          </label>
          <label>
            {"排盘时间基准"}
            <select
              ref={selectValue(() => form.value.calculationBasis)}
              onChange={($event) => {
                form.value.calculationBasis = $event.currentTarget.value;
              }}
            >
              <For each={Object.entries(BASIS_LABELS)}>
                {([value, label]) => <option value={value}>{label}</option>}
              </For>
            </select>
          </label>
          <label>
            {"钟表记录口径"}
            <select
              ref={selectValue(() => form.value.recordBasis)}
              onChange={($event) => {
                form.value.recordBasis = $event.currentTarget.value;
              }}
            >
              <option value="legal-clock">{"出生地原始钟表时间"}</option>
              <option value="standard-beijing">
                {"记录已换算为 UTC+8 标准时"}
              </option>
              <option value="unknown">{"尚未确认，先核实"}</option>
            </select>
          </label>
          <label>
            {"安星算法"}
            <select
              ref={selectValue(() => form.value.algorithm)}
              onChange={($event) => {
                form.value.algorithm = $event.currentTarget.value;
              }}
            >
              <option value="zhongzhou">{"中州安星（iztro）"}</option>
              <option value="default">{"通行安星（iztro）"}</option>
            </select>
          </label>
          <label>
            {"子时换日"}
            <select
              ref={selectValue(() => form.value.dayBoundary)}
              onChange={($event) => {
                form.value.dayBoundary = $event.currentTarget.value;
              }}
            >
              <option value="compare">{"23点时保留两种候选"}</option>
              <option value="midnight">{"0点换日"}</option>
              <option value="zi-start">{"23点换日"}</option>
            </select>
          </label>
          <label>
            {"闰月安星"}
            <select
              ref={selectValue(() => form.value.leapRule)}
              onChange={($event) => {
                form.value.leapRule = $event.currentTarget.value;
              }}
            >
              <option value="split">{"初一至十五作本月，十六起作下月"}</option>
              <option value="same-month">{"整月作同名月份"}</option>
            </select>
          </label>
          <label>
            {"星曜亮度表"}
            <select
              ref={selectValue(() => form.value.brightnessTable)}
              onChange={($event) => {
                form.value.brightnessTable = $event.currentTarget.value;
              }}
            >
              <option value="extended">{"观易补表（保留原有亮度）"}</option>
              <option value="iztro">{"仅用 iztro 原表"}</option>
            </select>
          </label>
          <label>
            {"四化表"}
            <select
              ref={selectValue(() => form.value.transformationTable)}
              onChange={($event) => {
                form.value.transformationTable = $event.currentTarget.value;
              }}
            >
              <option value="software">{"iztro 通行四化表"}</option>
              <option value="transcription">{"另一套四化表（王氏）"}</option>
            </select>
          </label>
          <label>
            {"本命年干支分界"}
            <select
              ref={selectValue(() => form.value.yearDivide)}
              onChange={($event) => {
                form.value.yearDivide = $event.currentTarget.value;
              }}
            >
              <option value="normal">{"农历正月初一"}</option>
              <option value="exact">
                {"立春当日换年（按排盘采用的日期）"}
              </option>
            </select>
          </label>
          <label>
            {"运限年、月干支分界"}
            <select
              ref={selectValue(() => form.value.horoscopeDivide)}
              onChange={($event) => {
                form.value.horoscopeDivide = $event.currentTarget.value;
              }}
            >
              <option value="normal">{"农历年、月"}</option>
              <option value="exact">
                {"立春当日换年／节气月（按查询时辰）"}
              </option>
            </select>
          </label>
          <label>
            {"虚岁分界"}
            <select
              ref={selectValue(() => form.value.ageDivide)}
              onChange={($event) => {
                form.value.ageDivide = $event.currentTarget.value;
              }}
            >
              <option value="normal">{"农历正月初一加岁"}</option>
              <option value="birthday">{"农历生日次日加岁"}</option>
            </select>
          </label>
          <Show when={form.value.calendarType === "solar"}>
            <label>
              {"出生时间不确定：最晚到（选填） "}
              <span class="zp-picker zp-date">
                <input
                  value={form.value.rangeEnd}
                  type="datetime-local"
                  min="1950-01-01T00:00"
                  max="2099-12-31T23:59"
                  onInput={($event) => {
                    form.value.rangeEnd = $event.currentTarget.value;
                  }}
                />
                <span
                  aria-hidden="true"
                  class={classes("zp-value", {
                    empty: !form.value.rangeEnd,
                  })}
                >
                  {form.value.rangeEnd?.replace("T", " ") || "选择日期和时间"}
                </span>
              </span>
            </label>
          </Show>
        </div>
        <Group>{props.children}</Group>
      </details>
    </>
  );
}
