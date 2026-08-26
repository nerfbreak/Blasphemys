import * as React from "react";

export interface NavLink {
  title: string;
  url: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: string | number | React.ReactNode;
  items?: NavLink[];
}

export interface NavGroupSection {
  title?: string;
  items: NavLink[];
}
