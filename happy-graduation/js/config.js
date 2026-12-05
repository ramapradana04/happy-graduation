/* ==========================================================
   CONFIG: edit everything personal here.
   No need to touch index.html or the other scripts.
   ========================================================== */
window.SURPRISE_CONFIG = {

  // Names (used in the letter and the photo caption)
  recipient: "Della",
  sender: "Rama",

  // Photos (the stack of polaroids). Add or remove entries freely; 3 works best.
  // Replace the files in assets/photos/ with the real photos (same names),
  // or point "src" at your own file names. The first one is shown on top.
  images: [
    { src: "assets/photos/della-1.jpeg", alt: "Foto Della", caption: "Della Syabila Ramadanti" },
    { src: "assets/photos/della-2.jpeg", alt: "Foto Della", caption: "Della Syabila Ramadanti" },
    { src: "assets/photos/della-3.jpeg", alt: "Foto Della", caption: "Della Syabila Ramadanti S.Gz" }
  ],

  // Music: optional. If the file is missing, the music button simply stays hidden.
  music: {
    src: "assets/music/background.mp3",
    volume: 0.45
  },

  // Section 1
  welcome: {
    eyebrow: "A LITTLE SOMETHING FOR YOU",
    title: "Some moments deserve to be celebrated.",
    text: "And today, this little surprise is all yours.",
    button: "Open Your Surprise \u2661"
  },

  // Section 2
  celebration: {
    title: "Today is all about you.",
    text: "After all the hard work, little struggles, and countless moments that brought you here\u2026",
    highlight: "YOU MADE IT!",
    closing: "And that\u2019s something worth celebrating."
  },

  // Section 3 (the photo itself is set in "image" above)
  photo: {
    title: "Congratulations, Graduate!",
    text: "This beautiful moment belongs to you.",
    hint: "Geser fotonya \u2194"
  },

  // Section 4: the letter
  letter: {
    title: "Just a few words\u2026",
    text: "A little message, specially written for you.",
    hint: "Tap the envelope to open it.",
    closeLabel: "Close the letter",
    greeting: "Dear Della Syabila Ramadanti,",
    // One string per paragraph.
    paragraphs: [
    "Happy Graduation, Sayang! ♡",
    "You finally made it! Setelah semua perjalanan, usaha, dan hal-hal yang mungkin nggak selalu mudah, akhirnya kamu sampai juga di hari yang spesial ini.",
    "I hope you take a moment to appreciate yourself and everything you've accomplished. Kamu sudah melakukan hal yang luar biasa, and you deserve to be proud of yourself.",
    "May this new chapter bring you endless opportunities, beautiful experiences, and all the happiness you deserve. Keep shining and never stop being the wonderful person you are.",
    "Once again, congratulations, Sayang! I'm genuinely happy for you. ♡\u2661"
    ],
    signature: "\u2014 With warmest wishes, someone who's cheering for you ♡"
  },

  // Section 5
  closing: {
    title: "Here\u2019s to your next beautiful chapter.",
    text: "Keep growing, keep shining, and keep being you.",
    button: "Replay the Surprise \u21BB"
  },

  footer: "Made with care, just for you. \u2661"
};
