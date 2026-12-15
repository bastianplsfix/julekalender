/**
 * Hvilket innhold som ligger i hvilken luke. Importer bare denne modulen fra
 * serverkode (`.server.ts` og `routes/`), så innholdet aldri havner i
 * JavaScript-koden som sendes til nettleseren.
 */
import type { DoorContent } from "../puzzles/types";
import luke01 from "./luke-01";
import luke02 from "./luke-02";
import luke03 from "./luke-03";
import luke04 from "./luke-04";
import luke07 from "./luke-07";
import luke08 from "./luke-08";
import luke09 from "./luke-09";
import luke10 from "./luke-10";
import luke11 from "./luke-11";
import luke14 from "./luke-14";
import luke15 from "./luke-15";
import luke16 from "./luke-16";
import luke17 from "./luke-17";
import luke18 from "./luke-18";
import luke21 from "./luke-21";
import luke22 from "./luke-22";
import luke23 from "./luke-23";

const content: Partial<Record<number, DoorContent>> = {
  1: luke01,
  2: luke02,
  3: luke03,
  4: luke04,
  7: luke07,
  8: luke08,
  9: luke09,
  10: luke10,
  11: luke11,
  14: luke14,
  15: luke15,
  16: luke16,
  17: luke17,
  18: luke18,
  21: luke21,
  22: luke22,
  23: luke23,
};

export function doorContent(day: number): DoorContent | undefined {
  return content[day];
}
