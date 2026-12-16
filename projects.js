/*
  Your projects live here. To add one, copy a block and change the text.
  - kind:   small label on the card (e.g. "Website", "Mobile app", "Script")
  - status: optional badge, e.g. "Live", "In progress"
  - art:    "web" | "phone" | "code" | "cta"  (the illustration on the card)
  - bg:     the card's background gradient
  - url:    where the card links to ("" = not clickable yet)
*/
window.PROJECTS = [
  {
    title: "Personal Portfolio",
    kind: "Website",
    status: "Live",
    desc: "This site. Designed, vibe coded and deployed from scratch.",
    stack: ["HTML", "CSS", "JavaScript", "Vercel"],
    art: "web",
    bg: "linear-gradient(140deg, #1fb9df 0%, #0d6fa8 60%, #0b3b63 100%)",
    url: "https://github.com/ayoubbouzidofficial/portfolio"
  },
  {
    title: "Agency Prospect Finder",
    kind: "Script",
    status: "Built",
    desc: "Collects local business info and turns it into a clean PDF report.",
    stack: ["Python", "Web research", "PDF"],
    art: "code",
    bg: "linear-gradient(140deg, #ffb36b 0%, #f26b3a 55%, #a8322a 100%)",
    url: ""
  },
  {
    title: "Mobile App Concept",
    kind: "Mobile app",
    status: "In progress",
    desc: "A cross-platform app prototype. Coming soon.",
    stack: ["React Native", "Expo"],
    art: "phone",
    bg: "linear-gradient(140deg, #8c7bff 0%, #5b3fd6 55%, #2a1a7a 100%)",
    url: ""
  },
  {
    title: "Your project, next",
    kind: "Open slot",
    status: "",
    desc: "Have an idea for a site, an app or a script? Let's make it real.",
    stack: ["Let's talk"],
    art: "cta",
    bg: "linear-gradient(140deg, #2b2b2b 0%, #161616 100%)",
    url: "#contact"
  }
];
