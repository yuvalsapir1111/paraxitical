import React from 'react';
import { Composition } from 'remotion';
import { DevDiary, TOTAL } from './DevDiary';
export const Root: React.FC = () => (
  <Composition id="DevDiary" component={DevDiary} durationInFrames={TOTAL} fps={30} width={1920} height={1080} />
);
