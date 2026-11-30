/** Fargene går fra lettest (gul) til vanskeligst (lilla). */
export type GroupColor = "yellow" | "green" | "blue" | "purple";

export interface ConnectionsGroup {
  color: GroupColor;
  title: string;
  words: string[];
}

export interface ConnectionsDoor {
  type: "connections";
  title: string;
  intro: string;
  /** De 16 ordene i rekkefølgen de vises på brettet. */
  words: string[];
  /** Linjene som står under brettet. */
  notes: string[];
  /** Vises først ved `answerAt` for luken. */
  answer?: { groups: ConnectionsGroup[] };
}

/** Flere lukeformater legges til her når innholdet kommer. */
export type DoorContent = ConnectionsDoor;
