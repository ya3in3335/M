import React from "react";
import { Composition } from "remotion";
import { MedkAd } from "./compositions/ad/MedkAd";
import { AdAudio } from "./compositions/ad/AdAudio";
import { SellersAd } from "./compositions/ad/SellersAd";
import spec from "./compositions/ad/spec.json";
import sellersSpec from "./compositions/ad/sellers-spec.json";
import sellersCues from "./compositions/ad/sellers-audio-cues.json";
import { Audio, Sequence, staticFile } from "remotion";

import { Promo, promoCues, promoDuration } from "./compositions/ad/Promo";
const PromoWithAudio: React.FC<{ index: number }> = ({ index }) => (<><Promo index={index} />{promoCues(index).map((c, i) => (
  <Sequence key={i} from={Math.round(c.at * 60)}><Audio src={staticFile(c.src)} volume={c.gain} /></Sequence>))}</>);

const SellersWithAudio: React.FC = () => (<><SellersAd />{sellersCues.map((c, i) => (
  <Sequence key={i} from={c.at}><Audio src={staticFile(c.src)} volume={c.gain} /></Sequence>))}</>);

const WithAudio: React.FC = () => (<><MedkAd /><AdAudio /></>);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="MedkAd" component={WithAudio} width={spec.width} height={spec.height} fps={spec.fps} durationInFrames={spec.durationInFrames} />
    <Composition id="MedkSellersAd" component={SellersWithAudio} width={sellersSpec.width} height={sellersSpec.height} fps={sellersSpec.fps}
      durationInFrames={sellersSpec.durationInFrames} />
    {[0, 1, 2, 3, 4].map((i) => (
      <Composition key={i} id={`MedkPromo${i + 1}`} component={() => <PromoWithAudio index={i} />} width={1080} height={1920} fps={60}
        durationInFrames={promoDuration(i)} />
    ))}
  </>
);
