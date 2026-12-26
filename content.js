/* This is the only file you need to edit.
   Save it, then refresh the page to see the change.

   Each project has three screenshots: desktop, phone and closeup.
     large  the full image, about 1600 px wide (WebP, JPG or PNG)
     small  a lighter copy for phones, about 800 px wide. Delete the line if you only have one size.
     alt    one plain sentence describing the picture, for people who cannot see it
   Order matters: the first project gets the big moment at the top of the page. */

window.CONTENT = {
  name: "Ramson Granada",
  logo: "Ramson", // top left on every page; the dot is added for you

  // The first screen. Leave a line empty ("") to hide it.
  hero: {
    status: "Open for website projects",
    line: "I build simple websites.",
    github: "https://github.com/moz057", // the button beside "See the work"
  },

  about: {
    work: "I make simple websites, from landing pages to online shops and booking sites.", // what you want to be hired for
    text: "", // an optional smaller line under it
    photo: null, // for example { large: "images/me.webp", alt: "Ramson at a desk" }

    // The About me page
    lead: "I’m Ramson, a second-year Computer Science student from Bohol, Philippines.",
    make: [
      { name: "Landing pages", text: "One page that says what you offer and gets people to message you." },
      { name: "Online shops", text: "A place to show your products and take orders." },
      { name: "Booking websites", text: "Customers pick a date and book without a long chat." },
    ],
    also: "I study at the University of San Carlos. I also build campus tools, study apps and multiplayer games.",
  },

  contact: {
    instagram: "rmsn_grnd",
    email: "ramsonmaxwell57@gmail.com",
    phone: "0917 156 3368",
    phoneLink: "+639171563368",
  },

  // Extra links shown under your contact details, such as GitHub or LinkedIn.
  // Example: { label: "GitHub", url: "https://github.com/yourname" }
  links: [],

  projects: [
    {
      id: "project-one", // used in the page address: lowercase, no spaces
      name: "Project one",
      summary: "Sample text. One sentence on what this is and who it was for.",
      about: "Sample text. A few sentences about the project: what was needed, what you made, and anything you are glad you got right.",
      role: "Sample text. Design, code, or both.",
      live: "", // the full address, starting with https://
      code: "", // a GitHub address, if there is one
      images: {
        desktop: { large: "images/project-one-desktop.webp", small: "images/project-one-desktop-small.webp", alt: "Sample image for the desktop view of project one" },
        phone: { large: "images/project-one-phone.webp", small: "images/project-one-phone-small.webp", alt: "Sample image for the phone view of project one" },
        closeup: { large: "images/project-one-closeup.webp", small: "images/project-one-closeup-small.webp", alt: "Sample image for a close-up of project one" },
      },
    },
    {
      id: "project-two",
      name: "Project two",
      summary: "Sample text. One sentence on what this is and who it was for.",
      about: "Sample text. A few sentences about the project: what was needed, what you made, and anything you are glad you got right.",
      role: "Sample text. Design, code, or both.",
      live: "",
      code: "",
      images: {
        desktop: { large: "images/project-two-desktop.webp", small: "images/project-two-desktop-small.webp", alt: "Sample image for the desktop view of project two" },
        phone: { large: "images/project-two-phone.webp", small: "images/project-two-phone-small.webp", alt: "Sample image for the phone view of project two" },
        closeup: { large: "images/project-two-closeup.webp", small: "images/project-two-closeup-small.webp", alt: "Sample image for a close-up of project two" },
      },
    },
    {
      id: "project-three",
      name: "Project three",
      summary: "Sample text. One sentence on what this is and who it was for.",
      about: "Sample text. A few sentences about the project: what was needed, what you made, and anything you are glad you got right.",
      role: "Sample text. Design, code, or both.",
      live: "",
      code: "",
      images: {
        desktop: { large: "images/project-three-desktop.webp", small: "images/project-three-desktop-small.webp", alt: "Sample image for the desktop view of project three" },
        phone: { large: "images/project-three-phone.webp", small: "images/project-three-phone-small.webp", alt: "Sample image for the phone view of project three" },
        closeup: { large: "images/project-three-closeup.webp", small: "images/project-three-closeup-small.webp", alt: "Sample image for a close-up of project three" },
      },
    },
  ],
};
