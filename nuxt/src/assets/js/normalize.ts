import * as latinize from "latinize";

export function normalize(text) {

  if (!text || "string" !== typeof text) {
    return text;
  }

  if (!latinize) {
    return text;
  }

  return latinize(text)
    .trim()
    .toLowerCase()
    .replace(/ |-/gi, "_")
    .replace(/\:|\/|\?|\#|\[|\]|\@|\!|\$|\&|\'|\(|\)|\*|\+|\,|\;|\=/gi, "_"); // URL RESERVED CHARACTERS

  // REMOVing ALL SYMBOLS BRAKE NOT LATIN LAGUNAGES:
  //https://stackoverflow.com/questions/4374822/remove-all-special-characters-with-regexp
  // .replace(/[^\w]/gi, "");
}