import { selectValue, toNumber } from "../dom";
import { Group } from "../ui";
import type { JSX } from "@solidjs/web";
import type { birthDefaults } from "../ziweiHistory.js";
import { For, Show, createMemo } from "solid-js";

import { BASIS_LABELS } from "../ziweiProfessionalChart.js";
import locations from "../data/ziweiLocations.json";
type NumericField =
  | "province"
  | "city"
  | "longitude"
  | "lunarYear"
  | "lunarMonth"
  | "lunarDay"
  | "birthSecond";
export type BirthForm = Omit<ReturnType<typeof birthDefaults>, NumericField> &
  Record<NumericField, string | number>;
type BirthProps = {
  model: BirthForm;
  onChange: (patch: Partial<BirthForm>) => void;
  children?: JSX.Element;
};
export default function ZiweiBirthFields(incoming: BirthProps) {
  const form = () => incoming.model;
  const cities = createMemo(
    () =>
      locations.provinces.find((p) => p.code === Number(form().province))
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
  const hasSolarLocation = createMemo(() => form().longitude !== "");
  function chooseProvince(province: BirthForm["province"]) {
    const zone = {
      710000: "Asia/Taipei",
      810000: "Asia/Hong_Kong",
      820000: "Asia/Macau",
    }[province];
    incoming.onChange({
      province,
      city: "",
      longitude: "",
      timeZone: province === "overseas" ? "" : zone || "Asia/Shanghai",
      ...(province === "overseas" ? { calculationBasis: "local-clock" } : {}),
    });
  }
  function chooseCity(city: BirthForm["city"]) {
    const place = cities().find((c) => c.code === Number(city));
    incoming.onChange({ city, longitude: place?.longitude ?? "" });
  }

  return (
    <>
      <div class="zp-form-head">
        <h3>{"出生资料"}</h3>
        <div role="group" aria-label="输入历法" class="zp-segment">
          <button
            type="button"
            aria-pressed={form().calendarType === "solar" ? "true" : "false"}
            onClick={() => {
              incoming.onChange({ calendarType: "solar" });
            }}
          >
            {"公历"}
          </button>
          <button
            type="button"
            aria-pressed={form().calendarType === "lunar" ? "true" : "false"}
            onClick={() => {
              incoming.onChange({ calendarType: "lunar" });
            }}
          >
            {"农历"}
          </button>
        </div>
      </div>
      <div
        class={[
          "zp-fields zp-birth-fields",
          {
            "is-lunar": form().calendarType === "lunar",
          },
        ]}
      >
        <Show
          when={form().calendarType === "solar"}
          fallback={
            <div class="zp-lunar">
              <label>
                {"农历年"}
                <input
                  value={form().lunarYear}
                  type="number"
                  inputmode="numeric"
                  min="1950"
                  max="2099"
                  placeholder="年份"
                  required={true}
                  onInput={($event) => {
                    incoming.onChange({
                      lunarYear: toNumber($event.currentTarget.value),
                    });
                  }}
                />
              </label>
              <label>
                {"月"}
                <select
                  ref={selectValue(() => form().lunarMonth)}
                  onChange={($event) => {
                    incoming.onChange({
                      lunarMonth: toNumber($event.currentTarget.value),
                    });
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
                  value={form().lunarDay}
                  type="number"
                  inputmode="numeric"
                  min="1"
                  max="30"
                  required={true}
                  onInput={($event) => {
                    incoming.onChange({
                      lunarDay: toNumber($event.currentTarget.value),
                    });
                  }}
                />
              </label>
              <label class="zp-check">
                <input
                  checked={form().isLeapMonth}
                  type="checkbox"
                  onChange={($event) => {
                    incoming.onChange({
                      isLeapMonth: $event.currentTarget.checked,
                    });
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
                value={form().date}
                type="date"
                min="1950-01-01"
                max="2099-12-31"
                required={true}
                onInput={($event) => {
                  incoming.onChange({ date: $event.currentTarget.value });
                }}
              />
              <span
                aria-hidden="true"
                class={[
                  "zp-value",
                  {
                    empty: !form().date,
                  },
                ]}
              >
                {form().date || "选择日期"}
              </span>
            </span>
          </label>
        </Show>
        <label>
          {"出生钟表时间 "}
          <span class="zp-picker zp-time">
            <input
              value={form().time}
              type="time"
              required={true}
              onInput={($event) => {
                incoming.onChange({ time: $event.currentTarget.value });
              }}
            />
            <span
              aria-hidden="true"
              class={[
                "zp-value",
                {
                  empty: !form().time,
                },
              ]}
            >
              {form().time || "选择时间"}
            </span>
          </span>
        </label>
        <fieldset class="zp-gender">
          <legend>{"排盘性别"}</legend>
          <For each={["男", "女"]}>
            {(gender) => (
              <label>
                <input
                  checked={form().gender === gender}
                  type="radio"
                  name="zp-gender"
                  value={gender}
                  required={true}
                  onChange={() => {
                    incoming.onChange({ gender: gender });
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
              value={String(form().province)}
              onChange={($event) => {
                chooseProvince(toNumber($event.currentTarget.value));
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
            when={form().province !== "overseas"}
            fallback={
              <label>
                <span class="zp-sr">{"出生地法定时区"}</span>
                <input
                  value={form().timeZone}
                  list="zp-timezones"
                  placeholder="例如 Asia/Tokyo"
                  required={true}
                  onInput={($event) => {
                    incoming.onChange({
                      timeZone: $event.currentTarget.value.trim(),
                    });
                  }}
                />
              </label>
            }
          >
            <label>
              <span class="zp-sr">{"城市／区县"}</span>
              <select
                ref={selectValue(() => form().city)}
                disabled={!form().province}
                onChange={($event) => {
                  chooseCity(toNumber($event.currentTarget.value));
                }}
              >
                <option value="">{"城市／区县"}</option>
                <For each={cities()}>
                  {(c) => <option value={c.code}>{c.name}</option>}
                </For>
              </select>
            </label>
          </Show>
        </div>
        <p class="zp-note">
          {form().province === "overseas"
            ? "请填写出生地时区。使用太阳时还需在更多设置填写经度。"
            : hasSolarLocation()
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
          <Show when={form().province !== "overseas"}>
            <label>
              {"出生地法定时区"}
              <input
                value={form().timeZone}
                list="zp-timezones"
                placeholder="Asia/Shanghai"
                required={true}
                onInput={($event) => {
                  incoming.onChange({
                    timeZone: $event.currentTarget.value.trim(),
                  });
                }}
              />
            </label>
          </Show>
          <label>
            {"出生秒数（选填）"}
            <input
              type="number"
              value={form().birthSecond}
              min="0"
              max="59"
              step="1"
              placeholder="不确定请留空"
              onInput={($event) => {
                incoming.onChange({
                  birthSecond: toNumber($event.currentTarget.value),
                });
              }}
            />
          </label>
          <label>
            {"排盘时间基准"}
            <select
              value={form().calculationBasis}
              onChange={($event) => {
                incoming.onChange({
                  calculationBasis: $event.currentTarget.value,
                });
              }}
            >
              <For each={Object.entries(BASIS_LABELS)}>
                {([value, label]) => <option value={value}>{label}</option>}
              </For>
            </select>
          </label>
          <Show
            when={
              form().province === "overseas" &&
              ["true-solar", "mean-solar"].includes(form().calculationBasis)
            }
          >
            <label>
              {"出生地经度（东经为正，西经为负）"}
              <input
                type="text"
                placeholder="例如 -74.006，范围 -180 至 180"
                required={true}
                value={form().longitude}
                onInput={(event) => {
                  incoming.onChange({
                    longitude: event.currentTarget.value.replace(/[−－]/g, "-"),
                  });
                }}
              />
            </label>
          </Show>
          <label>
            {"钟表记录口径"}
            <select
              value={form().recordBasis}
              onChange={($event) => {
                incoming.onChange({ recordBasis: $event.currentTarget.value });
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
              value={form().algorithm}
              onChange={($event) => {
                incoming.onChange({ algorithm: $event.currentTarget.value });
              }}
            >
              <option value="zhongzhou">{"中州安星（iztro）"}</option>
              <option value="default">{"通行安星（iztro）"}</option>
            </select>
          </label>
          <label>
            {"子时换日"}
            <select
              value={form().dayBoundary}
              onChange={($event) => {
                incoming.onChange({ dayBoundary: $event.currentTarget.value });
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
              value={form().leapRule}
              onChange={($event) => {
                incoming.onChange({ leapRule: $event.currentTarget.value });
              }}
            >
              <option value="split">{"初一至十五作本月，十六起作下月"}</option>
              <option value="same-month">{"整月作同名月份"}</option>
            </select>
          </label>
          <label>
            {"星曜亮度表"}
            <select
              value={form().brightnessTable}
              onChange={($event) => {
                incoming.onChange({
                  brightnessTable: $event.currentTarget.value,
                });
              }}
            >
              <option value="extended">{"观易补表（保留原有亮度）"}</option>
              <option value="iztro">{"仅用 iztro 原表"}</option>
            </select>
          </label>
          <label>
            {"四化表"}
            <select
              value={form().transformationTable}
              onChange={($event) => {
                incoming.onChange({
                  transformationTable: $event.currentTarget.value,
                });
              }}
            >
              <option value="software">{"iztro 通行四化表"}</option>
              <option value="transcription">{"另一套四化表（王氏）"}</option>
            </select>
          </label>
          <label>
            {"本命年干支分界"}
            <select
              value={form().yearDivide}
              onChange={($event) => {
                incoming.onChange({ yearDivide: $event.currentTarget.value });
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
              value={form().horoscopeDivide}
              onChange={($event) => {
                incoming.onChange({
                  horoscopeDivide: $event.currentTarget.value,
                });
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
              value={form().ageDivide}
              onChange={($event) => {
                incoming.onChange({ ageDivide: $event.currentTarget.value });
              }}
            >
              <option value="normal">{"农历正月初一加岁"}</option>
              <option value="birthday">{"农历生日次日加岁"}</option>
            </select>
          </label>
          <Show when={form().calendarType === "solar"}>
            <label>
              {"出生时间不确定：最晚到（选填） "}
              <span class="zp-picker zp-date">
                <input
                  value={form().rangeEnd}
                  type="datetime-local"
                  min="1950-01-01T00:00"
                  max="2099-12-31T23:59"
                  onInput={($event) => {
                    incoming.onChange({ rangeEnd: $event.currentTarget.value });
                  }}
                />
                <span
                  aria-hidden="true"
                  class={[
                    "zp-value",
                    {
                      empty: !form().rangeEnd,
                    },
                  ]}
                >
                  {form().rangeEnd?.replace("T", " ") || "选择日期和时间"}
                </span>
              </span>
            </label>
          </Show>
        </div>
        <Group>{incoming.children}</Group>
      </details>
    </>
  );
}
