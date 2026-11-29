import React from "react";
import { Composition } from "remotion";
import { MedkAd } from "./compositions/ad/MedkAd";
import { AdAudio } from "./compositions/ad/AdAudio";
import spec from "./compositions/ad/spec.json";

const WithAudio: React.FC = () => (<><MedkAd /><AdAudio /></>);

export const RemotionRoot: React.FC = () => (
  <Composition id="MedkAd" component={WithAudio} width={spec.width} height={spec.height} fps={spec.fps} durationInFrames={spec.durationInFrames} />
);
