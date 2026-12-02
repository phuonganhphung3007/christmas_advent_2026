/* Per-person calendars.
 *
 * Every person gets the same set of messages but a different, shuffled order
 * for the 24 days. The shuffle is seeded by the person's slug, so it is
 * random-looking but stable on reload.
 *
 * Every person has a photo for all 24 days, so every day's letter always
 * shows its photo. The photo's frame shape (landscape/portrait/square) is
 * detected automatically from the actual photo file.
 *
 * To write a real message for someone, add it to OVERRIDES below:
 *   OVERRIDES["linh-anh"] = { 5: { text: "Hi Linh Anh!", caption: "(optional small line)" } };
 *
 * Photos: put files at  photos/<slug>/<day>.jpg  (.png/.jpeg/.webp also work).
 */

/* ---- message pool (placeholders: replace/extend via OVERRIDES) ---- */
const POOL = [
  { text: "Upload our favorite memories on IG" },
  { text: "I am proud of your progress, {name}" },
  { text: "I hope we will meet each other soon!" },
  { text: "This song reminds me of you", caption: "In Love | LowG ft. Justatee" },
  { text: "We will always have your back" },
  { text: "Write a compliment to a friend" },
  { text: "Sometimes it's okay to be lost" },
  { text: "Share today's update to our group" },
  { text: "Make a meal and share it with someone" },
  { text: "Exercise and share it on a story" },
  { text: "Prepare a gift for a friend" },
  { text: "Tell someone you love them a lot!" },
  { text: "Call someone you've rarely talked to" },
  { text: "Hug a friend or a family member" },
  { text: "You are an important part of my life" },
  { text: "Find a pet photo and post it on IG" },
  { text: "Tell someone what you like the most about them" },
  { text: "Share a photo with a friend you wish could be there" },
  { text: "Spend time with a friend you miss" },
  { text: "You have done a good job, {name}!" },
  { text: "I love you because of who you are" },
  { text: "Send me your favorite song this month", caption: "I'll listen on repeat" },
  { text: "Take a cozy walk, even if you don't want to!" },
  { text: "Share a photo of something that made you smile today" },
  { text: "Drink some water and stretch for a minute" },
  { text: "Thank you for being you, {name}" },
  { text: "Write down three things you are grateful for" },
  { text: "Text someone who made your year better" },
  { text: "Rest today. You earned it." },
  { text: "Remember the best day we had together" },
  { text: "Try something new this week" },
  { text: "Your kindness is noticed more than you know" },
  { text: "Send a voice message to someone you love" },
  { text: "Plan a little get-together for the holidays" },
  { text: "Cheer on a friend today" },
  { text: "Make yourself a warm drink and breathe", caption: "slow is fine" },
  { text: "I'm so happy you are in my life" },
  { text: "Look back at one photo that makes you laugh" },
  { text: "Be proud of how far you've come" },
  { text: "See you very soon, {name}!" }
];

/* ---- Mai Nguyen: the workshop version from the Figma file (fixed order) ---- */
const MAI = [
  ["Upload our favorite memories on IG"],
  ["I am proud of your progress"],
  ["I hope we will meet each other soon!"],
  ["This song reminds me of you", "In Love | LowG ft. Justatee"],
  ["We will always have your back"],
  ["Repost 1 post from @_vanlentine_"],
  ["Write a compliment to a friend"],
  ["Sometimes it's okay to be lost"],
  ["Share today's update to our group"],
  ["Make a meal and share with someone"],
  ["Exercise and share it on a story"],
  ["Prepare a gift for a friend"],
  ["Tell someone you love them a lot!"],
  ["Call someone you've rarely talked to"],
  ["Hug a friend or a family member"],
  ["You are an important part of my life"],
  ["Find a pet photo and post it on IG"],
  ["Tell someone what you like the most about them"],
  ["Share a photo with a friend who you hope can be there with"],
  ["Share a photo of something that made you smile today"],
  ["Spend time with a friend you miss"],
  ["Plan a catch-up with a friend you miss"],
  ["You have done a good job!"],
  ["I love you because of who you are"]
].map(([text, caption]) => ({ text, caption }));

/* ---- Overrides: your real, hand-written messages go here ---- */
const OVERRIDES = {
  "khanh-linh": {
    2: { text: "Remember the best day we had together" },
    7: { text: "Call someone you've rarely talked to" }
  }
};

/* ---- seeded shuffle helpers ---- */
function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rnd) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* Returns [{text, caption}] x 24 for a person (index 0 = day 1). */
window.buildCalendar = function (person) {
  const rnd = mulberry32(hashString(person.slug));
  let days;
  if (person.slug === "mai-nguyen") {
    days = MAI.map(m => ({ ...m }));
  } else {
    days = shuffle(POOL, rnd).slice(0, 24);
  }
  const ov = OVERRIDES[person.slug] || {};
  return days.map((d, i) => {
    const o = ov[i + 1] || {};
    const merged = { ...d, ...o };
    merged.text = merged.text.replace(/\{name\}/g, person.name);
    if (merged.caption) merged.caption = merged.caption.replace(/\{name\}/g, person.name);
    return merged;
  });
};
