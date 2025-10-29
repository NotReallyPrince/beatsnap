export interface ChangelogEntry {
  version: string;
  date: string;
  changes: string[];
}

export const changelogData: ChangelogEntry[] = [
  {
    version: "1.0.2",
    date: "October 19, 2025",
    changes: [
      "Fixed download issue",
      "Added privacy note in settings",
      "Added Progress indication download queue in library page",
      "Fixed search functionality from large devices",
      "Fixed various bugs for smoother experience",
      "Improved overall user experience",
    ],
  },
  {
    version: "1.0.1",
    date: "July 13, 2025",
    changes: [
      "Added search suggestions dropdown",
      "Improved YouTube thumbnail fetching logic",
      "Fixed download not storing properly",
      "change song details sheet layout", 
      "Improved error handling for API requests",
      "Bug fixes and performance improvements",
    ],
  },
  {
    version: "1.0.0",
    date: "June 15, 2025",
    changes: [
      "Initial release of BeatSnap",
      "Search songs and videos from YouTube Music",
      "Download and save songs",
      "Theme switching (Light/Dark/System)",
      "Recent searches",
    ],
  },
];
