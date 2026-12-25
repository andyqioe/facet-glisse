/** The build makes these two modules. See scripts/site_modules.mjs. */

declare module "facet:examples" {
  import type { ComponentType } from "react";
  export const EXAMPLES: Record<string, { Example: ComponentType; code: string }>;
}

declare module "facet:props" {
  export type Prop = { name: string; type: string; text: string; is_required: boolean };
  export const PROPS: Record<string, Prop[]>;
}
