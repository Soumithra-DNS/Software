// Safe keyboard utilities. Some platforms (web) may not provide Keyboard.dismiss,
// so call through this helper to avoid runtime TypeError.
import { Keyboard } from 'react-native';

export function safeDismissKeyboard() {
  try {
    // @ts-ignore
    if (Keyboard && typeof (Keyboard as any).dismiss === 'function') {
      // call dismiss
      (Keyboard as any).dismiss();
    }
  } catch (err) {
    // swallow - best effort only
    // Optionally log somewhere if needed
  }
}

export default safeDismissKeyboard;
