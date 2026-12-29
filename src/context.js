// Your "Context" tab should look like this
const modifier = (text) => {
  [text, stop] = LocaLoLa("context", text, typeof stop !== "undefined" ? stop : false);
  return { text, stop };
};
modifier(text);
