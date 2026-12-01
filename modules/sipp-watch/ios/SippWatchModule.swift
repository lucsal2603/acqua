import ExpoModulesCore
import WatchConnectivity

/// Ponte JavaScript verso l'Apple Watch.
/// - `update(state)`: manda all'orologio lo stato del giorno (bicchieri, obiettivo, prossimo promemoria).
/// - `takePending()`: restituisce (e svuota) i bicchieri segnati dal polso.
/// - evento `onWatchDrink`: un bicchiere è appena arrivato dall'orologio.
public class SippWatchModule: Module {
  public func definition() -> ModuleDefinition {
    Name("SippWatch")

    Events("onWatchDrink")

    OnCreate {
      WatchSession.shared.onDrink = { [weak self] in
        self?.sendEvent("onWatchDrink", [:])
      }
      WatchSession.shared.start()
    }

    Function("isSupported") { () -> Bool in
      WCSession.isSupported()
    }

    Function("update") { (state: [String: Any]) in
      WatchSession.shared.update(state)
    }

    Function("takePending") { () -> [[String: Any]] in
      WatchSession.shared.takePending()
    }
  }
}

/// Unica sessione WatchConnectivity dell'app iPhone.
final class WatchSession: NSObject, WCSessionDelegate {
  static let shared = WatchSession()

  private let pendingKey = "sipp.watch.pending"
  private var lastState: [String: Any]?
  private let lock = NSLock()
  var onDrink: (() -> Void)?

  func start() {
    guard WCSession.isSupported() else { return }
    let session = WCSession.default
    // il delegato va impostato prima di attivare la sessione
    session.delegate = self
    if session.activationState != .activated {
      session.activate()
    }
  }

  func update(_ state: [String: Any]) {
    lock.lock()
    lastState = state
    lock.unlock()
    send()
  }

  private func send() {
    guard WCSession.isSupported() else { return }
    let session = WCSession.default
    lock.lock()
    let state = lastState
    lock.unlock()
    guard let state, session.activationState == .activated, session.isPaired, session.isWatchAppInstalled else { return }
    // il contesto arriva all'orologio anche se l'app lì non è aperta (vale l'ultimo inviato)
    try? session.updateApplicationContext(state)
  }

  func takePending() -> [[String: Any]] {
    lock.lock()
    defer { lock.unlock() }
    let list = UserDefaults.standard.array(forKey: pendingKey) as? [[String: Any]] ?? []
    UserDefaults.standard.removeObject(forKey: pendingKey)
    return list
  }

  /// Un bicchiere segnato sull'orologio: { "ml": 250, "t": millisecondi }
  private func receive(_ payload: [String: Any]) {
    guard let ml = (payload["ml"] as? NSNumber)?.doubleValue, ml > 0,
          let t = (payload["t"] as? NSNumber)?.doubleValue else { return }
    lock.lock()
    var list = UserDefaults.standard.array(forKey: pendingKey) as? [[String: Any]] ?? []
    if !list.contains(where: { ($0["t"] as? NSNumber)?.doubleValue == t }) {
      list.append(["ml": ml, "t": t, "src": "watch"])
      UserDefaults.standard.set(list, forKey: pendingKey)
    }
    lock.unlock()
    DispatchQueue.main.async { self.onDrink?() }
  }

  // MARK: WCSessionDelegate

  func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
    if activationState == .activated { send() }
  }

  func sessionDidBecomeInactive(_ session: WCSession) {}

  func sessionDidDeactivate(_ session: WCSession) {
    // dopo il cambio di orologio la sessione va riattivata
    session.activate()
  }

  func sessionWatchStateDidChange(_ session: WCSession) {
    send()
  }

  func session(_ session: WCSession, didReceiveUserInfo userInfo: [String: Any] = [:]) {
    receive(userInfo)
  }

  func session(_ session: WCSession, didReceiveMessage message: [String: Any]) {
    receive(message)
  }

  func session(_ session: WCSession, didReceiveMessage message: [String: Any], replyHandler: @escaping ([String: Any]) -> Void) {
    receive(message)
    replyHandler(["ok": true])
  }
}
