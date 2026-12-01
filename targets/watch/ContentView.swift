import SwiftUI

/// Una sola schermata: a che punto sei, quando tocca il prossimo bicchiere, e +1.
struct ContentView: View {
  @EnvironmentObject private var model: WaterModel

  var body: some View {
    ZStack {
      LinearGradient(colors: [Palette.dot.opacity(0.35), .black], startPoint: .top, endPoint: .bottom)
        .ignoresSafeArea()

      VStack(spacing: 8) {
        WaterRing(progress: model.progress, count: model.drunk, goal: model.goalGlasses, reached: model.reached)

        Text(status)
          .font(.footnote)
          .multilineTextAlignment(.center)
          .foregroundStyle(model.reached ? Palette.dot : .primary)
          .lineLimit(2)
          .minimumScaleFactor(0.8)

        Button {
          model.addGlass()
        } label: {
          Label("Bicchiere", systemImage: "plus")
            .font(.headline)
        }
        .buttonStyle(.borderedProminent)
        .tint(Palette.dot)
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

enum Palette {
  static let top = Color(red: 138 / 255, green: 214 / 255, blue: 255 / 255)
  static let dot = Color(red: 10 / 255, green: 149 / 255, blue: 255 / 255)
  static let deep = Color(red: 7 / 255, green: 99 / 255, blue: 214 / 255)
  static let water = Color(red: 92 / 255, green: 196 / 255, blue: 255 / 255)
}

/// L'anello con l'acqua dentro. A ogni bicchiere una goccia cade, l'acqua si increspa,
/// il livello sale con calma e si assesta, il numero conta. Con "Riduci movimento"
/// i valori cambiano senza animazioni; con lo schermo attenuato le onde si fermano.
struct WaterRing: View {
  let progress: Double
  let count: Int
  let goal: Int
  let reached: Bool

  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @Environment(\.isLuminanceReduced) private var dimmed

  @State private var level: Double = 0
  @State private var shown: Int = 0
  @State private var stir: Double = 0
  @State private var dropY: CGFloat = -62
  @State private var dropVisible = false
  @State private var ripple: Double = 1
  @State private var glow = false

  private let size: CGFloat = 112
  private let inner: CGFloat = 88

  var body: some View {
    ZStack {
      TimelineView(.animation(minimumInterval: 1.0 / 30.0, paused: dimmed || reduceMotion)) { context in
        let t = context.date.timeIntervalSinceReferenceDate
        ZStack {
          Circle().fill(Color.white.opacity(0.05))
          WaveShape(level: level, phase: t * 1.8 + 1.7, amplitude: 2.6 + stir * 0.8, wavelength: 0.85)
            .fill(Palette.top.opacity(0.45))
          WaveShape(level: level, phase: -t * 2.4, amplitude: 2.2 + stir, wavelength: 1.05)
            .fill(LinearGradient(colors: [Palette.water, Palette.deep], startPoint: .top, endPoint: .bottom))
          Ellipse()
            .stroke(Color.white.opacity(0.85 * (1 - ripple)), lineWidth: 1.5)
            .frame(width: 8 + 52 * ripple, height: 3 + 8 * ripple)
            .offset(y: surfaceOffset(level))
        }
        .clipShape(Circle())
      }
      .frame(width: inner, height: inner)

      Circle()
        .stroke(Color.white.opacity(0.14), lineWidth: 7)
      Circle()
        .trim(from: 0, to: min(max(level, 0), 1))
        .stroke(
          LinearGradient(colors: [Palette.top, Palette.dot, Palette.deep], startPoint: .top, endPoint: .bottom),
          style: StrokeStyle(lineWidth: 7, lineCap: .round)
        )
        .rotationEffect(.degrees(-90))
        .shadow(color: Palette.top.opacity(glow ? 0.9 : 0), radius: glow ? 8 : 0)

      VStack(spacing: 0) {
        Text("\(shown)")
          .font(.system(size: 40, weight: .bold, design: .rounded))
          .monospacedDigit()
          .contentTransition(.numericText(value: Double(shown)))
        Text("su \(goal)")
          .font(.footnote)
          .foregroundStyle(.white.opacity(0.75))
      }
      .shadow(color: Color(red: 0, green: 0.12, blue: 0.3).opacity(0.35), radius: 3, y: 1)

      Image(systemName: "drop.fill")
        .font(.system(size: 13))
        .foregroundStyle(Palette.top)
        .offset(y: dropY)
        .opacity(dropVisible ? 1 : 0)
    }
    .frame(width: size, height: size)
    .accessibilityElement(children: .ignore)
    .accessibilityLabel("\(count) bicchieri su \(goal)")
    .onAppear {
      if reduceMotion {
        level = progress
        shown = count
        return
      }
      // all'apertura l'acqua sale dal fondo
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) {
        withAnimation(.spring(response: 1.4, dampingFraction: 0.75)) { level = progress }
        withAnimation(.snappy) { shown = count }
      }
    }
    .onChange(of: progress) { old, new in
      if new > old && !reduceMotion {
        dropThenRise(to: new)
      } else {
        withAnimation(reduceMotion ? nil : .easeOut(duration: 0.6)) { level = new }
        shown = count
      }
    }
    .onChange(of: count) { _, new in
      // se il numero cambia senza una goccia (per esempio dal telefono), si aggiorna lo stesso
      if !dropVisible { withAnimation(reduceMotion ? nil : .snappy) { shown = new } }
    }
  }

  /// distanza dal centro della superficie dell'acqua (negativa = sopra il centro)
  private func surfaceOffset(_ l: Double) -> CGFloat {
    let clamped = CGFloat(min(max(l, 0), 1))
    return inner / 2 - inner * (0.04 + 0.92 * clamped)
  }

  private func dropThenRise(to target: Double) {
    dropY = -62
    dropVisible = true
    withAnimation(.easeIn(duration: 0.45)) { dropY = surfaceOffset(level) - 6 }
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.45) {
      dropVisible = false
      // la goccia tocca l'acqua: increspatura, onde più alte, poi il livello sale
      ripple = 0
      withAnimation(.easeOut(duration: 0.7)) { ripple = 1 }
      stir = 3
      withAnimation(.easeOut(duration: 1.6)) { stir = 0 }
      withAnimation(.spring(response: 1.3, dampingFraction: 0.68)) { level = target }
      withAnimation(.snappy) { shown = count }
      if target >= 1 {
        withAnimation(.easeOut(duration: 0.4)) { glow = true }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.7) {
          withAnimation(.easeIn(duration: 0.9)) { glow = false }
        }
      }
    }
  }
}

/// Superficie dell'acqua: un'onda sinusoidale che riempie dal basso fino al livello.
struct WaveShape: Shape {
  var level: Double
  var phase: Double
  var amplitude: Double
  var wavelength: Double

  var animatableData: AnimatablePair<Double, Double> {
    get { AnimatablePair(level, amplitude) }
    set {
      level = newValue.first
      amplitude = newValue.second
    }
  }

  func path(in rect: CGRect) -> Path {
    var path = Path()
    let clamped = min(max(level, 0), 1.05)
    let y0 = Double(rect.maxY) - Double(rect.height) * (0.04 + 0.92 * clamped)
    path.move(to: CGPoint(x: rect.minX, y: rect.maxY))
    var x = Double(rect.minX)
    let width = Double(rect.width)
    while x <= Double(rect.maxX) + 1 {
      let rel = (x - Double(rect.minX)) / width
      let y = y0 + sin(rel * Double.pi * 2 / wavelength + phase) * amplitude
      path.addLine(to: CGPoint(x: x, y: y))
      x += 2
    }
    path.addLine(to: CGPoint(x: rect.maxX, y: rect.maxY))
    path.closeSubpath()
    return path
  }
}
