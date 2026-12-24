import SwiftUI

/// One drum of a mechanical counter. `value` is how far it has turned, in digits.
/// The digits are laid on a cylinder, so they flatten and darken as they leave the window.
struct Drum: View, Animatable {
    var value: Double
    var reversed = false

    nonisolated var animatableData: Double {
        get { value }
        set { value = newValue }
    }

    var body: some View {
        Canvas { context, size in
            let h = size.height, w = size.width
            let box = CGRect(origin: .zero, size: size)
            let face: [Color] = reversed ? [Color(hex: 0xE9EBEE), Color(hex: 0xF7F8F9), Color(hex: 0xD9DCE1)]
                                         : [Color(hex: 0x17191E), Color(hex: 0x23262D), Color(hex: 0x121418)]
            context.fill(Path(box), with: .linearGradient(Gradient(colors: face), startPoint: .zero, endPoint: CGPoint(x: 0, y: h)))

            let radius = h * 0.78
            let step = Double.pi / 5
            let base = value.rounded(.down)
            let turned = value - base
            for offset in -1...2 {
                let angle = (Double(offset) - turned) * step
                guard abs(angle) < .pi / 2 else { continue }
                let digit = ((Int(base) + offset) % 10 + 10) % 10
                var layer = context
                layer.translateBy(x: w / 2, y: h / 2 + radius * CGFloat(sin(angle)))
                layer.scaleBy(x: 1, y: CGFloat(cos(angle)))
                layer.opacity = max(0, cos(angle))
                let text = Text("\(digit)")
                    .font(.system(size: h * 0.62, weight: .medium).monospacedDigit())
                    .foregroundStyle(reversed ? Color.asphalt : Color.panelText)
                layer.draw(layer.resolve(text), at: .zero, anchor: .center)
            }

            let dark = reversed ? 0.62 : 0.92
            context.fill(Path(box), with: .linearGradient(Gradient(stops: [
                .init(color: .black.opacity(dark), location: 0),
                .init(color: .black.opacity(dark * 0.28), location: 0.2),
                .init(color: .clear, location: 0.34),
                .init(color: .white.opacity(0.07), location: 0.42),
                .init(color: .clear, location: 0.62),
                .init(color: .black.opacity(dark * 0.35), location: 0.82),
                .init(color: .black.opacity(dark), location: 1),
            ]), startPoint: .zero, endPoint: CGPoint(x: 0, y: h)))
            // The drum has thickness: a shade on each side.
            context.fill(Path(box), with: .linearGradient(Gradient(stops: [
                .init(color: .black.opacity(0.45), location: 0),
                .init(color: .clear, location: 0.14),
                .init(color: .clear, location: 0.86),
                .init(color: .black.opacity(0.55), location: 1),
            ]), startPoint: .zero, endPoint: CGPoint(x: w, y: 0)))
        }
        .accessibilityHidden(true)
    }
}

/// How a counter travels to a reading: the drums turn forward only, the right ones longest.
struct Reels: Equatable {
    var values: [Double]

    init(_ reading: Int, count: Int = 6) {
        values = (0..<count).map { i in Double(reading / Reels.power(count - 1 - i) % 10) }
    }

    private static func power(_ n: Int) -> Int { (0..<n).reduce(1) { x, _ in x * 10 } }

    mutating func roll(to reading: Int) {
        let target = Reels(reading, count: values.count).values
        for i in values.indices {
            let now = values[i].truncatingRemainder(dividingBy: 10)
            var move = (target[i] - now + 10).truncatingRemainder(dividingBy: 10)
            if i >= 2 { move += 10 * Double(i >= 4 ? 2 : 1) }
            values[i] += move
        }
    }

    static func duration(_ index: Int) -> Double { 0.7 + 0.22 * Double(index) }

    static func animation(_ index: Int) -> Animation {
        // Starts with a shove, coasts, and settles with inertia.
        .timingCurve(0.3, 0.05, 0.12, 1.02, duration: duration(index))
    }
}

/// The frame a group of drums sits in: a dark recess lit from the top left.
struct DrumWindow<Content: View>: View {
    var padding: CGFloat = 5
    @ViewBuilder var content: Content
    var body: some View {
        content
            .clipShape(.rect(cornerRadius: 4))
            .padding(padding)
            .background {
                RoundedRectangle(cornerRadius: 10, style: .continuous)
                    .fill(Color.black)
                    .overlay(RoundedRectangle(cornerRadius: 10, style: .continuous)
                        .strokeBorder(LinearGradient(colors: [.black, Color(hex: 0x4A515C)], startPoint: .topLeading, endPoint: .bottomTrailing), lineWidth: 1.5))
                    .shadow(color: .white.opacity(0.06), radius: 0, x: 1, y: 1)
            }
    }
}

/// The two white drums on the right: the number the examiner reads.
struct NumberPlate: View {
    let values: [Double]
    var animations: [Animation?] = [nil, nil]
    var height: CGFloat

    var body: some View {
        HStack(spacing: 2) {
            ForEach(Array(values.enumerated()), id: \.offset) { i, v in
                Drum(value: v, reversed: true)
                    .animation(animations.indices.contains(i) ? animations[i] : nil, value: v)
                    .frame(width: height * 0.64, height: height)
            }
        }
    }
}

/// Six drums, the last two reversed, as on the dashboard of a real car.
struct Odometer: View {
    let reels: Reels
    var rolling = false
    var height: CGFloat
    var number: Namespace.ID

    var body: some View {
        DrumWindow(padding: height * 0.09) {
            HStack(spacing: 2) {
                ForEach(0..<4, id: \.self) { i in
                    Drum(value: reels.values[i])
                        .animation(rolling ? Reels.animation(i) : nil, value: reels.values[i])
                        .frame(width: height * 0.64, height: height)
                }
                NumberPlate(values: Array(reels.values[4...]), animations: rolling ? [Reels.animation(4), Reels.animation(5)] : [nil, nil], height: height)
                    .matchedGeometryEffect(id: "number", in: number)
                    .padding(.leading, 2)
            }
        }
        .accessibilityElement()
        .accessibilityLabel("Compteur kilométrique, \(reading) kilomètres")
    }

    private var reading: Int { reels.values.reduce(0) { $0 * 10 + Int($1.rounded()) % 10 } }
}
