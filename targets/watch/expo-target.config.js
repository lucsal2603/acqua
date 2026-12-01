/** App per Apple Watch: una sola schermata con il punto della giornata. */
/** @type {import('@bacons/apple-targets/app.plugin').Config} */
module.exports = {
  type: 'watch',
  name: 'SippWatch',
  displayName: 'Sipp',
  bundleIdentifier: '.watchkitapp',
  // watchOS 10: Apple Watch Series 4 e successivi
  deploymentTarget: '10.0',
  icon: '../../assets/icon.png',
  colors: {
    $accent: '#0A95FF',
  },
  frameworks: ['SwiftUI', 'WatchConnectivity', 'UserNotifications'],
};
