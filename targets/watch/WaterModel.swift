import Foundation
import WatchConnectivity
import WatchKit

/// Stato del giorno ricevuto dall'iPhone (vedi modules/sipp-watch e src/lib/watch.ts).
struct DayState: Codable, Equatable {
  var day: String = ""
  var total: Double = 0
  var goal: Double = 0
  var goalGlasses: Int = 0
  var glassMl: Double = 250
  /// prossimo promemoria in millisecondi, 0 se non c'è
  var next: Double = 0
  /// istante dell'ultimo bicchiere arrivato dall'orologio e già registrato sull'iPhone
  var watchT: Double = 0
}

/// Un bicchiere segnato sul polso e non ancora confermato dall'iPhone.
struct LocalSip: Codable, Equatable {
  var ml: Double
  var t: Double
}

final class WaterModel: NSObject, ObservableObject, WCSessionDelegate {
  static let shared = WaterModel()

  @Published private(set) var state = DayState()
  @Published private(set) var local: [LocalSip] = []
  @Published private(set) var hasData = false

  private let stateKey = "sipp.watch.state"
  private let localKey = "sipp.watch.local"
  private static let glassMl = 250.0

  override init() {
    super.init()
    let defaults = UserDefaults.standard
    if let data = defaults.data(forKey: stateKey), let saved = try? JSONDecoder().decode(DayState.self, from: data) {
      state = saved
      hasData = true
    }
    if let data = defaults.data(forKey: localKey), let saved = try? JSONDecoder().decode([LocalSip].self, from: data) {
      local = saved
    }
  }

  func activate() {
    guard WCSession.isSupported() else { return }
    let session = WCSession.default
    if session.delegate == nil { session.delegate = self }
    if session.activationState != .activated { session.activate() }
  }

  // MARK: valori per la schermata

  static func todayKey(_ date: Date = Date()) -> String {
    let c = Calendar.current.dateComponents([.year, .month, .day], from: date)
    return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
  }

  var isToday: Bool { state.day == WaterModel.todayKey() }

  /// ml di oggi: quelli dell'iPhone più i bicchieri del polso non ancora confermati
  var total: Double {
    let today = WaterModel.todayKey()
    let pending = local.filter { WaterModel.todayKey(Date(timeIntervalSince1970: $0.t / 1000)) == today }.reduce(0) { $0 + $1.ml }
    return (isToday ? state.total : 0) + pending
  }

  var goalGlasses: Int { max(state.goalGlasses, 1) }

  /// stessa regola dell'app: mai "pieno" se non lo è, mai "7 su 6"
  var drunk: Int {
    let n = Int((total / WaterModel.glassMl).rounded())
    if state.goal > 0 && total >= state.goal { return max(n, goalGlasses) }
    return min(n, goalGlasses - 1)
  }

  var progress: Double { state.goal > 0 ? min(total / state.goal, 1) : 0 }
  var reached: Bool { state.goal > 0 && total >= state.goal }

  var nextDate: Date? {
    guard isToday, state.next > 0, !reached else { return nil }
    let d = Date(timeIntervalSince1970: state.next / 1000)
    return d > Date() ? d : nil
  }

  // MARK: azioni

  func addGlass() {
    DispatchQueue.main.async {
      let ml = self.state.glassMl > 0 ? self.state.glassMl : WaterModel.glassMl
      let sip = LocalSip(ml: ml, t: (Date().timeIntervalSince1970 * 1000).rounded())
      self.local.append(sip)
      self.save()
      WKInterfaceDevice.current().play(.success)
      self.send(sip)
    }
  }

  private func send(_ sip: LocalSip) {
    guard WCSession.isSupported() else { return }
    let session = WCSession.default
    let payload: [String: Any] = ["ml": sip.ml, "t": sip.t]
    if session.activationState == .activated && session.isReachable {
      session.sendMessage(payload, replyHandler: nil) { _ in
        // iPhone non raggiungibile: va in coda e arriva appena possibile
        session.transferUserInfo(payload)
      }
    } else {
      session.transferUserInfo(payload)
    }
  }

  private func save() {
    let defaults = UserDefaults.standard
    if let data = try? JSONEncoder().encode(state) { defaults.set(data, forKey: stateKey) }
    if let data = try? JSONEncoder().encode(local) { defaults.set(data, forKey: localKey) }
  }

  private func apply(_ context: [String: Any]) {
    guard !context.isEmpty else { return }
    let num: (String) -> Double = { (context[$0] as? NSNumber)?.doubleValue ?? 0 }
    var next = DayState()
    next.day = context["day"] as? String ?? ""
    next.total = num("total")
    next.goal = num("goal")
    next.goalGlasses = Int(num("goalGlasses"))
    next.glassMl = num("glassMl") > 0 ? num("glassMl") : WaterModel.glassMl
    next.next = num("next")
    next.watchT = num("watchT")
    let received = next
    DispatchQueue.main.async {
      self.state = received
      self.hasData = true
      // i bicchieri del polso già registrati sull'iPhone non vanno contati due volte
      let today = WaterModel.todayKey()
      self.local.removeAll { $0.t <= received.watchT || WaterModel.todayKey(Date(timeIntervalSince1970: $0.t / 1000)) != today }
      self.save()
    }
  }

  // MARK: WCSessionDelegate

  func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
    if activationState == .activated {
      apply(session.receivedApplicationContext)
    }
  }

  func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) {
    apply(applicationContext)
  }
}
