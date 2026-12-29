import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const FILES = {
  tick: require('../../assets/sounds/tick.wav'),
  reward: require('../../assets/sounds/reward.wav'),
  mythic: require('../../assets/sounds/mythic.wav'),
};
const players: Partial<Record<keyof typeof FILES, AudioPlayer>> = {};
setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});

export function play(kind: keyof typeof FILES, sound: boolean) {
  if (Platform.OS !== 'web') {
    (kind === 'tick' ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light) : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)).catch(() => {});
  }
  if (!sound) return;
  try {
    const p = (players[kind] ??= createAudioPlayer(FILES[kind]));
    Promise.resolve(p.seekTo(0)).then(() => p.play()).catch(() => {});
  } catch {}
}
export function hush() {
  Object.values(players).forEach((p) => p?.pause());
}
export const tap = () => {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
};
