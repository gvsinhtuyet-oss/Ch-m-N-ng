import type { Station, StudentStationProgress } from '../../types';

// Viewing an earlier stage must not revoke stages already earned.
export function unlockedStage(progress: Pick<StudentStationProgress,
  'stationCompleted' | 'stampReceived' | 'stage1Completed' | 'stage2Completed' | 'stage3Completed'>, readOnly = false): number {
  if (readOnly) return 4;
  if (progress.stationCompleted || progress.stampReceived) return 4;
  if (!progress.stage1Completed) return 1;
  if (!progress.stage2Completed) return 2;
  return progress.stage3Completed ? 4 : 3;
}

export function allHotspotsAnswered(required:readonly {id:string}[],answered:readonly string[]):boolean {
  return required.length>0&&required.every(h=>answered.includes(h.id));
}

export function visibleStage(requested:number,progress:Parameters<typeof unlockedStage>[0],sessionUnlocked=1):number {
  return Math.max(1,Math.min(requested,4,Math.max(unlockedStage(progress),sessionUnlocked)));
}

// Resume is derived from the existing learner record; it never creates completion or grants access.
export function journeyCompleted(progress:StudentStationProgress):boolean {
  return Boolean(progress.stationCompleted || progress.stampReceived);
}

export function journeyStarted(progress:StudentStationProgress):boolean {
  return Boolean(progress.startedAt || progress.stage1Completed || progress.exploredHotspotIds.length);
}

export function missingEarnedReward(station:Pick<Station,'rewards'>,progress:StudentStationProgress,stage:1|3):boolean {
  const reward=station.rewards.find(item=>item.stage===stage);
  return !journeyCompleted(progress) && Boolean(reward && (stage===1 ? progress.stage1Completed : progress.stage3Completed) && !progress.rewardsCollected.includes(reward.id));
}

export function resumeStage(station:Pick<Station,'rewards'>,progress:StudentStationProgress):1|2|3|4 {
  if(journeyCompleted(progress))return 1; // Explicit re-exploration starts from the beginning.
  const unlocked=unlockedStage(progress);
  if(unlocked>=2 && missingEarnedReward(station,progress,1))return 1;
  if(unlocked===4 && missingEarnedReward(station,progress,3))return 3;
  return unlocked as 1|2|3|4;
}

export function resumeHotspotIndex(hotspots:readonly {id:string}[],progress:StudentStationProgress,readOnly=false):number {
  if(readOnly || journeyCompleted(progress) || progress.stage1Completed)return 0;
  const missing=hotspots.findIndex(point=>!progress.exploredHotspotIds.includes(point.id));
  return missing===-1 ? Math.max(0,hotspots.length-1) : missing;
}

export function recommendJourney<T extends {number:number}>(entries:readonly {station:T;progress:StudentStationProgress}[]) {
  const unfinished=entries.filter(item=>!journeyCompleted(item.progress));
  const started=unfinished.filter(item=>journeyStarted(item.progress));
  const candidates=started.length ? started : unfinished;
  return [...candidates].sort((a,b)=>(started.length ? (Date.parse(b.progress.lastVisitedAt)||0)-(Date.parse(a.progress.lastVisitedAt)||0) : 0) || a.station.number-b.station.number)[0];
}
