// Typen fuer Plugin-Autoren.
//
// Die Laufzeit eines Plugins liegt als Blob in src/plugins/sdk.tsx; diese Datei beschreibt
// genau deren Exporte. Die Typen werden NICHT kopiert, sondern aus dem Host uebernommen —
// eine zweite Wahrheit entsteht dadurch nicht.
//
// Diese Datei hat absichtlich keine eigenen Importe/Exporte: waere sie ein Modul, wuerde
// `declare module "..."` zu einer Modul-Ergaenzung, und der Modulname muesste bereits
// existieren. Als globales Skript sind es echte Deklarationen.

declare module "louis-plugin-sdk" {
  export type UiPluginArea = import("../plugins/sdk").UiPluginArea;
  export type PluginContext = import("../plugins/sdk").PluginContext;
  export type PluginComponentProps = import("../plugins/sdk").PluginComponentProps;
  export type PluginDefinition = import("../plugins/sdk").PluginDefinition;

  export function register(def: PluginDefinition): void;

  export const Button: typeof import("../plugins/components").PluginButton;
  export const Card: typeof import("../plugins/components").PluginCard;
  export const Input: typeof import("../plugins/components").PluginInput;
  export const Select: typeof import("../plugins/components").PluginSelect;
  export const Badge: typeof import("../plugins/components").PluginBadge;
  export const TextArea: typeof import("../plugins/components").PluginTextArea;
  export const Stack: typeof import("../plugins/components").PluginStack;
  export const Grid: typeof import("../plugins/components").PluginGrid;
  export const Table: typeof import("../plugins/components").PluginTable;
  export const Tabs: typeof import("../plugins/components").PluginTabs;
  export const Modal: typeof import("../plugins/components").PluginModal;
  export const Checkbox: typeof import("../plugins/components").PluginCheckbox;
  export const Label: typeof import("../plugins/components").PluginLabel;
  export const Spinner: typeof import("../plugins/components").PluginSpinner;
  export const EmptyState: typeof import("../plugins/components").PluginEmptyState;
  export const Pagination: typeof import("../plugins/components").PluginPagination;
  export const Portal: typeof import("../plugins/components").PluginPortal;

  export const useState: typeof import("react").useState;
  export const useEffect: typeof import("react").useEffect;
  export const useLayoutEffect: typeof import("react").useLayoutEffect;
  export const useCallback: typeof import("react").useCallback;
  export const useMemo: typeof import("react").useMemo;
  export const useRef: typeof import("react").useRef;
  export const useId: typeof import("react").useId;
  export const useReducer: typeof import("react").useReducer;
  export const useContext: typeof import("react").useContext;
  export const createContext: typeof import("react").createContext;

  export function parseToolResult(content: unknown): unknown;
  export function parseTextRecords(value: unknown): import("../plugins/toolResult").TextRecords;

  // Die JSX-Runtime liegt im selben Modul: die Import-Map zeigt beide Namen auf dieselbe Quelle.
  // Deshalb steht sie auch hier — Deklaration und Laufzeit bleiben damit deckungsgleich.
  export const Fragment: typeof import("react").Fragment;
  export function jsx(type: unknown, props: unknown, key?: string | number): import("react").ReactElement;
  export function jsxs(type: unknown, props: unknown, key?: string | number): import("react").ReactElement;
}

declare module "louis-plugin-sdk/jsx-runtime" {
  export const Fragment: typeof import("react").Fragment;

  export function jsx(type: unknown, props: unknown, key?: string | number): import("react").ReactElement;
  export function jsxs(type: unknown, props: unknown, key?: string | number): import("react").ReactElement;

  export namespace JSX {
    type Element = import("react").ReactElement;
    interface ElementClass {
      render(): import("react").ReactNode;
    }
    interface ElementAttributesProperty {
      props: unknown;
    }
    interface IntrinsicElements {
      [element: string]: unknown;
    }
  }
}
