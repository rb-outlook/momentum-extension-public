// One quote per day. Your own quotes (Settings, one per line as "quote - author") replace
// the built-in set when present.

import { $, esc } from "../util.js";

const BUILT_IN = [
  ["Well done is better than well said.", "Benjamin Franklin"],
  ["It is not enough to be busy. The question is: what are we busy about?", "Henry David Thoreau"],
  ["The best way to predict the future is to invent it.", "Alan Kay"],
  ["There is nothing so useless as doing efficiently that which should not be done at all.", "Peter Drucker"],
  ["The essence of strategy is choosing what not to do.", "Michael Porter"],
  ["Plans are worthless, but planning is everything.", "Dwight D. Eisenhower"],
  ["You miss 100% of the shots you don't take.", "Wayne Gretzky"],
  ["We are what we repeatedly do. Excellence, then, is not an act, but a habit.", "Will Durant"],
  ["The impediment to action advances action. What stands in the way becomes the way.", "Marcus Aurelius"],
  ["Waste no more time arguing about what a good man should be. Be one.", "Marcus Aurelius"],
  ["It is not that we have a short time to live, but that we waste a lot of it.", "Seneca"],
  ["Hard choices, easy life. Easy choices, hard life.", "Jerzy Gregorek"],
  ["If everything seems under control, you're not going fast enough.", "Mario Andretti"],
  ["Simplicity is prerequisite for reliability.", "Edsger W. Dijkstra"],
  ["Focus means saying no to the hundred other good ideas.", "Steve Jobs"],
  ["The best time to plant a tree was 20 years ago. The second best time is now.", "Proverb"],
  ["Fall seven times, stand up eight.", "Japanese proverb"],
  ["Make it work, make it right, make it fast.", "Kent Beck"],
  ["Leadership is the capacity to translate vision into reality.", "Warren Bennis"],
  ["The only way to do great work is to love what you do.", "Steve Jobs"],
  ["Price is what you pay. Value is what you get.", "Warren Buffett"],
  ["It takes 20 years to build a reputation and five minutes to ruin it.", "Warren Buffett"],
  ["Your most unhappy customers are your greatest source of learning.", "Bill Gates"],
  ["Ideas are easy. Implementation is hard.", "Guy Kawasaki"],
  ["If you are not embarrassed by the first version of your product, you've launched too late.", "Reid Hoffman"],
];

function parseCustom(text) {
  return (text || "").split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = l.split(/\s+-\s+/);
    return m.length > 1 ? [m.slice(0, -1).join(" - "), m[m.length - 1]] : [l, ""];
  });
}

export function renderQuote(customText) {
  const custom = parseCustom(customText);
  const list = custom.length ? custom : BUILT_IN;
  const now = new Date();
  const dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 864e5);
  const [q, who] = list[(dayOfYear + now.getFullYear()) % list.length];
  $("quote").innerHTML = `<p>“${esc(q.replace(/^["“]|["”]$/g, ""))}”</p>` + (who ? `<cite>${esc(who)}</cite>` : "");
}
