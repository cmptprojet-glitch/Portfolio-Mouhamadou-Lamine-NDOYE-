import { BEAM_RES } from "../../lib/spotlight/beam";
import { BEAM_H, BEAM_W } from "../../lib/spotlight/geometry";
import styles from "./Beam.module.css";

export function Beam() {
  return (
    <>
      <canvas
        data-part="beam"
        className={styles.beam}
        width={BEAM_W * BEAM_RES}
        height={BEAM_H * BEAM_RES}
        aria-hidden="true"
      />
      <div data-part="floor" className={styles.floor} />
    </>
  );
}
