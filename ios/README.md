# Swipr on iPhone

This Capacitor target packages the React interface in the app. It shares the website's Firebase accounts, projects, messages and call signaling. The app starts with the original Swipr entry animation. Use email and password in the iPhone app. Google popup sign-in is web-only.

## Run on an iPhone

1. Install Xcode 26 or later, open it and finish installing its iOS components. Choose Xcode under Settings → Locations → Command Line Tools.
2. From the repository root, run `npm ci` on a fresh checkout, then `npm run ios:sync` and `npm run ios:open`. Allow Xcode to resolve the Capacitor Swift package.
3. Under Xcode → Settings → Accounts add your Apple Account. Choose the App target → Signing & Capabilities → Automatically manage signing and select your team. The starter bundle identifier is `com.swipr35069.app`. If taken, change it in both the target and capacitor.config.json.
4. Connect your unlocked iPhone, trust the Mac, enable Developer Mode when prompted, choose your phone as the destination, then press Run. Allow microphone access on the first call.

After web changes, repeat `npm run ios:sync` and Run. The web build and Firebase Hosting remain independent. Syncing the iOS project never publishes the website.

## Device test

Use two accepted collaborators. Keep the app open in the foreground and use a second account on the website. Start with no headset connected.

- Answer a call on the iPhone. Confirm sound comes only from the top receiver. Hold the phone to your ear to check proximity blanking.
- Switch Speaker on and off. Check audio on both ends, mute, minimize, drag, restore and hang up. Make another call in the opposite direction and verify the receiver is selected again.
- Check headset connection and disconnection. If iOS reports an unexpected loudspeaker route, incoming sound should mute. The app does not implement background ringing, PushKit or CallKit.

The native route is controlled in App/App/CallAudio.swift. The browser uses its separate output-selection path. A simulated bridge cannot verify physical routing or microphone permissions.
