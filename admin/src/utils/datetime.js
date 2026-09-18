/**
 * 展示时间（上传时间 / 发布时间）相关的小工具。
 *
 * - 后端返回 ISO 8601（UTC）；`datetime-local` 输入框用的是浏览器本地时间，
 *   所以两边转换都要经由 Date 对象，不要直接字符串截断。
 */

const pad = (n) => String(n).padStart(2, "0");

/** ISO 字符串 -> <input type="datetime-local"> 需要的本地时间字符串 */
export function toDatetimeLocalValue(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return [
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  ].join("T");
}

/** <input type="datetime-local"> 的值 -> 提交给后端的 ISO 字符串；空值表示「跟随上传时间」 */
export function fromDatetimeLocalValue(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

/** 列表里展示用的时间文案 */
export function formatDisplayTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString();
}
