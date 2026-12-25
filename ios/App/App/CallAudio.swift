import AVFoundation
import Capacitor
import UIKit

final class SwiprViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(CallAudio())
    }
}

@objc(CallAudio)
final class CallAudio: CAPPlugin, CAPBridgedPlugin {
    let identifier = "CallAudio"
    let jsName = "CallAudio"
    let pluginMethods = [
        CAPPluginMethod(name: "route", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "finish", returnType: CAPPluginReturnPromise)
    ]
    private let audio = AVAudioSession.sharedInstance()
    private var active = false
    private var wantsSpeaker = false
    private var observer: NSObjectProtocol?

    private func output() -> String {
        switch audio.currentRoute.outputs.first?.portType {
        case .builtInReceiver: return "receiver"
        case .builtInSpeaker: return wantsSpeaker ? "speaker" : "silent"
        case .headphones, .bluetoothHFP, .bluetoothLE, .bluetoothA2DP: return "headset"
        default: return "silent"
        }
    }

    private func reportRoute() {
        guard active else { return }
        let current = output()
        UIDevice.current.isProximityMonitoringEnabled = current == "receiver"
        notifyListeners("changed", data: ["output": current])
    }

    @objc func route(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.wantsSpeaker = call.getBool("speaker") ?? false
            self.active = true
            do {
                // WebKit starts the mic first. Reassert voice chat after capture begins.
                try self.audio.setCategory(.playAndRecord, mode: .voiceChat, options: [.allowBluetooth])
                try self.audio.setActive(true)
                try self.audio.overrideOutputAudioPort(self.wantsSpeaker ? .speaker : .none)
                if self.observer == nil {
                    self.observer = NotificationCenter.default.addObserver(
                        forName: AVAudioSession.routeChangeNotification, object: self.audio, queue: .main
                    ) { [weak self] _ in self?.reportRoute() }
                }
                self.reportRoute()
                call.resolve(["output": self.output()])
            } catch {
                call.reject("iOS could not change the audio route", nil, error)
            }
        }
    }

    @objc func finish(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.active = false
            if let observer = self.observer { NotificationCenter.default.removeObserver(observer) }
            self.observer = nil
            UIDevice.current.isProximityMonitoringEnabled = false
            try? self.audio.overrideOutputAudioPort(.none)
            try? self.audio.setActive(false, options: .notifyOthersOnDeactivation)
            call.resolve()
        }
    }
}
