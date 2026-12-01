import SwiftUI
import UserNotifications
import WatchKit

@main
struct SippWatchApp: App {
  @WKApplicationDelegateAdaptor(AppDelegate.self) private var appDelegate
  @StateObject private var model = WaterModel.shared

  var body: some Scene {
    WindowGroup {
      ContentView()
        .environmentObject(model)
    }
  }
}

/// Le notifiche di Sipp arrivano dall'iPhone. Toccandole si apre questa app;
/// il tasto "Ho bevuto un bicchiere" segna il bicchiere direttamente dal polso.
final class AppDelegate: NSObject, WKApplicationDelegate, UNUserNotificationCenterDelegate {
  func applicationDidFinishLaunching() {
    let center = UNUserNotificationCenter.current()
    center.delegate = self
    // stessa categoria e stessa azione dell'app per iPhone (src/lib/reminders.ts)
    let drank = UNNotificationAction(identifier: "bevuto", title: "Ho bevuto un bicchiere", options: [])
    let category = UNNotificationCategory(identifier: "sipp_sorso", actions: [drank], intentIdentifiers: [], options: [])
    center.setNotificationCategories([category])
    WaterModel.shared.activate()
  }

  func userNotificationCenter(
    _ center: UNUserNotificationCenter,
    didReceive response: UNNotificationResponse,
    withCompletionHandler completionHandler: @escaping () -> Void
  ) {
    if response.actionIdentifier == "bevuto" {
      WaterModel.shared.addGlass()
    }
    completionHandler()
  }

  func userNotificationCenter(
    _ center: UNUserNotificationCenter,
    willPresent notification: UNNotification,
    withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
  ) {
    completionHandler([.banner, .sound])
  }
}
