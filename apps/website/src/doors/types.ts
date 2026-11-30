/** Fargene går fra lettest (gul) til vanskeligst (lilla). */
export type GroupColor = "yellow" | "green" | "blue" | "purple";

export interface ConnectionsGroup {
  color: GroupColor;
  title: string;
  words: string[];
}

/** Finn fire grupper med fire ord. Fasiten vises ved `answerAt` for luken. */
export interface ConnectionsDoor {
  type: "connections";
  title: string;
  intro: string;
  /** De 16 ordene i rekkefølgen de vises på brettet. */
  words: string[];
  /** Linjene som står under brettet. */
  notes: string[];
  answer?: { groups: ConnectionsGroup[] };
}

/**
 * Gjett svaret ut fra bilder. Man ser det første bildet, og hvert feil svar
 * eller hopp viser det neste. Svaret sjekkes på serveren og sendes aldri med siden.
 */
export interface FramesDoor {
  type: "frames";
  title: string;
  intro: string;
  /**
   * R2-nøklene til bildene i rekkefølgen de vises, vanligvis seks, fra vanskeligst
   * til lettest. Filen `bilder/luke-01/1.jpg` lastes opp som `luke-01/1` med
   * scripts/last-opp-bilder.ts. Nøklene sendes aldri til nettleseren.
   */
  frames: string[];
  /** Linjene som står under spillet. */
  notes: string[];
  answer: {
    /** Svaret slik det vises når spillet er ferdig. */
    title: string;
    /** Andre svar som også godtas, for eksempel originaltittelen. */
    accept?: string[];
  };
}

export type DoorContent = ConnectionsDoor | FramesDoor;

export type PublicConnections = Omit<ConnectionsDoor, "answer">;
export type PublicFrames = Omit<FramesDoor, "answer" | "frames"> & {
  /** URL-ene bildene hentes fra. */
  frames: string[];
};

/** Det som kan sendes til nettleseren når luken er åpen. */
export type PublicPuzzle = PublicConnections | PublicFrames;
