import SwiftUI

/// Una sola schermata: a che punto sei, quando tocca il prossimo bicchiere, e +1.
struct ContentView: View {
  @EnvironmentObject private var model: WaterModel
  private let accent = Color(red: 10 / 255, green: 149 / 255, blue: 255 / 255)
  private let deep = Color(red: 7 / 255, green: 99 / 255, blue: 214 / 255)

  var body: some View {
    ZStack {
      LinearGradient(colors: [accent.opacity(0.35), .black], startPoint: .top, endPoint: .bottom)
        .ignoresSafeArea()

      VStack(spacing: 8) {
        ZStack {
          Circle()
            .stroke(Color.white.opacity(0.15), lineWidth: 10)
          Circle()
            .trim(from: 0, to: model.progress)
            .stroke(
              LinearGradient(colors: [Color(red: 138 / 255, green: 214 / 255, blue: 255 / 255), accent, deep], startPoint: .top, endPoint: .bottom),
              style: StrokeStyle(lineWidth: 10, lineCap: .round)
            )
            .rotationEffect(.degrees(-90))
            .animation(.easeOut(duration: 0.6), value: model.progress)
          VStack(spacing: 0) {
            Text("\(model.drunk)")
              .font(.system(size: 40, weight: .bold, design: .rounded))
              .monospacedDigit()
              .contentTransition(.numericText())
            Text("su \(model.goalGlasses)")
              .font(.footnote)
              .foregroundStyle(.secondary)
          }
        }
        .frame(width: 108, height: 108)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(model.drunk) bicchieri su \(model.goalGlasses)")

        Text(status)
          .font(.footnote)
          .multilineTextAlignment(.center)
          .foregroundStyle(model.reached ? accent : .primary)
          .lineLimit(2)
          .minimumScaleFactor(0.8)

        Button {
          model.addGlass()
        } label: {
          Label("Bicchiere", systemImage: "plus")
            .font(.headline)
        }
        .buttonStyle(.borderedProminent)
        .tint(accent)
        .accessibilityLabel("Ho bevuto un bicchiere")
      }
      .padding(.horizontal, 6)
    }
  }

  private var status: String {
    if !model.hasData { return "Apri Sipp sull’iPhone per iniziare" }
    if model.reached { return "Obiettivo raggiunto" }
    if let next = model.nextDate {
      return "Prossimo alle \(next.formatted(date: .omitted, time: .shortened))"
    }
    return "Bicchieri di oggi"
  }
}
