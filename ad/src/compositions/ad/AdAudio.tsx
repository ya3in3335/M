import React from "react";
import { Audio, Sequence, staticFile } from "remotion";
import cues from "./audio-cues.json";

/** Music bed + one-shots + voice-over, placed from audio-cues.json (the offline renderer reads the same file). */
export const AdAudio: React.FC = () => (
  <>
    {cues.map((c, i) => (
      <Sequence key={i} from={c.at}><Audio src={staticFile(c.src)} volume={c.gain} /></Sequence>
    ))}
  </>
);
