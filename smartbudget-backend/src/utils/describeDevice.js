// A short, readable name for the browser that opened a session.
const BROWSERS = [
  ["Edge", /Edg(e|A|iOS)?\//],
  ["Opera", /OPR\//],
  ["Samsung Internet", /SamsungBrowser\//],
  ["Firefox", /(Firefox|FxiOS)\//],
  ["Chrome", /(Chrome|CriOS)\//],
  ["Safari", /Safari\//],
];

// Order matters: iPhones also say "Mac OS", and Android also says "Linux".
const SYSTEMS = [
  ["iPhone", /iPhone/],
  ["iPad", /iPad/],
  ["Android", /Android/],
  ["Windows", /Windows/],
  ["macOS", /Mac OS X/],
  ["Linux", /Linux/],
];

const find = (list, text) => list.find(([, pattern]) => pattern.test(text))?.[0];

const describeDevice = (userAgent = "") => {
  const browser = find(BROWSERS, userAgent);
  const system = find(SYSTEMS, userAgent);

  if (browser && system) return `${browser} on ${system}`;
  return browser || system || "Unknown device";
};

export default describeDevice;
