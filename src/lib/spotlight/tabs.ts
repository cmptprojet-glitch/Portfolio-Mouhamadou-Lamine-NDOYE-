export type IconName =
  | "layout-grid"
  | "folder-open"
  | "library"
  | "users"
  | "settings-2";

export type ProjectTabCategory =
  | "all"
  | "editorial"
  | "modern"
  | "artistic"
  | "classic";

export const TABS: readonly {
  id: ProjectTabCategory;
  icon: IconName;
  label: string;
  labelFr: string;
  labelEn: string;
}[] = [
  { id: "all", icon: "layout-grid", label: "Tous", labelFr: "Tous", labelEn: "All" },
  { id: "modern", icon: "folder-open", label: "Moderne", labelFr: "Moderne", labelEn: "Modern" },
  { id: "editorial", icon: "library", label: "Éditorial", labelFr: "Éditorial", labelEn: "Editorial" },
  { id: "artistic", icon: "users", label: "Artistique", labelFr: "Artistique", labelEn: "Artistic" },
  { id: "classic", icon: "settings-2", label: "Classique", labelFr: "Classique", labelEn: "Classic" },
];
